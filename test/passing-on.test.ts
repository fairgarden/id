import { and, eq } from 'drizzle-orm'
import { describe, expect, it } from 'vitest'
import { addPasskey, createAccount, findAccount, findPasskey, listPasskeys, proveEmail, verifyEmail } from '@fairgarden/id/lib/server/accounts'
import { adapterFor, findGrantId } from '@fairgarden/id/lib/server/adapter'
import { db } from '@fairgarden/id/lib/server/db'
import { asOneRequest, isStillTheirs } from '@fairgarden/id/lib/server/passing'
import { accessTokens, accounts, authorizationCodes, grants, interactions, refreshTokens, sessions } from '@fairgarden/id/lib/server/schema'
import { useDatabase } from './helpers/database'
import { SITE } from './helpers/site'

const { tenant } = SITE
const store = (model: string) => adapterFor(tenant)(model)
type Fields = Record<string, unknown>
const save = (model: string, id: string, payload: Fields) => store(model).upsert(id, payload as never, 600)
/** As oidc-provider has it once it is read: what it saves again is without what it was asked for by. */
const read = async (model: string, id: string) => {
  const found = (await store(model).find(id)) as Fields | undefined
  if (!found) return undefined
  const { jti: _jti, ...payload } = found
  return payload
}

let people = 0
/** Somebody in an account whose address they never proved, in a service with a grant and everything issued under it. */
const somebody = async () => {
  const n = (people += 1)
  const email = `passes-${n}@example.com`
  const { id } = (await createAccount(await db(), tenant, { email }))!
  const names = { session: `s${n}`, uid: `u${n}`, grant: `g${n}`, interaction: `i${n}` }
  const under = { accountId: id, clientId: 'events', grantId: names.grant, scope: 'openid', gty: 'authorization_code', sessionUid: names.uid }
  const code = { ...under, gty: undefined, redirectUri: 'https://events.test/auth/callback', codeChallenge: 'c', codeChallengeMethod: 'S256' }
  await save('Grant', names.grant, { accountId: id, clientId: 'events', openid: { scope: 'openid email legal_name' } })
  await save('Session', names.session, { uid: names.uid, accountId: id, loginTs: Math.floor(Date.now() / 1000), authorizations: { events: { sid: 'sid', grantId: names.grant } } })
  await save('Interaction', names.interaction, { session: { accountId: id, uid: names.uid }, params: {} })
  await save('AuthorizationCode', `c${n}`, code)
  await save('AccessToken', `a${n}`, under)
  await save('RefreshToken', `r${n}`, under)
  return { n, id, email, ...names, under, code }
}
type Somebody = Awaited<ReturnType<typeof somebody>>

/** Everything there is of an account. */
const everything = async (id: string) => {
  const database = await db()
  const issued = async (table: typeof authorizationCodes | typeof accessTokens | typeof refreshTokens) =>
    (await database.select({ id: table.id }).from(table).innerJoin(grants, and(eq(grants.tenant, table.tenant), eq(grants.id, table.grantId))).where(eq(grants.accountId, id))).length
  return {
    sessions: (await database.select().from(sessions).where(eq(sessions.accountId, id))).length,
    interactions: (await database.select().from(interactions).where(eq(interactions.sessionAccountId, id))).length,
    codes: await issued(authorizationCodes),
    tokens: (await issued(accessTokens)) + (await issued(refreshTokens)),
    grants: (await database.select().from(grants).where(eq(grants.accountId, id))).map((grant) => grant.id),
  }
}
const ONLY_ITS_GRANT = { sessions: 0, interactions: 0, codes: 0, tokens: 0, grants: [expect.any(String)] }

