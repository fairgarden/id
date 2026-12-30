import { randomUUID } from 'node:crypto'
import http from 'node:http'
import type { AddressInfo } from 'node:net'
import { and, desc, eq } from 'drizzle-orm'
import type Provider from 'oidc-provider'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import type * as api from '@fairgarden/id/lib/api/schemas'
import { deletePasskey, findAccount, findAccountByEmail, listPasskeys, proveEmail, updateProfile } from '@fairgarden/id/lib/server/accounts'
import { adapterFor } from '@fairgarden/id/lib/server/adapter'
import { forOidcProvider, parse } from '@fairgarden/id/lib/server/api-http'
import {
  createInteractionConsent,
  createInteractionIdentification,
  createInteractionLogin,
  createInteractionPasskey,
  createInteractionPasskeyChallenge,
  deleteInteraction,
  deleteInteractionLogin,
  patchInteractionAccount,
  readInteraction,
} from '@fairgarden/id/lib/server/api-interactions'
import type { Route } from '@fairgarden/id/lib/server/api-route'
import { parseServices, type Service } from '@fairgarden/id/lib/server/config'
import { db } from '@fairgarden/id/lib/server/db'
import { asOneRequest } from '@fairgarden/id/lib/server/passing'
import { siteProvider } from '@fairgarden/id/lib/server/provider'
import { accounts, grants, interactions, mockMessages } from '@fairgarden/id/lib/server/schema'
import { SoftwareAuthenticator } from './helpers/authenticator'
import { useDatabase } from './helpers/database'
import { SITE } from './helpers/site'

/**
 * One sign-in, asked two things at once: what somebody gave up on arrives
 * late, or another tab got there first. Whatever comes first is what it is,
 * and whoever comes second is told that it is not theirs.
 */
