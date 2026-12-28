import http from 'node:http'
import type { AddressInfo } from 'node:net'
import { eq } from 'drizzle-orm'
import { exportJWK, generateKeyPair, SignJWT, type CryptoKey } from 'jose'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { useDatabase } from './helpers/database'

/**
 * Opening a new site, and inviting its members: nobody has an account before
 * somebody with its key makes the first, nobody else has one until the first
 * member is invited, and only the service that keeps the membership invites.
 */

const TENANT = 'garden.test'
const KEY = 'a-key-of-more-than-twenty-four-characters'

let signing: CryptoKey
let other: CryptoKey
const server = http.createServer(async (_request, response) => {
  response.setHeader('content-type', 'application/json')
  response.end(JSON.stringify({ keys: [{ ...(await exportJWK(keys.publicKey)), kid: 'members-1', alg: 'RS256', use: 'sig' }] }))
})
let keys: Awaited<ReturnType<typeof generateKeyPair>>
let origin = ''

const load = async () => {
  const [accounts, db, organization, schema, site, config, clients, invitations, api] = await Promise.all([
    import('@fairgarden/id/lib/server/accounts'),
    import('@fairgarden/id/lib/server/db'),
    import('@fairgarden/id/lib/server/organization'),
    import('@fairgarden/id/lib/server/schema'),
    import('@fairgarden/id/lib/server/site'),
    import('@fairgarden/id/lib/server/config'),
    import('@fairgarden/id/lib/server/clients'),
    import('@fairgarden/id/lib/server/api-invitations'),
    import('@fairgarden/id/lib/server/api'),
  ])
  return { ...accounts, ...db, ...organization, ...schema, ...site, ...config, ...clients, ...invitations, ...api }
}
type Loaded = Awaited<ReturnType<typeof load>>