/** A request that reads something, and goes on with it once `meanwhile` is done elsewhere. */
const across = async <Read, Done>(before: () => Promise<Read>, meanwhile: () => Promise<unknown>, after: (read: Read) => Promise<Done>): Promise<Done> => {
  let hasRead = () => {}
  let goOn = () => {}
  const reading = new Promise<void>((resolve) => (hasRead = resolve))
  const going = new Promise<void>((resolve) => (goOn = resolve))
  const request = asOneRequest(async () => {
    const found = await before()
    hasRead()
    await going
    return after(found)
  })
  request.catch(() => undefined)
  await Promise.race([reading, request])
  // Not a part of that request: another, or it would be the one the account passed on in.
  await meanwhile()
  goOn()
  return request
}
const passes = (person: Somebody) => async () => proveEmail(await db(), tenant, person.email)

describe('an account', () => {
  useDatabase()

  describe('as it passes to whoever proves its address, a request of whoever had it', () => {
    const refused = { error: 'invalid_grant' }

    it('puts back no session, under its ID or another', async () => {
      const kept = await somebody()
      await across(() => read('Session', kept.session), passes(kept), (session) => save('Session', kept.session, session!))
      expect(await everything(kept.id)).toEqual(ONLY_ITS_GRANT)

      // As signing in and out does: it takes the old one away, and saves it anew.
      const moved = await somebody()
      await across(() => read('Session', moved.session), passes(moved), async (session) => {
        await store('Session').destroy(moved.session)
        await save('Session', 'another-id', session!)
      })
      expect(await everything(moved.id)).toEqual(ONLY_ITS_GRANT)
      // And with the old one taken away before it passes on, so there was none to delete.
      const between = await somebody()
      await across(
        async () => {
          const session = await read('Session', between.session)
          await store('Session').destroy(between.session)
          return session
        },
        passes(between),
        (session) => save('Session', 'a-third-id', session!)
      )
      expect(await everything(between.id)).toEqual(ONLY_ITS_GRANT)
    })

    it('finishes no sign-in, and begins none', async () => {
      const person = await somebody()
      const { interaction, id, uid } = person
      const attempt = (act: (found: Fields) => Promise<unknown>) => async () => act({ session: { accountId: id, uid }, params: {} })
      const one = across(() => read('Interaction', interaction), passes(person), (found) => save('Interaction', interaction, { ...found, result: { login: { accountId: id } } }))
      await expect(one).rejects.toMatchObject({ name: 'SessionNotFound' })
      expect(await everything(id)).toEqual(ONLY_ITS_GRANT)

      const other = await somebody()
      // One that names who is signed in; and the end of one, with nobody in the session yet.
      const begun = across(() => read('Session', other.session), passes(other), attempt(() => save('Interaction', 'new', { session: { accountId: other.id, uid: other.uid }, params: {} })))
      await expect(begun).rejects.toMatchObject({ name: 'SessionNotFound' })
      const third = await somebody()
      await save('Interaction', 'signing-in', { params: {}, result: { login: { accountId: third.id } } })
      await across(() => read('Interaction', 'signing-in'), passes(third), () => save('Session', 'fresh', { uid: 'fresh-uid', accountId: third.id, loginTs: 1 }))
      expect(await everything(third.id)).toEqual(ONLY_ITS_GRANT)
    })

    it('is issued nothing, by the grant it had or the one there is now', async () => {
      for (const [model, last] of [['AuthorizationCode', 'login_required'], ['AccessToken', 'invalid_grant'], ['RefreshToken', 'invalid_grant']] as const) {
        const person = await somebody()
        const payload = model === 'AuthorizationCode' ? person.code : person.under
        const late = (grantId: () => Promise<string>) =>
          across(() => read('Session', person.session), passes(person), async () => save(model, `late-${model}`, { ...payload, grantId: await grantId() }))
        await expect(late(async () => person.grant), model).rejects.toMatchObject({ error: last })
        const again = await somebody()
        const now = across(() => read('Session', again.session), passes(again), async () =>
          save(model, `later-${model}`, { ...payload, accountId: again.id, grantId: (await findGrantId(tenant, again.id, 'events'))! })
        )
        await expect(now, model).rejects.toMatchObject({ error: last })
        for (const { id } of [person, again]) expect(await everything(id), model).toEqual(ONLY_ITS_GRANT)
        // Nor by something that remembers nothing: the grant it was under is no more.
        await expect(save(model, `lost-${model}`, payload), model).rejects.toMatchObject({ error: last })
      }
    })

    it('signs in by nothing it read before: a passkey it checked, or an account it made', async () => {
      const person = await somebody()
      const id = `p${person.n}`
      const passkey = async () => addPasskey(await db(), { tenant, id, accountId: person.id, publicKey: 'k', counter: 0, transports: [], deviceType: 'singleDevice', backedUp: false, name: 'A key' })
      await passkey()
      const signIn = (accountId: string) => save('Interaction', 'signing-in-by-it', { params: {}, result: { login: { accountId } } })
      const theirs = across(async () => findPasskey(await db(), tenant, id), passes(person), async (found) => {
        expect(await findAccount(await db(), tenant, found!.accountId)).toBeUndefined()
        // The new owner may have some by now, and they are not told of those.
        await passkey()
        expect([await findPasskey(await db(), tenant, id), ...(await listPasskeys(await db(), tenant, person.id))]).toEqual([undefined])
        return signIn(found!.accountId)
      })
      await expect(theirs).rejects.toMatchObject({ name: 'SessionNotFound' })
      expect(await everything(person.id)).toEqual(ONLY_ITS_GRANT)

      const email = 'made@example.com'
      const made = across(async () => createAccount(await db(), tenant, { email }), async () => proveEmail(await db(), tenant, email), (account) => signIn(account!.id))
      await expect(made).rejects.toMatchObject({ name: 'SessionNotFound' })
      expect(await read('Interaction', 'signing-in-by-it')).toBeUndefined()
    })

    it('goes by no account it never read', async () => {
      const person = await somebody()
      await expect(asOneRequest(() => save('AccessToken', 'unread', person.under))).rejects.toThrow('without remembering whose it was')
      await expect(asOneRequest(async () => isStillTheirs(await db(), tenant, person.id))).rejects.toThrow('without remembering whose it was')
    })

    it('uses nothing it was issued, and changes no grant', async () => {
      const person = await somebody()
      await expect(across(() => read('AuthorizationCode', `c${person.n}`), passes(person), () => store('AuthorizationCode').consume(`c${person.n}`))).rejects.toMatchObject(refused)
      for (const [model, id] of [['AuthorizationCode', 'c'], ['AccessToken', 'a'], ['RefreshToken', 'r']]) expect(await read(model, `${id}${person.n}`), model).toBeUndefined()

      const other = await somebody()
      const yes = across(() => read('Grant', other.grant), passes(other), (grant) => save('Grant', other.grant, grant!))
      await expect(yes).rejects.toMatchObject({ name: 'SessionNotFound' })
      const third = await somebody()
      const fresh = across(() => read('Session', third.session), passes(third), () => save('Grant', 'fresh', { accountId: third.id, clientId: 'events', openid: { scope: 'openid' } }))
      await expect(fresh).rejects.toMatchObject({ name: 'SessionNotFound' })
      for (const { id } of [other, third]) expect(await everything(id)).toEqual(ONLY_ITS_GRANT)
    })

    it('is told nothing more of the account', async () => {
      const person = await somebody()
      const told = await across(() => read('AccessToken', `a${person.n}`), passes(person), async () => [
        await findAccount(await db(), tenant, person.id),
        await isStillTheirs(await db(), tenant, person.id),
        await read('Grant', (await findGrantId(tenant, person.id, 'events'))!),
      ])
      expect(told).toEqual([undefined, false, undefined])
      // Whoever has it now is.
      expect(await asOneRequest(async () => (await findAccount(await db(), tenant, person.id))?.id)).toBe(person.id)
    })

    it('that has nothing to do with the account goes on', async () => {
      const [person, another] = [await somebody(), await somebody()]
      await across(() => read('Session', another.session), passes(person), async (session) => {
        await save('Session', another.session, session!)
        await save('AccessToken', 'anothers', another.under)
        await save('PushedAuthorizationRequest', 'p', { request: 'r' })
        await save('ReplayDetection', 'j', { iss: 'events' })
      })
      expect(await everything(another.id)).toMatchObject({ sessions: 1, codes: 1, tokens: 3, grants: [another.grant] })
    })

    it('is refused what is from before by the clocks as well, should any be left, and nothing by clocks that differ a little', async () => {
      const person = await somebody()
      const minutes = (n: number) => new Date(Date.now() + n * 60_000)
      const passedOn = async (at: Date) => (await db()).update(accounts).set({ passedOnAt: at }).where(eq(accounts.id, person.id))
      const here = async () => [Boolean(await read('Session', person.session)), Boolean(await read('AccessToken', `a${person.n}`)), Boolean(await read('RefreshToken', `r${person.n}`)), Boolean(await read('AuthorizationCode', `c${person.n}`))]
      await passedOn(minutes(0.5))
      expect(await here()).toEqual([true, true, true, true])
      await passedOn(minutes(5))
      expect(await here()).toEqual([false, false, false, false])
    })
  })

  describe('as it does not, a request', () => {
    it('keeps what it did: a session as it was, under another ID, and signed in again; and what is issued', async () => {
      const person = await somebody()
      await asOneRequest(async () => {
        const session = (await read('Session', person.session))!
        await save('Session', person.session, { ...session, loginTs: 1_800_000_000 })
        await store('Session').destroy(person.session)
        await save('Session', 'moved', session)
        await save('Grant', person.grant, (await read('Grant', person.grant))!)
        await save('Interaction', person.interaction, { ...(await read('Interaction', person.interaction)), result: { login: { accountId: person.id } } })
        await save('Interaction', 'next', { session: { accountId: person.id, uid: person.uid }, params: {} })
        await save('AccessToken', 'one-more', person.under)
      })
      expect(await everything(person.id)).toMatchObject({ sessions: 1, interactions: 2, codes: 1, tokens: 3, grants: [person.grant] })
      expect(await read('Session', 'moved')).toMatchObject({ uid: person.uid, accountId: person.id, authorizations: { events: { grantId: person.grant } } })
      // Somebody new to this browser, whose session is made and saved in one.
      await asOneRequest(async () => {
        const account = await findAccount(await db(), tenant, person.id)
        await save('Session', 'new', { uid: 'new-uid', accountId: account!.id })
      })
      expect(await everything(person.id)).toMatchObject({ sessions: 2 })
    })

    it('puts back no session they signed out of in another tab', async () => {
      const person = await somebody()
      await across(() => read('Session', person.session), () => store('Session').destroy(person.session), (session) => save('Session', person.session, session!))
      expect(await everything(person.id)).toMatchObject({ sessions: 0 })
    })

    it('goes on in the account they prove themselves', async () => {
      const person = await somebody()
      await across(() => read('Session', person.session), async () => verifyEmail(await db(), tenant, person.id, person.email), (session) => save('Session', person.session, session!))
      // Signing in to it with the code, while in it, is that too.
      const other = await somebody()
      await across(() => read('Session', other.session), async () => proveEmail(await db(), tenant, other.email, { holder: other.id }), (session) => save('Session', other.session, session!))
      for (const { id } of [person, other]) expect(await everything(id)).toMatchObject({ sessions: 1, interactions: 1, codes: 1, tokens: 2 })
    })

    it('that the account passes on in is its new owner’s from there on', async () => {
      const person = await somebody()
      await save('Interaction', 'his', { params: {} })
      await asOneRequest(async () => {
        const his = (await read('Interaction', 'his'))!
        const { account } = await proveEmail(await db(), tenant, person.email)
        await save('Interaction', 'his', { ...his, result: { login: { accountId: account.id } } })
        expect((await findAccount(await db(), tenant, person.id))?.emailVerified).toBe(true)
      })
      expect(await read('Interaction', 'his')).toMatchObject({ result: { login: { accountId: person.id } } })
    })
  })
})
