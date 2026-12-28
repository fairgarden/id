import http from 'node:http'
import type { AddressInfo } from 'node:net'
import { eq } from 'drizzle-orm'
import { exportJWK, generateKeyPair, importJWK, SignJWT, type CryptoKey } from 'jose'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { asOneRequest } from '@fairgarden/id/lib/server/passing'
import { useDatabase } from './helpers/database'

/**
 * Telling the service that delivers email and letters how to reach somebody:
 * for one way of reaching them, once, where a service of the site's signed that
 * it writes to them, and the documents let it; and nobody else is told.
 */

const TENANT = 'garden.test'
const OTHER = 'other.test'
const TYPE = 'fg-contact-review+jwt'
const ADDRESS = { street_address: '12 Mill Road', locality: 'Riverbend', region: 'OR', postal_code: '97000', country: 'US' }

type Pair = Awaited<ReturnType<typeof generateKeyPair>>
let keys: Pair
/** The key each service signs that it writes to somebody with: another than the one that delivers has. */
let writers: Pair
let other: CryptoKey
let isAway = false
const server = http.createServer(async (request, response) => {
  if (isAway && !request.url!.startsWith('/delivery/')) return response.writeHead(503).end()
  const { publicKey } = request.url!.startsWith('/delivery/') ? keys : writers
  response.setHeader('content-type', 'application/json')
  response.end(JSON.stringify({ keys: [{ ...(await exportJWK(publicKey)), kid: 'delivery-1', alg: 'ES256', use: 'sig' }] }))
})

const mayWrite = vi.hoisted(() => vi.fn())
vi.mock('@fairgarden/id/lib/server/policy', async (original) => ({ ...(await original<object>()), mayWrite }))

const load = async () => {
  const parts = await Promise.all([
    import('@fairgarden/id/lib/server/accounts'),
    import('@fairgarden/id/lib/server/api'),
    import('@fairgarden/id/lib/server/api-contacts'),
    import('@fairgarden/id/lib/server/contacts'),
    import('@fairgarden/id/lib/server/db'),
    import('@fairgarden/id/lib/server/schema'),
    import('@fairgarden/id/lib/server/site'),
    import('@fairgarden/id/lib/server/provider'),
  ])
  return Object.assign({}, ...parts) as (typeof parts)[0] & (typeof parts)[1] & (typeof parts)[2] & (typeof parts)[3] & (typeof parts)[4] & (typeof parts)[5] & (typeof parts)[6] & (typeof parts)[7]
}