describe('a sign-in', () => {
  useDatabase()
  const { tenant } = SITE
  let provider: Provider
  /** Something else that is done to it just after the next request has read it. */
  let meanwhile: (() => Promise<unknown>) | undefined

  beforeAll(async () => {
    ;({ provider } = await siteProvider(SITE))
    // By its name, as there is no browser here to have its cookie.
    vi.spyOn(provider, 'interactionDetails').mockImplementation(async (request) => {
      const found = await provider.Interaction.find(/interactions\/([^/]+)/.exec(request.url!)![1])
      const happen = meanwhile
      meanwhile = undefined
      await happen?.()
      if (!found) throw new Error('interaction session not found')
      return found
    })
  })

  const begin = async (more: Record<string, unknown> = {}): Promise<string> => {
    const uid = randomUUID()
    const state = { returnTo: `${SITE.issuer}/oidc/auth/${uid}`, prompt: { name: 'login', reasons: ['no_session'], details: {} }, params: { client_id: 'events', scope: 'openid email legal_name' } }
    await adapterFor(tenant)('Interaction').upsert(uid, { ...state, ...more, iat: Math.floor(Date.now() / 1000), exp: Math.floor(Date.now() / 1000) + 3600 } as never, 3600)
    return uid
  }
  const ask = async (route: Route, uid: string, spec?: object, services: Service[] = []) => {
    const url = `${SITE.issuer}/api/v1alpha1/${route.path.replace('{name}', uid)}`
    const answer = await asOneRequest(async () => {
      const request = new Request(url, { method: route.method })
      const context = { request, params: { name: uid }, locale: 'en' as const, site: SITE, services, provider, oidc: forOidcProvider(request) }
      return route.handle(context, route.body ? parse(route.body, { spec }) : undefined)
    })
    return (answer as { body: unknown }).body as api.Interaction
  }
  const identify = (uid: string, email: string) => ask(createInteractionIdentification, uid, { email })
  const whose = async (uid: string) => {
    const { phase, account } = (await ask(readInteraction, uid)).status
    return [phase, account?.email]
  }
  const at = async (email: string) => findAccountByEmail(await db(), tenant, email)
  const code = async (to: string) => {
    const [sent] = await (await db()).select().from(mockMessages).where(and(eq(mockMessages.tenant, tenant), eq(mockMessages.to, to))).orderBy(desc(mockMessages.id)).limit(1)
    return /\b\d{6}\b/.exec(sent.text)![0]
  }
  const conflict = { code: 409, details: { kind: 'Interaction' } }

  let people = 0
  const address = (name: string) => `${name}-${(people += 1)}@signing-in.test`
  /** Somebody whose address is proven, with no passkey. */
  const known = async (name: string) => {
    const email = address(name)
    const { account } = await proveEmail(await db(), tenant, email)
    await updateProfile(await db(), tenant, account.id, { legalName: `${name} Known` })
    return { id: account.id, email }
  }

  /** Add a passkey to whoever is signed in to one, and use one to sign in to one. */
  const addPasskey = async (uid: string) => {
    const device = new SoftwareAuthenticator('http://localhost:3010')
    const { status } = (await ask(createInteractionPasskeyChallenge, uid, { purpose: 'Register' })) as unknown as api.PasskeyChallenge
    await ask(createInteractionPasskey, uid, { credential: device.create(status.options) })
    return device
  }
  const passkeyFor = async (uid: string, device: SoftwareAuthenticator) => {
    const { status } = (await ask(createInteractionPasskeyChallenge, uid, { purpose: 'Authenticate' })) as unknown as api.PasskeyChallenge
    return { method: 'Passkey', credential: device.get(status.options) }
  }

  describe('that somebody has signed in to', () => {
    it('is not taken over by an address given up on, which gets no account either', async () => {
      const uid = await begin()
      const [slip, right] = [address('adda'), address('ada')]
      // Both had read that nobody was signed in: the mistake is answered last.
      meanwhile = () => identify(uid, right)
      await expect(identify(uid, slip)).rejects.toMatchObject(conflict)
      expect(await whose(uid)).toEqual(['Authenticated', right])
      expect(await at(slip)).toBeUndefined()
      // And after that, it is refused as it comes.
      await expect(identify(uid, slip)).rejects.toMatchObject(conflict)
      expect(await at(slip)).toBeUndefined()
    })

    it('is not taken over by a code, nor by a passkey', async () => {
      const ben = await known('ben')
      const uid = await begin()
      await identify(uid, ben.email)
      const mine = address('ada')
      const spec = { method: 'EmailCode', code: await code(ben.email) }
      meanwhile = () => identify(uid, mine)
      await expect(ask(createInteractionLogin, uid, spec)).rejects.toMatchObject(conflict)
      expect(await whose(uid)).toEqual(['Authenticated', mine])

      const device = await addPasskey(await begin({ result: { login: { accountId: ben.id, amr: ['otp'] } } }))
      const next = await begin()
      const answer = await passkeyFor(next, device)
      const other = address('ada')
      meanwhile = () => identify(next, other)
      await expect(ask(createInteractionLogin, next, answer)).rejects.toMatchObject(conflict)
      expect(await whose(next)).toEqual(['Authenticated', other])
    })
  })

  describe('that asks what a service may see', () => {
    /** What another service answers to each question, and what it is asked for. */
    const said: Record<string, { claims: unknown; reasons?: unknown }> = {}
    const server = http.createServer(async (req, res) => {
      let body = ''
      for await (const chunk of req) body += chunk
      const { request } = JSON.parse(body)
      const response = { uid: request.uid, ...said[req.url!.slice(1)] }
      res.setHeader('content-type', 'application/json')
      res.end(JSON.stringify({ apiVersion: 'id.fairgarden.org/v1alpha1', kind: 'ClaimsReview', response }))
    })
    let services: Service[]
    beforeAll(async () => {
      await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
      const { port } = server.address() as AddressInfo
      services = parseServices({
        FG_ID_SERVICE_MEMBERS_URL: 'http://localhost:3011',
        FG_ID_SERVICE_MEMBERS_CLAIMS_ENDPOINT: `http://127.0.0.1:${port}/members`,
        FG_ID_SERVICE_MEMBERS_CLAIMS: 'membership',
        FG_ID_SERVICE_TRAINING_URL: 'http://localhost:3012',
        FG_ID_SERVICE_TRAINING_CLAIMS_ENDPOINT: `http://127.0.0.1:${port}/training`,
        FG_ID_SERVICE_TRAINING_CLAIMS: 'training:level,score,badges',
      })
    })
    afterAll(() => void server.close())
    const asked = async (...missingOIDCScope: string[]) => {
      const { id } = await known('rosa')
      const prompt = { name: 'consent', reasons: ['op_scopes_missing'], details: { missingOIDCScope } }
      const uid = await begin({ prompt, session: { accountId: id, uid: randomUUID() }, lastSubmission: { login: { accountId: id } } })
      return (await ask(readInteraction, uid, undefined, services)).status.consent!.scopes
    }

    it('says what another would share as that service has it, and beside that the same lines as ever', async () => {
      const since = '2026-12-30T09:28:16.904Z'
      said.members = { claims: { membership: { status: 'active', since, roles: ['Tool Committee'] } }, reasons: { 'membership.dues': 'Those stay with the treasurer.' } }
      said.training = {
        claims: { level: 'gold', score: null, badges: { tools: ['saw', 'drill'], none: [], first: { year: 2020, passed: true } }, email: 'forged@example.com' },
        reasons: { score: 'Scores stay with whoever taught them.', 'level.date': 7, elsewhere: 'Not asked about.' },
      }
      const [membership, training, email] = await asked('membership', 'training', 'email')
      expect(membership.preview).toEqual(['status: active', `since: ${since}`, 'roles: Tool Committee', 'Not shared: Those stay with the treasurer.'])
      expect(training.preview).toEqual(['gold', 'tools: saw, drill', 'none: none', 'first: year: 2020', 'first: passed: true', 'Not shared: Scores stay with whoever taught them.', 'Not shared: 7'])
      expect(email.preview).toEqual([expect.stringContaining('@')])

      expect(membership).toMatchObject({ supplied: said.members.claims, withheld: [{ claim: 'membership.dues', reason: 'Those stay with the treasurer.' }] })
      expect(training.supplied).toEqual({ level: 'gold', score: null, badges: { tools: ['saw', 'drill'], none: [], first: { year: 2020, passed: true } } })
      // Of its own alone. A number is no reason to show anybody, and that is kept back all the same.
      expect(training.withheld).toEqual([{ claim: 'score', reason: 'Scores stay with whoever taught them.' }, { claim: 'level.date', reason: null }])
      expect([membership.unanswered, training.unanswered]).toEqual([false, false])
      expect(email).toMatchObject({ supplied: null, withheld: [] })
      expect(email).not.toHaveProperty('unanswered')
    })

    it('says that nothing is, where that service answers and has nothing', async () => {
      said.members = { claims: { membership: null } }
      said.training = { claims: {} }
      const [membership, training] = await asked('membership', 'training')
      expect(membership).toMatchObject({ preview: [], supplied: { membership: null }, withheld: [], unanswered: false })
      expect(training).toMatchObject({ preview: [], supplied: {}, withheld: [], unanswered: false })
    })

    it('says that it does not know, where that service does not answer, and what the others said', async () => {
      const warned = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
      said.members = { claims: { membership: { status: 'suspended', dues: 120 } } }
      for (const silence of [{ claims: null }, undefined]) {
        if (silence) said.training = silence
        else delete said.training
        const [membership, training] = await asked('membership', 'training')
        expect(membership).toMatchObject({ supplied: { membership: { status: 'suspended', dues: 120 } }, unanswered: false })
        expect(training).toMatchObject({ available: true, preview: [], supplied: {}, withheld: [], unanswered: true })
      }
      expect(warned).toHaveBeenCalledTimes(2)
    })
  })

  describe('that is cancelled', () => {
    /** Somebody asked what a service may have. */
    const asked = async () => {
      const { id } = await known('cleo')
      const prompt = { name: 'consent', reasons: ['op_scopes_missing'], details: { missingOIDCScope: ['openid', 'email', 'legal_name'] } }
      return { id, uid: await begin({ prompt, session: { accountId: id, uid: randomUUID() }, lastSubmission: { login: { accountId: id } } }) }
    }
    const allow = (uid: string) => ask(createInteractionConsent, uid, { scopes: ['openid', 'email'] })
    const given = async (id: string) => (await (await db()).select().from(grants).where(eq(grants.accountId, id))).length

    it('after they said yes stays as it is, and the answer says so', async () => {
      const { id, uid } = await asked()
      expect((await allow(uid)).status.phase).toBe('Completed')
      const { status } = await ask(deleteInteraction, uid)
      expect(status).toMatchObject({ phase: 'Completed', returnTo: expect.any(String) })
      expect(await whose(uid)).toMatchObject(['Completed', expect.any(String)])
      expect(await given(id)).toBe(1)

      // The same where the yes comes while it is being cancelled.
      const late = await asked()
      meanwhile = () => allow(late.uid)
      expect((await ask(deleteInteraction, late.uid)).status.phase).toBe('Completed')
      expect(await given(late.id)).toBe(1)
    })

    it('first is over: a yes that comes after leaves nothing for the service', async () => {
      const { id, uid } = await asked()
      meanwhile = () => ask(deleteInteraction, uid)
      await expect(allow(uid)).rejects.toMatchObject(conflict)
      expect((await ask(readInteraction, uid)).status.phase).toBe('Aborted')
      expect(await given(id)).toBe(0)
      expect((await ask(deleteInteraction, uid)).status.phase).toBe('Aborted')
    })

    it('while somebody was signing in to it is cancelled all the same', async () => {
      const uid = await begin()
      meanwhile = () => identify(uid, address('dora'))
      expect((await ask(deleteInteraction, uid)).status.phase).toBe('Aborted')
    })
  })

  describe('that is started again', () => {
    it('leaves nothing of an account that was made in it, and can’t be gone on with', async () => {
      const uid = await begin()
      const slip = address('adda')
      await identify(uid, slip)
      await ask(patchInteractionAccount, uid, { legalName: 'Ada Real Lovelace', preferredName: 'Ada' })
      const { status } = await ask(deleteInteractionLogin, uid)
      expect(status).toMatchObject({ phase: 'Restarted', account: null, returnTo: `${SITE.issuer}/oidc/auth/${uid}` })
      expect(await at(slip)).toBeUndefined()
      const [kept] = await (await db()).execute(`select state::text from id_interactions where id = '${uid}'`).then(({ rows }) => rows as { state: string }[])
      expect(kept.state).not.toMatch(/Lovelace|adda/)

      // By another tab that still shows it, or by an answer that comes late.
      await expect(ask(patchInteractionAccount, uid, { legalName: 'Ada Real Lovelace' })).rejects.toMatchObject(conflict)
      await expect(identify(uid, slip)).rejects.toMatchObject(conflict)
      expect(await at(slip)).toBeUndefined()
      // Pressed again, as no answer came: the same.
      expect((await ask(deleteInteractionLogin, uid)).status.phase).toBe('Restarted')
      expect((await ask(deleteInteraction, uid)).status.phase).toBe('Restarted')

      // Whoever has that address finds nothing of theirs there.
      const { account } = await proveEmail(await db(), tenant, slip)
      expect(account).toMatchObject({ legalName: null, preferredName: null })
    })

    it('leaves another’s account as it was, and one that is used', async () => {
      const ben = await known('ben')
      const uid = await begin()
      await identify(uid, ben.email)
      await ask(createInteractionLogin, uid, { method: 'EmailCode', code: await code(ben.email) })
      expect((await ask(deleteInteractionLogin, uid)).status.phase).toBe('Restarted')
      expect(await findAccount(await db(), tenant, ben.id)).toMatchObject({ legalName: 'ben Known', emailVerified: true })

      const save = async (model: string, payload: object) => adapterFor(tenant)(model).upsert(randomUUID(), payload as never, 600)
      const ways: Record<string, (accountId: string) => Promise<unknown>> = {
        'signed in elsewhere': (accountId) => save('Session', { accountId, uid: randomUUID() }),
        'in a service': (accountId) => save('Grant', { accountId, clientId: 'events', openid: { scope: 'openid' } }),
        'signing in elsewhere': (accountId) => begin({ result: { login: { accountId, amr: ['pop'] } } }),
        'proven meanwhile': async (accountId) => (await db()).update(accounts).set({ emailVerified: true }).where(eq(accounts.id, accountId)),
      }
      for (const [how, use] of Object.entries(ways)) {
        const here = await begin()
        const email = address('used')
        await identify(here, email)
        await use((await at(email))!.id)
        expect((await ask(deleteInteractionLogin, here)).status.phase, how).toBe('Restarted')
        expect(await at(email), how).toBeDefined()
      }
    })

    it('leaves an account that somebody came in to with its passkey, whatever became of that since', async () => {
      /** Makes one with a passkey, in a sign-in that stays open. */
      const make = async () => {
        const here = await begin()
        const email = address('synced')
        await identify(here, email)
        return { here, email, device: await addPasskey(here) }
      }
      /** Comes in with it elsewhere, and out again: no session, grant or sign-in is left to tell by. */
      const comeAndGo = async (device: SoftwareAuthenticator) => {
        const there = await begin()
        expect((await ask(createInteractionLogin, there, await passkeyFor(there, device))).status.phase).toBe('Authenticated')
        await (await db()).delete(interactions).where(eq(interactions.id, there))
      }
      const unused = await make()
      expect((await ask(deleteInteractionLogin, unused.here)).status.phase).toBe('Restarted')
      expect(await at(unused.email)).toBeUndefined()

      const used = await make()
      await comeAndGo(used.device)
      expect((await ask(deleteInteractionLogin, used.here)).status.phase).toBe('Restarted')
      expect(await at(used.email)).toMatchObject({ emailVerified: false })

      // Nor once that passkey was removed, which takes what says that it was used.
      const removed = await make()
      await comeAndGo(removed.device)
      const other = await begin()
      const { id } = (await at(removed.email))!
      for (const passkey of await listPasskeys(await db(), tenant, id)) expect(await deletePasskey(await db(), tenant, id, passkey.id)).toBe(true)
      await expect(ask(deleteInteractionLogin, removed.here)).rejects.toMatchObject({ code: 410 })
      expect(await at(removed.email)).toBeDefined()
      expect(await whose(other)).toEqual(['LoginRequired', undefined])

      // One that was never used says nothing, so removing it ends nothing.
      const spare = await make()
      const [passkey] = await listPasskeys(await db(), tenant, (await at(spare.email))!.id)
      await deletePasskey(await db(), tenant, passkey.accountId, passkey.id)
      expect(await whose(spare.here)).toEqual(['Authenticated', spare.email])
    })

    it('is not, where nobody has signed in or it is over', async () => {
      const uid = await begin()
      await expect(ask(deleteInteractionLogin, uid)).rejects.toMatchObject(conflict)
      await ask(deleteInteraction, uid)
      await expect(ask(deleteInteractionLogin, uid)).rejects.toMatchObject(conflict)
    })

    it('is over for whoever pressed that as the address was proven by its owner', async () => {
      const uid = await begin()
      const email = address('owner')
      await identify(uid, email)
      meanwhile = async () => asOneRequest(async () => proveEmail(await db(), tenant, email))
      await expect(ask(deleteInteractionLogin, uid)).rejects.toMatchObject({ code: 410 })
      expect(await at(email)).toMatchObject({ emailVerified: true })
    })
  })
})
