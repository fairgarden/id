import { randomUUID } from 'node:crypto'
import { getTableName } from 'drizzle-orm'
import Provider from 'oidc-provider'
import { beforeAll, describe, expect, it } from 'vitest'
import { proveEmail } from '@fairgarden/id/lib/server/accounts'
import { adapterFor, MODELS, revokeGrant, sweepExpired } from '@fairgarden/id/lib/server/adapter'
import { db } from '@fairgarden/id/lib/server/db'
import * as schema from '@fairgarden/id/lib/server/schema'
import { useDatabase } from './helpers/database'
import { SITE } from './helpers/site'

/** What each of oidc-provider's models says it keeps, which only the library itself knows. */
const payloadOf = (model: string): string[] => {
  const provider = new Provider('https://id.test') as unknown as Record<string, { IN_PAYLOAD: string[] }>
  return provider[model].IN_PAYLOAD
}

describe("what oidc-provider keeps", () => {
  const database = useDatabase()
  const now = Math.floor(Date.now() / 1000)
  const times = { iat: now, exp: now + 600 }
  let accountId: string

  const store = (model: string) => adapterFor(SITE.tenant)(model)
  const grant = async (id = randomUUID()) => {
    await store('Grant').upsert(id, { accountId, clientId: 'events', openid: { scope: 'openid email' }, ...times }, 600)
    return id
  }
  const underGrant = async () => ({
    accountId,
    clientId: 'events',
    grantId: await grant(),
    scope: 'openid email',
    sid: 'sid',
    sessionUid: 'uid',
    ...times,
  })
  const code = async () => ({
    ...(await underGrant()),
    redirectUri: 'https://events.test/auth/callback',
    codeChallenge: 'challenge',
    codeChallengeMethod: 'S256',
  })

  beforeAll(async () => {
    accountId = (await proveEmail(await db(), SITE.tenant, 'storage@example.com')).account.id
  })

  it.each(Object.entries(MODELS).flatMap(([model, fields]) => (fields ? [[model, fields] as const] : [])))(
    'has a place for every field of a %s, or is known never to be set',
    (model, { kept, unset }) => {
      // Fails when an upgrade adds a field: give it a column in schema.ts and
      // adapter.ts, or say under `unset` that nothing here turns it on.
      const known = new Set<string>(['iat', 'exp', 'jti', 'kind', ...kept, ...unset])
      expect(new Set(payloadOf(model))).toEqual(known)
    }
  )

  it.each<[string, () => Promise<Record<string, unknown>>]>([
    [
      'Session',
      async () => ({
        uid: randomUUID(),
        accountId,
        loginTs: now - 60,
        amr: ['pop', 'mfa'],
        state: { secret: 's', clientId: 'events', state: 'x', postLogoutRedirectUri: 'https://events.test' },
        // As each is read, whatever it was saved with: what ends with a session is for the storage to see to.
        authorizations: { events: { sid: 'sid', grantId: await grant(), persistsLogout: true }, other: { sid: 'another', persistsLogout: true } },
        ...times,
      }),
    ],
    ['Session', async () => ({ uid: randomUUID(), transient: true, ...times })],
    [
      'Grant',
      async () => ({
        accountId,
        clientId: 'events',
        openid: { scope: 'email openid' },
        rejected: { openid: { scope: 'address phone' } },
        ...times,
      }),
    ],
    ['AuthorizationCode', async () => ({ ...(await code()), nonce: 'n', authTime: now - 5, amr: ['otp'], dpopJkt: 'jkt' })],
    ['AccessToken', async () => ({ ...(await underGrant()), gty: 'authorization_code', jkt: 'jkt', expiresWithSession: true })],
    [
      'RefreshToken',
      async () => ({
        ...(await underGrant()),
        gty: 'authorization_code refresh_token',
        jkt: 'jkt',
        nonce: 'n',
        authTime: now - 5,
        amr: ['otp'],
        iiat: now - 100,
        rotations: 2,
      }),
    ],
    ['PushedAuthorizationRequest', async () => ({ request: 'a.jwt.', trusted: true, dpopJkt: 'jkt', ...times })],
    ['ReplayDetection', async () => ({ iss: 'events', ...times })],
    [
      'Interaction',
      async () => ({
        params: { client_id: 'events', scope: 'openid' },
        prompt: { name: 'login', reasons: ['no_session'], details: {} },
        result: { login: { accountId } },
        returnTo: 'https://id.test/oidc/auth/x',
        ...times,
      }),
    ],
  ])('gives a %s back as it was', async (model, make) => {
    const id = randomUUID()
    const payload = await make()
    await store(model).upsert(id, payload, 600)
    expect(await store(model).find(id)).toEqual({ ...payload, jti: id, kind: model })
    await store(model).destroy(id)
    expect(await store(model).find(id)).toBeUndefined()
  })

  it('refuses what it has no place for, rather than losing it', async () => {
    await expect(store('AccessToken').upsert('x', { ...(await underGrant()), gty: 'x', aud: 'https://api.test' }, 600)).rejects.toThrow(
      /nowhere to keep aud/
    )
    await expect(store('DeviceCode').upsert('x', {}, 600)).rejects.toThrow(/nowhere to keep/)
    // It looks for clients it was not given, and for tokens of every kind.
    expect(await store('Client').find('nobody')).toBeUndefined()
  })

  it('never has what signs someone in, only a digest of it', async () => {
    const secrets = Object.fromEntries(
      ['Session', 'AuthorizationCode', 'AccessToken', 'RefreshToken', 'PushedAuthorizationRequest'].map((model) => [
        model,
        `in-the-clear-${model}`,
      ])
    )
    await store('Session').upsert(secrets.Session, { uid: 'digested', accountId, ...times }, 600)
    await store('AuthorizationCode').upsert(secrets.AuthorizationCode, await code(), 600)
    await store('AccessToken').upsert(secrets.AccessToken, { ...(await underGrant()), gty: 'x' }, 600)
    await store('RefreshToken').upsert(secrets.RefreshToken, { ...(await underGrant()), gty: 'x' }, 600)
    await store('PushedAuthorizationRequest').upsert(secrets.PushedAuthorizationRequest, { request: 'r', trusted: true, ...times }, 600)
    await store('Interaction').upsert('i', { session: { accountId, uid: 'digested', cookie: secrets.Session }, ...times }, 600)
    for (const table of [
      schema.sessions,
      schema.authorizationCodes,
      schema.accessTokens,
      schema.refreshTokens,
      schema.pushedRequests,
      schema.interactions,
    ]) {
      const { rows } = await database.pool.query(`select * from ${getTableName(table)}`)
      expect(rows.length).toBeGreaterThan(0)
      expect(JSON.stringify(rows)).not.toContain('in-the-clear')
    }
    for (const [model, id] of Object.entries(secrets)) expect(await store(model).find(id), model).toBeDefined()
    expect(await store('Session').findByUid('digested')).toMatchObject({ accountId })
  })

  it.each<[string, () => Promise<Record<string, unknown>>, RegExp]>([
    ['AuthorizationCode', code, /invalid_grant/],
    ['RefreshToken', async () => ({ ...(await underGrant()), gty: 'x' }), /invalid_grant/],
    ['PushedAuthorizationRequest', async () => ({ request: 'r', trusted: true, ...times }), /invalid_request_uri/],
  ])('lets only one of two requests at once use up a %s', async (model, make, refused) => {
    const id = randomUUID()
    await store(model).upsert(id, await make(), 600)
    // Both looked, and found it unused.
    const found = await Promise.all([store(model).find(id), store(model).find(id)])
    expect(found.map((payload) => payload!.consumed)).toEqual([undefined, undefined])
    const used = await Promise.allSettled([store(model).consume(id), store(model).consume(id)])
    expect(used.map(({ status }) => status).sort()).toEqual(['fulfilled', 'rejected'])
    expect(used.find((result) => result.status === 'rejected')!.reason.message).toMatch(refused)
    expect((await store(model).find(id))!.consumed).toEqual(expect.any(Number))
  })

  it('remembers a proof once, however many send it at once', async () => {
    const seen = () => store('ReplayDetection').upsert('proof', { iss: 'events', ...times }, 600)
    const results = await Promise.allSettled([seen(), seen(), seen()])
    expect(results.filter(({ status }) => status === 'fulfilled')).toHaveLength(1)
  })

  it('takes what was issued under a grant with it, and keeps it out of sessions read before', async () => {
    const given = await underGrant()
    await store('AccessToken').upsert('revoked', { ...given, gty: 'x' }, 600)
    const session = { uid: randomUUID(), accountId, authorizations: { events: { sid: 's', grantId: given.grantId } }, ...times }
    await store('Session').upsert('browser', session, 600)
    await revokeGrant(SITE.tenant, given.grantId)
    expect(await store('AccessToken').find('revoked')).toBeUndefined()
    expect(await store('Session').find('browser')).not.toHaveProperty('authorizations')
    // A request that read the session before that saves it after.
    await store('Session').upsert('browser', session, 600)
    expect(await store('Session').find('browser')).not.toHaveProperty('authorizations')
    // And no token can be issued under it any more.
    await expect(store('AccessToken').upsert('late', { ...given, gty: 'x' }, 600)).rejects.toThrow()
  })

  it('keeps a session whose ID changed from being written over by a request from before', async () => {
    const uid = randomUUID()
    await store('Session').upsert('before', { uid, ...times }, 600)
    await store('Session').destroy('before')
    await store('Session').upsert('after', { uid, accountId, ...times }, 600)
    await store('Session').upsert('before', { uid, ...times }, 600)
    expect(await store('Session').find('before')).toBeUndefined()
    expect(await store('Session').find('after')).toMatchObject({ accountId })
  })

  it('sweeps away what expired a while ago, and nothing else', async () => {
    const long = { iat: now - 9000, exp: now - 7200 }
    await store('ReplayDetection').upsert('old', { iss: 'x', ...long }, 600)
    await store('ReplayDetection').upsert('new', { iss: 'x', ...times }, 600)
    await sweepExpired(await db())
    const ids = (await (await db()).select().from(schema.replays)).map(({ id }) => id)
    expect(ids).toContain('new')
    expect(ids).not.toContain('old')
  })
})