describe('asking how to reach somebody', () => {
  useDatabase()
  let on: Awaited<ReturnType<typeof load>>
  let origin = ''
  beforeAll(async () => {
    keys = await generateKeyPair('ES256')
    writers = await generateKeyPair('ES256')
    other = (await generateKeyPair('ES256')).privateKey
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
    origin = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
    Object.assign(process.env, {
      FG_TENANT: TENANT,
      FG_ID_URL: `https://${TENANT}`,
      FG_ID_DELIVERY_URL: `${origin}/delivery`,
      FG_ID_SERVICE_POST_URL: `${origin}/delivery`,
      FG_ID_SERVICE_MEMBERS_URL: `${origin}/members`,
      FG_ID_SERVICE_GATE_URL: `${origin}/gate`,
      FG_ID_SERVICE_AWAY_URL: `${origin}/away`,
      // By where it is, and not by what it is called.
      FG_ID_SERVICE_DELIVERY_URL: `${origin}/elsewhere`,
    })
    on = await load()
  })
  afterAll(() => new Promise((resolve) => server.close(resolve)))
  beforeEach(async () => {
    mayWrite.mockReset().mockResolvedValue({ allowed: true })
    for (const table of [on.accounts, on.replays]) await (await on.db()).delete(table)
  })

  const issuer = () => on.siteFor(TENANT, { base: `https://${TENANT}`, single: true }).issuer
  /** `service` is whichever writes to them, which its proof says; or that is given as it is. */
  type Spec = { account: string; method: string; service?: string; proof?: string }
  const DAY = 24 * 60 * 60
  const proofBy = async (service: string, account: string, { key = writers.privateKey, type = 'fg-recipient+jwt', iss = `${origin}/${service === 'post' ? 'delivery' : service}`, aud = issuer(), at = Date.now() / 1000, days = 60 } = {}) => {
    const own = service === 'id' ? await on.currentSigningKey(on.siteFor(TENANT, { base: `https://${TENANT}`, single: true })) : undefined
    return new SignJWT()
      .setProtectedHeader({ alg: own?.alg ?? 'ES256', kid: own?.kid ?? 'delivery-1', typ: type })
      .setIssuer(own ? issuer() : iss)
      .setAudience(aud)
      .setSubject(account)
      .setJti(crypto.randomUUID())
      .setIssuedAt(Math.floor(at))
      .setExpirationTime(Math.floor(at + days * DAY))
      .sign(own ? await importJWK(own, own.alg ?? 'ES256') : key)
  }
  const token = ({ account, method }: Omit<Spec, 'service'>, { key = keys.privateKey, type = TYPE, iss = 'post', aud = issuer(), jti = crypto.randomUUID() } = {}) =>
    new SignJWT({ method }).setProtectedHeader({ alg: 'ES256', kid: 'delivery-1', typ: type }).setIssuer(iss).setAudience(aud).setSubject(account).setJti(jti).setIssuedAt().setExpirationTime('60s').sign(key)
  const ask = async ({ service = 'members', ...given }: Spec, bearer?: string | null) => {
    const spec = { ...given, proof: given.proof ?? (await proofBy(service, given.account)) }
    const response = await on.serve(on.createContactReview)(
      new Request(`https://${TENANT}/api/v1alpha1/contactreviews`, {
        method: 'POST',
        headers: { host: TENANT, 'x-forwarded-proto': 'https', 'content-type': 'application/json', ...(bearer === null ? {} : { authorization: `Bearer ${bearer ?? (await token(spec))}` }) },
        body: JSON.stringify({ apiVersion: 'id.fairgarden.org/v1alpha1', kind: 'ContactReview', spec }),
      }),
      { params: Promise.resolve({ tenant: `host~${TENANT}` }) }
    )
    return { status: response.status, body: await response.json() }
  }
  let people = 0
  const somebody = async ({ tenant = TENANT, ...given }: { tenant?: string; proven?: boolean } = {}) => {
    const database = await on.db()
    const email = `person-${(people += 1)}@example.com`
    const account = (await on.createAccount(database, tenant, { email, locale: 'en' }))!
    await database.update(on.accounts).set({ emailVerified: given.proven ?? true, legalName: 'Maya Ortiz' }).where(eq(on.accounts.id, account.id))
    const { street_address: streetAddress, postal_code: postalCode, ...rest } = ADDRESS
    const parts = { tenant, accountId: account.id, ...rest, streetAddress, postalCode }
    await database.insert(on.addresses).values([{ ...parts, kind: 'mailing' }, { ...parts, kind: 'residential', streetAddress: '4 Orchard Lane' }])
    return { ...account, email, tenant }
  }
  const usesOf = async (account: { tenant: string; id: string }) => (await on.contactUsesOf(await on.db(), account)).map(({ service, detail }) => `${service} ${detail}`).sort()

  it('says what that one way needs, and nothing more of them', async () => {
    const maya = await somebody()
    const says = async (method: string) => (await ask({ account: maya.id, method, service: 'members' })).body.status
    expect(await says('Email')).toEqual({ name: 'Maya Ortiz', email: maya.email })
    expect(await says('Mail')).toEqual({ name: 'Maya Ortiz', address: ADDRESS })
    expect(await says('CertifiedMail')).toEqual({ name: 'Maya Ortiz', address: ADDRESS })
    expect(await says('InPerson')).toEqual({ name: 'Maya Ortiz', address: { ...ADDRESS, street_address: '4 Orchard Lane' } })
  })

  it('says of an address that nobody proved is theirs that there is none', async () => {
    const maya = await somebody({ proven: false })
    const { status, body } = await ask({ account: maya.id, method: 'Email', service: 'members' })
    expect([status, body.status]).toEqual([200, { name: 'Maya Ortiz' }])
    expect(await usesOf(maya)).toEqual([])
  })

  it('is for the service at that address alone, with a request signed for this once', async () => {
    const maya = await somebody()
    const spec = { account: maya.id, method: 'Email', service: 'members' }
    const refused = [null, 'not-a-token', await token(spec, { key: other }), await token(spec, { type: 'JWT' }), await token(spec, { iss: 'delivery' }), await token(spec, { iss: 'members' }), await token(spec, { aud: 'https://elsewhere.test' })]
    for (const bearer of refused) expect((await ask(spec, bearer)).status).toBe(401)
    const once = await token(spec)
    expect((await ask(spec, once)).status).toBe(200)
    expect((await ask(spec, once)).status).toBe(401)
  })

  it('answers what the token says, and not what else the body asks', async () => {
    const [maya, ann] = [await somebody(), await somebody()]
    const spec = { account: maya.id, method: 'Email', service: 'members' }
    for (const says of [{ ...spec, account: ann.id }, { ...spec, method: 'Mail' }]) {
      const { status, body } = await ask(spec, await token(says))
      expect([status, JSON.stringify(body).includes(maya.email)]).toEqual([403, false])
    }
  })

  it('knows nobody of another site', async () => {
    const theirs = await somebody({ tenant: OTHER })
    for (const account of [theirs.id, 'nobody']) {
      const { status, body } = await ask({ account, method: 'Email', service: 'members' })
      // Which of the two is not there, as the one that delivers gives up on somebody who has no account, and waits for a site.
      expect([status, body.reason, body.details]).toEqual([404, 'NotFound', { kind: 'accounts', name: account }])
    }
  })

  it('goes by the documents, which are told whose it is and how it goes', async () => {
    const maya = await somebody()
    await ask({ account: maya.id, method: 'CertifiedMail', service: 'members' })
    expect(mayWrite).toHaveBeenLastCalledWith(expect.objectContaining({ tenant: TENANT }), { account: maya.id, service: 'members', how: 'certified-mail', ours: false })
    mayWrite.mockResolvedValue({ allowed: false, reason: 'Only the services of the organization write to members.' })
    const { status, body } = await ask({ account: maya.id, method: 'Mail', service: 'gate' })
    expect([status, body.reason, body.message]).toEqual([403, 'Forbidden', 'Only the services of the organization write to members.'])
    expect(JSON.stringify(body)).not.toContain('Mill Road')
    expect(await usesOf(maya)).toEqual(['members mailing_address'])
  })

  it('takes nobody’s word for whose letter it is but that service’s own', async () => {
    const [maya, ann] = [await somebody(), await somebody()]
    const refused: Record<string, string> = {
      'nothing signed': 'not-a-token',
      'signed by somebody else': await proofBy('members', maya.id, { key: other }),
      'signed by the one that delivers, in another’s name': await proofBy('members', maya.id, { key: keys.privateKey }),
      'signed by the one that delivers, in its own': await proofBy('post', maya.id, { key: keys.privateKey }),
      'by a service this site does not have': await proofBy('members', maya.id, { iss: `${origin}/nowhere` }),
      'by its client ID, which any service can be called': await proofBy('members', maya.id, { iss: 'members' }),
      'in this service’s name': await proofBy('members', maya.id, { iss: issuer() }),
      'about somebody else': await proofBy('members', ann.id),
      'for something else': await proofBy('members', maya.id, { type: 'fg-delivery+jwt' }),
      'for another site': await proofBy('members', maya.id, { aud: 'https://elsewhere.test' }),
      'run out': await proofBy('members', maya.id, { at: Date.now() / 1000 - 3 * DAY, days: 2 }),
      'for longer than one is good': await proofBy('members', maya.id, { days: 90 }),
    }
    for (const [what, proof] of Object.entries(refused)) {
      const { status, body } = await ask({ account: maya.id, method: 'Email', proof })
      expect([what, status, body.reason, JSON.stringify(body).includes(maya.email)]).toEqual([what, 403, 'Forbidden', false])
    }
    expect(mayWrite).not.toHaveBeenCalled()
    expect(await usesOf(maya)).toEqual([])
  })

  it('goes by one for as long as it is good, however often it is asked, and does not say it back', async () => {
    const maya = await somebody()
    const proof = await proofBy('members', maya.id, { at: Date.now() / 1000 - 50 * DAY })
    for (const method of ['Email', 'Mail']) expect(await ask({ account: maya.id, method, proof })).toMatchObject({ status: 200, body: { spec: { account: maya.id, method } } })
    expect(JSON.stringify((await ask({ account: maya.id, method: 'Email', proof })).body)).not.toContain(proof)
  })

  it('is to be asked again where the service that writes to them is down, and does not say no', async () => {
    const maya = await somebody()
    isAway = true
    const { status, body } = await ask({ account: maya.id, method: 'Email', service: 'away' })
    isAway = false
    expect([status, body.reason]).toEqual([503, 'ServiceUnavailable'])
  })

  it('writes to them about their own account whatever the documents say, and keeps no note of that', async () => {
    const maya = await somebody()
    mayWrite.mockResolvedValue({ allowed: false })
    expect((await ask({ account: maya.id, method: 'Email', service: 'id' })).body.status.email).toBe(maya.email)
    expect(mayWrite).not.toHaveBeenCalled()
    expect(await usesOf(maya)).toEqual([])
  })

  it('keeps when each last had something sent, once for each address', async () => {
    const maya = await somebody()
    const review = (method: string, service: string) => ask({ account: maya.id, method, service })
    await review('Email', 'members')
    const [before] = await on.contactUsesOf(await on.db(), maya)
    await review('Email', 'members')
    await review('Mail', 'members')
    await review('CertifiedMail', 'members')
    await review('Email', 'gate')
    expect(await usesOf(maya)).toEqual(['gate email', 'members email', 'members mailing_address'])
    const after = (await on.contactUsesOf(await on.db(), maya)).find(({ service, detail }) => service === 'members' && detail === 'email')!
    expect(after.lastAt.getTime()).toBeGreaterThan(before.lastAt.getTime())
  })

  it('is of whoever has the account: nothing is left of it once that is somebody else', async () => {
    // Nobody proved it, so whoever does has it from then on.
    const theirs = await somebody({ proven: false })
    await ask({ account: theirs.id, method: 'Mail', service: 'members' })
    expect(await usesOf(theirs)).toEqual(['members mailing_address'])
    const { account } = await on.proveEmail(await on.db(), TENANT, theirs.email)
    expect(account.id).toBe(theirs.id)
    expect(await usesOf(theirs)).toEqual([])
  })

  it('gives nothing out of an account that becomes somebody else’s as it is asked about', async () => {
    const theirs = await somebody({ proven: false })
    mayWrite.mockImplementation(async () => {
      await asOneRequest(async () => on.proveEmail(await on.db(), TENANT, theirs.email))
      return { allowed: true }
    })
    const { status, body } = await ask({ account: theirs.id, method: 'Mail', service: 'members' })
    expect([status, JSON.stringify(body).includes('Mill Road')]).toEqual([409, false])
    expect(await usesOf(theirs)).toEqual([])
  })
})