describe('setting a site up', () => {
  useDatabase()
  let on: Loaded
  beforeAll(async () => {
    keys = await generateKeyPair('RS256')
    signing = keys.privateKey
    other = (await generateKeyPair('RS256')).privateKey
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
    origin = `http://127.0.0.1:${(server.address() as AddressInfo).port}/members`
    Object.assign(process.env, {
      FG_TENANT: TENANT,
      FG_ID_URL: `https://${TENANT}`,
      FG_SETUP_KEY: KEY,
      FG_ID_MOCK_EMAIL: 'true',
      FG_ID_SERVICE_MEMBERS_URL: origin,
      FG_ID_SERVICE_MEMBERS_CLAIMS: 'membership',
    })
    on = await load()
  })
  afterAll(() => new Promise((resolve) => server.close(resolve)))
  beforeEach(async () => {
    const database = await on.db()
    for (const table of [on.organizations, on.accounts, on.mockMessages, on.replays]) await database.delete(table)
  })

  const site = (base = `https://${TENANT}`) => on.siteFor(TENANT, { base, single: true })
  /** An account for an address, as somebody new asks for one. */
  const join = async (email: string, key?: string, { services }: { services?: [] } = {}) => {
    const at = site()
    const known = services ?? (await on.servicesFor(at))
    return (await on.db()).transaction(async (tx) => {
      const admitted = await on.admitAccount(tx, at, { key, services: known })
      const account = (await on.createAccount(tx, TENANT, { email, locale: 'en' }))!
      await admitted(account.id)
      return account
    })
  }
  const stage = async () => (await on.standingOf(await on.db(), TENANT)).stage

  it('opens with its key, for whoever has it, and nobody else has an account meanwhile', async () => {
    expect(await stage()).toBe('Unopened')
    expect(on.keyAsked(site())).toBe('Asked')
    for (const wrong of [undefined, '', 'wrong', `${KEY}x`]) await expect(join('ann@example.com', wrong)).rejects.toMatchObject({ code: 403, details: { causes: [{ field: 'spec.setupKey', reason: 'SiteNotSetUp' }] } })
    expect(await stage()).toBe('Unopened')

    const ann = await join('ann@example.com', ` ${KEY} `)
    expect(await on.standingOf(await on.db(), TENANT)).toEqual({ stage: 'Opening', openedBy: ann.id })
    // Once they have proven their address, the key opens it no more: the next has nothing to open.
    await (await on.db()).update(on.accounts).set({ emailVerified: true })
    for (const key of [undefined, KEY]) await expect(join('ben@example.com', key)).rejects.toMatchObject({ code: 403, details: { causes: [{ field: 'spec.email' }] } })

    // Only the service that keeps the membership is told who it is, and only until they are done.
    const services = await on.servicesFor(site())
    const claim = async (client: string, sub: string) => on.organizerClaim(await on.db(), TENANT, services, { client, sub })
    expect(await claim('members', ann.id)).toEqual({ organizer: true })
    expect(await claim('members', 'someone-else')).toEqual({})
    expect(await claim('training', ann.id)).toEqual({})
    await on.setUp(await on.db(), TENANT)
    expect(await claim('members', ann.id)).toEqual({})
    expect(await stage()).toBe('SetUp')
    await join('ben@example.com')
  })

  it('opens again with its key while nobody can say that whoever opened it has a way back in', async () => {
    const { and, eq: is } = await import('drizzle-orm')
    const mistyped = await join('ann@exmaple.com', KEY)
    const database = await on.db()
    const asked = async () => on.keyAskedAt(database, site(), await on.standingOf(database, TENANT))
    expect(await asked()).toBe('Asked')
    await expect(join('ann@example.com', 'not-the-key-of-this-garden-at-all')).rejects.toMatchObject({ code: 403, details: { causes: [{ field: 'spec.setupKey' }] } })
    await expect(join('ben@example.com')).rejects.toMatchObject({ code: 403, details: { causes: [{ field: 'spec.email' }] } })
    const ann = await join('ann@example.com', KEY)
    expect(await on.standingOf(database, TENANT)).toEqual({ stage: 'Opening', openedBy: ann.id })
    const services = await on.servicesFor(site())
    expect(await on.organizerClaim(database, TENANT, services, { client: 'members', sub: mistyped.id })).toEqual({})
    expect(await on.organizerClaim(database, TENANT, services, { client: 'members', sub: ann.id })).toEqual({ organizer: true })

    // With an address that is proven theirs, they have one.
    await database.update(on.accounts).set({ emailVerified: true }).where(and(is(on.accounts.tenant, TENANT), is(on.accounts.id, ann.id)))
    expect(await asked()).toBe('NotAsked')
    await expect(join('cleo@example.com', KEY)).rejects.toMatchObject({ code: 403, details: { causes: [{ field: 'spec.email' }] } })
  })

  it('opens again with its key where they started again, and what they opened it with is gone', async () => {
    const mistyped = await join('ann@exmaple.com', KEY)
    const database = await on.db()
    await database.transaction((tx) => on.deleteUnused(tx, TENANT, mistyped.id))
    expect(await database.select().from(on.accounts)).toEqual([])
    // Not to anybody who comes, though there is nobody there.
    await expect(join('ben@example.com')).rejects.toMatchObject({ code: 403 })
    expect(await on.keyAskedAt(database, site(), await on.standingOf(database, TENANT))).toBe('Asked')
    const ann = await join('ann@example.com', KEY)
    expect(await on.standingOf(database, TENANT)).toEqual({ stage: 'Opening', openedBy: ann.id })
  })

  it('is one person’s who opened it, where two come at once', async () => {
    const both = await Promise.allSettled([join('ann@example.com', KEY), join('ben@example.com', KEY)])
    const accounts = both.flatMap((one) => (one.status === 'fulfilled' ? [one.value.id] : []))
    expect(accounts.length).toBeGreaterThan(0)
    const { stage: now, openedBy } = await on.standingOf(await on.db(), TENANT)
    expect(now).toBe('Opening')
    expect(accounts).toContain(openedBy)
    expect(await (await on.db()).select().from(on.organizations)).toHaveLength(1)
  })

  it('is set up where there were accounts before there was a key, or nothing to set up', async () => {
    await on.createAccount(await on.db(), TENANT, { email: 'old@example.com', locale: 'en' })
    expect(await stage()).toBe('SetUp')
    await join('new@example.com')
    expect(await (await on.db()).select().from(on.organizations)).toEqual([])

    await (await on.db()).delete(on.accounts)
    // With no service that says who its members are, opening it is all there is to do.
    await join('ann@example.com', KEY, { services: [] })
    expect(await stage()).toBe('SetUp')
  })

  it('asks for no key on a computer it is worked on, unless there is one, and says where one is missing', () => {
    const config = on.getConfig()
    const { setupKey } = config
    expect(on.keyAsked(site('http://localhost:3010'))).toBe('Asked')
    try {
      config.setupKey = undefined
      expect([on.keyAsked(site('http://localhost:3010')), on.keyAsked(site())]).toEqual(['NotAsked', 'Missing'])
      config.setupKey = 'short'
      expect(on.keyAsked(site())).toBe('Missing')
    } finally {
      config.setupKey = setupKey
    }
  })

  it('has a key for each of many tenants, made from the secret', () => {
    const { secrets } = on.getConfig()
    const was = secrets.current
    try {
      secrets.current = 'one secret of the deployment'
      const [one] = on.setupKeysOf({ tenant: 'one.test', single: false })
      expect(one).toMatch(/^[\w-]{43}$/)
      expect(on.setupKeysOf({ tenant: 'one.test', single: false })).toEqual([one])
      expect(on.setupKeysOf({ tenant: 'two.test', single: false })).not.toContain(one)
    } finally {
      secrets.current = was
    }
  })

  describe('inviting', () => {
    const TYPE = 'fg-invitation+jwt'
    const token = ({ key = signing, sub = 'cleo@example.com', type = TYPE, iss = 'members', aud = site().issuer, jti = crypto.randomUUID(), age = 0 } = {}) =>
      new SignJWT({}).setProtectedHeader({ alg: 'RS256', kid: 'members-1', typ: type }).setIssuer(iss).setAudience(aud).setSubject(sub).setJti(jti).setIssuedAt(Math.floor(Date.now() / 1000) - age).setExpirationTime(Math.floor(Date.now() / 1000) - age + 60 + age * 2).sign(key)
    const invite = async (bearer: string | undefined, spec: Record<string, unknown> = {}) => {
      const response = await on.serve(on.createInvitation)(
        new Request(`https://${TENANT}/api/v1alpha1/invitations`, {
          method: 'POST',
          headers: { host: TENANT, 'x-forwarded-proto': 'https', 'content-type': 'application/json', ...(bearer ? { authorization: `Bearer ${bearer}` } : {}) },
          body: JSON.stringify({ spec: { email: 'cleo@example.com', url: `${origin}/join`, ...spec } }),
        }),
        { params: Promise.resolve({ tenant: `host~${TENANT}` }) }
      )
      return { status: response.status, body: await response.json() }
    }
    const sent = async () => (await on.db()).select().from(on.mockMessages).where(eq(on.mockMessages.tenant, TENANT))

    it('writes to them, and sets the site up', async () => {
      expect((await invite(await token())).status).toBe(409)
      await join('ann@example.com', KEY)
      const { status, body } = await invite(await token(), { locale: 'es' })
      expect([status, body.kind]).toEqual([201, 'Invitation'])
      const [message] = await sent()
      expect(message).toMatchObject({ to: 'cleo@example.com', subject: expect.stringContaining('le invita') })
      expect(message.text).toContain(`${origin}/join`)
      expect(await stage()).toBe('SetUp')
      await join('cleo@example.com')
    })

    it('is for that service alone, with a request signed for this once', async () => {
      await join('ann@example.com', KEY)
      const jti = crypto.randomUUID()
      const refused = [undefined, 'not-a-token', await token({ key: other }), await token({ type: 'JWT' }), await token({ iss: 'training' }), await token({ aud: 'https://elsewhere.test' }), await token({ age: 600 })]
      for (const bearer of refused) expect((await invite(bearer)).status).toBe(401)
      expect((await invite(await token({ sub: 'dora@example.com' }))).status).toBe(403)
      for (const url of ['https://elsewhere.test/join', origin.replace('/members', '/membership'), 'javascript:alert(1)']) expect((await invite(await token(), { url })).status, url).toBe(422)
      expect(await sent()).toEqual([])
      expect(await stage()).toBe('Opening')

      const once = await token({ jti })
      expect((await invite(once)).status).toBe(201)
      expect((await invite(once)).status).toBe(401)
      expect(await sent()).toHaveLength(1)
      // Its clock may be a few seconds off.
      expect((await invite(await token({ age: -3 }))).status).toBe(201)
      expect((await invite(await token({ age: -30 }))).status).toBe(401)
    })
  })
})
