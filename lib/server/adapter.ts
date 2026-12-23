import { createHash } from 'node:crypto'
import { and, desc, eq, gt, inArray, isNull, lt, ne, or, sql, type SQL } from 'drizzle-orm'
import type { AnyPgColumn, PgTable } from 'drizzle-orm/pg-core'
import { errors, type Adapter, type AdapterPayload } from 'oidc-provider'
import { getConfig } from './config.ts'
import { db, type Executor } from './db.ts'
import {
  accessTokens,
  authorizationCodes,
  challenges,
  emailCodes,
  emailVerifications,
  grants,
  grantScopes,
  interactions,
  mockMessages,
  oldOidc,
  policyDecisions,
  pushedRequests,
  refreshTokens,
  replays,
  sessionClients,
  sessions,
} from './schema.ts'

/**
 * oidc-provider's storage: sessions, grants, codes, tokens and interactions,
 * each model in a table of its own, for one tenant: each tenant's provider
 * gets adapters of its own (`adapterFor`), and every query names the tenant,
 * so no provider can find another's rows.
 *
 * oidc-provider hands over each model as a payload of fields it alone
 * defines, and may add to. `MODELS` says which fields have a column here and
 * which are never set, as they belong to features that are off; storing any
 * other is refused rather than losing it, and a test holds the two lists to
 * the library's own, so an upgrade that adds one says so.
 *
 * A code, a request and a proof each work once. oidc-provider looks first
 * and marks after, which two requests at once can both get through, so the
 * mark itself is what decides here: only one of them can make it.
 */

type Payload = AdapterPayload & Record<string, unknown>

/** What every model has; `kind` and `jti` are its table and the ID it was asked for by. */
const COMMON = ['iat', 'exp', 'jti', 'kind'] as const
/** What a code and each kind of token share. */
const UNDER_GRANT = ['clientId', 'accountId', 'grantId', 'scope', 'sid', 'sessionUid', 'expiresWithSession'] as const

/** Each model's fields: the ones kept, and the ones nothing turned on here ever sets. */
export const MODELS = {
  Session: {
    kept: ['uid', 'accountId', 'loginTs', 'amr', 'transient', 'state', 'authorizations'],
    unset: ['acr'],
  },
  Grant: { kept: ['accountId', 'clientId', 'openid', 'rejected'], unset: ['resources', 'rar'] },
  AuthorizationCode: {
    kept: [
      ...UNDER_GRANT,
      'redirectUri',
      'codeChallenge',
      'codeChallengeMethod',
      'nonce',
      'authTime',
      'amr',
      'dpopJkt',
      'consumed',
    ],
    unset: ['acr', 'claims', 'resource', 'rar', 'attestationJkt'],
  },
  AccessToken: {
    kept: [...UNDER_GRANT, 'gty', 'jkt'],
    unset: ['aud', 'claims', 'extra', 'rar', 'x5t#S256'],
  },
  RefreshToken: {
    kept: [...UNDER_GRANT, 'gty', 'jkt', 'nonce', 'authTime', 'amr', 'iiat', 'rotations', 'consumed'],
    unset: ['acr', 'claims', 'resource', 'rar', 'attestationJkt', 'x5t#S256'],
  },
  PushedAuthorizationRequest: {
    kept: ['request', 'trusted', 'dpopJkt', 'consumed'],
    unset: ['attestationJkt'],
  },
  ReplayDetection: { kept: ['iss'], unset: [] },
  // Kept as it comes, whatever is in it.
  Interaction: undefined,
} as const satisfies Record<string, { kept: readonly string[]; unset: readonly string[] } | undefined>

type Model = keyof typeof MODELS

/** Refuse a field there is no column for. */
const assertKept = (model: Model, payload: Payload): void => {
  const known = new Set<string>([...COMMON, ...(MODELS[model]?.kept ?? [])])
  const lost = Object.keys(payload).filter((field) => payload[field] !== undefined && !known.has(field))
  if (lost.length > 0) throw new Error(`There is nowhere to keep ${lost.join(', ')} of oidc-provider's ${model}`)
}

/** How a value that signs someone in by being known is kept: SHA-256, base64url. */
const digest = (value: string): string => createHash('sha256').update(value).digest('base64url')

const now = sql`now()`
const date = (seconds: number): Date => new Date(seconds * 1000)
const maybeDate = (seconds: unknown): Date | null => (typeof seconds === 'number' ? date(seconds) : null)
const seconds = (value: Date): number => Math.floor(value.getTime() / 1000)
const maybeSeconds = (value: Date | null): number | undefined => (value ? seconds(value) : undefined)
const words = (value: unknown): string[] => (typeof value === 'string' ? value.split(' ').filter(Boolean) : [])

/** A payload as oidc-provider had it: what was never set is not there, rather than null. */
const payloadOf = (fields: Record<string, unknown>): Payload =>
  Object.fromEntries(Object.entries(fields).filter(([, value]) => value !== null && value !== undefined))

const lifetime = (payload: Payload, expiresIn: number) => {
  const issuedAt = payload.iat ?? seconds(new Date())
  return { issuedAt: date(issuedAt), expiresAt: date(payload.exp ?? issuedAt + Math.ceil(expiresIn)) }
}

/** Any table with these columns, for what is the same for them all. */
type Kept = PgTable & { tenant: AnyPgColumn; id: AnyPgColumn; expiresAt: AnyPgColumn }

/** Keeps one model for one tenant. What each has in common; the rest is its own. */
abstract class Store implements Adapter {
  protected readonly tenant: string

  constructor(tenant: string) {
    this.tenant = tenant
  }

  protected abstract readonly table: Kept
  protected abstract save(id: string, payload: Payload, expiresIn: number): Promise<void>
  protected abstract load(where: SQL): Promise<Payload | undefined>

  /** The ID its row has. */
  protected key(id: string): string {
    return id
  }

  protected row(id: string): SQL {
    return and(eq(this.table.tenant, this.tenant), eq(this.table.id, this.key(id)))!
  }

  async upsert(id: string, payload: AdapterPayload, expiresIn: number): Promise<void> {
    await this.save(id, payload as Payload, expiresIn)
    maybeSweep(await db())
  }

  // What has expired too, until it is swept away: oidc-provider reads `exp`
  // itself, and asks for some of it on purpose. A sign-in that took longer
  // than its request was good for still has to use the request up.
  async find(id: string): Promise<AdapterPayload | undefined> {
    const found = await this.load(this.row(id))
    return found && { ...found, jti: id }
  }

  async destroy(id: string): Promise<void> {
    await (await db()).delete(this.table).where(this.row(id))
  }

  // For the models that have them; oidc-provider asks them of no other.
  async findByUid(_uid: string): Promise<AdapterPayload | undefined> {
    return undefined
  }
  async findByUserCode(): Promise<undefined> {
    return undefined
  }
  async consume(_id: string): Promise<void> {
    throw new Error(`${this.constructor.name} keeps nothing that is used once`)
  }
  async revokeByGrantId(_grantId: string): Promise<void> {}
}

class Sessions extends Store {
  protected readonly table = sessions

  protected key(id: string): string {
    return digest(id)
  }

  protected async save(id: string, payload: Payload, expiresIn: number): Promise<void> {
    assertKept('Session', payload)
    const key = this.key(id)
    const { tenant } = this
    const state = payload.state as
      | { secret?: string; clientId?: string; state?: string; postLogoutRedirectUri?: string }
      | undefined
    const row = {
      accountId: payload.accountId ?? null,
      signedInAt: maybeDate(payload.loginTs),
      amr: (payload.amr as string[] | undefined) ?? null,
      transient: payload.transient === true,
      logoutSecret: state?.secret ?? null,
      logoutClientId: state?.clientId ?? null,
      logoutState: state?.state ?? null,
      logoutRedirectUri: state?.postLogoutRedirectUri ?? null,
      ...lifetime(payload, expiresIn),
    }
    const authorizations = Object.entries(
      (payload.authorizations ?? {}) as Record<string, { sid?: string; grantId?: string }>
    )
    await (await db()).transaction(async (tx) => {
      const [kept] = await tx
        .insert(sessions)
        .values({ tenant, id: key, uid: String(payload.uid), ...row })
        .onConflictDoNothing()
        .returning({ id: sessions.id })
      if (!kept) {
        const [updated] = await tx
          .update(sessions)
          .set(row)
          .where(and(eq(sessions.tenant, tenant), eq(sessions.id, key)))
          .returning({ id: sessions.id })
        // The session has another ID by now: someone signed in or out of it
        // while this request was under way, and theirs is the one that counts.
        if (!updated) return
        await tx
          .delete(sessionClients)
          .where(and(eq(sessionClients.tenant, tenant), eq(sessionClients.sessionId, key)))
      }
      // A grant may have been taken back since the session was read.
      const named = authorizations.flatMap(([, { grantId }]) => (grantId ? [grantId] : []))
      const standing = named.length
        ? await tx
            .select({ id: grants.id })
            .from(grants)
            .where(and(eq(grants.tenant, tenant), inArray(grants.id, named)))
            .for('key share')
        : []
      const stands = new Set(standing.map((grant) => grant.id))
      const rows = authorizations
        .filter(([, { grantId }]) => !grantId || stands.has(grantId))
        .map(([clientId, { sid, grantId }]) => ({ tenant, sessionId: key, clientId, sid, grantId }))
      if (rows.length) await tx.insert(sessionClients).values(rows)
    })
  }

  protected async load(where: SQL): Promise<Payload | undefined> {
    const rows = await (await db())
      .select({ session: sessions, client: sessionClients })
      .from(sessions)
      .leftJoin(
        sessionClients,
        and(eq(sessionClients.tenant, sessions.tenant), eq(sessionClients.sessionId, sessions.id))
      )
      .where(where)
    if (rows.length === 0) return undefined
    const { session } = rows[0]
    const authorizations = rows.flatMap(({ client }) =>
      client ? [[client.clientId, payloadOf({ sid: client.sid, grantId: client.grantId })]] : []
    )
    const state = payloadOf({
      secret: session.logoutSecret,
      clientId: session.logoutClientId,
      state: session.logoutState,
      postLogoutRedirectUri: session.logoutRedirectUri,
    })
    return payloadOf({
      kind: 'Session',
      uid: session.uid,
      accountId: session.accountId,
      loginTs: maybeSeconds(session.signedInAt),
      amr: session.amr,
      transient: session.transient || undefined,
      state: Object.keys(state).length ? state : undefined,
      authorizations: authorizations.length ? Object.fromEntries(authorizations) : undefined,
      iat: seconds(session.issuedAt),
      exp: seconds(session.expiresAt),
    })
  }

  // Its ID is not among what comes back: a digest is all there is of it.
  async findByUid(uid: string): Promise<AdapterPayload | undefined> {
    return this.load(and(eq(sessions.tenant, this.tenant), eq(sessions.uid, uid))!)
  }
}

class Grants extends Store {
  protected readonly table = grants

  protected async save(id: string, payload: Payload, expiresIn: number): Promise<void> {
    assertKept('Grant', payload)
    const { tenant } = this
    const openid = payload.openid as { scope?: string; claims?: string[] } | undefined
    const rejected = (payload.rejected as { openid?: { scope?: string; claims?: string[] } } | undefined)?.openid
    if (openid?.claims?.length || rejected?.claims?.length) {
      throw new Error('There is nowhere to keep claims granted one by one; scopes are what is asked for here')
    }
    // Refusing a scope takes it out of what was granted before, except
    // `openid`, which cannot be refused: as oidc-provider reads them.
    const answers = new Map(words(openid?.scope).map((scope) => [scope, true]))
    for (const scope of words(rejected?.scope)) if (scope !== 'openid' || !answers.has(scope)) answers.set(scope, false)
    const { issuedAt, expiresAt } = lifetime(payload, expiresIn)

    await (await db()).transaction(async (tx) => {
      await tx
        .insert(grants)
        .values({
          tenant,
          id,
          accountId: String(payload.accountId),
          clientId: String(payload.clientId),
          issuedAt,
          expiresAt,
        })
        // Whose it is, and which service's, never changes.
        .onConflictDoUpdate({ target: [grants.tenant, grants.id], set: { expiresAt } })
      await tx.delete(grantScopes).where(and(eq(grantScopes.tenant, tenant), eq(grantScopes.grantId, id)))
      const rows = [...answers].map(([scope, granted]) => ({ tenant, grantId: id, scope, granted }))
      if (rows.length) await tx.insert(grantScopes).values(rows)
    })
  }

  protected async load(where: SQL): Promise<Payload | undefined> {
    const [grant] = await readGrants(await db(), where)
    if (!grant) return undefined
    return payloadOf({
      kind: 'Grant',
      accountId: grant.accountId,
      clientId: grant.clientId,
      openid: grant.scope ? { scope: grant.scope } : undefined,
      rejected: grant.rejectedScope ? { openid: { scope: grant.rejectedScope } } : undefined,
      iat: grant.issuedAt,
      exp: grant.expiresAt,
    })
  }
}

/** Keeps something issued under a grant: whose it is, and which service's, is read from that. */
abstract class UnderGrant extends Store {
  protected abstract readonly table: Kept & { grantId: AnyPgColumn }

  protected key(id: string): string {
    return digest(id)
  }

  protected shared(id: string, payload: Payload, expiresIn: number) {
    return {
      tenant: this.tenant,
      id: this.key(id),
      grantId: String(payload.grantId),
      scopes: words(payload.scope),
      sessionUid: (payload.sessionUid as string | undefined) ?? null,
      expiresWithSession: payload.expiresWithSession === true,
      sid: (payload.sid as string | undefined) ?? null,
      ...lifetime(payload, expiresIn),
    }
  }

  protected sharedPayload(
    row: typeof accessTokens.$inferSelect | typeof authorizationCodes.$inferSelect | typeof refreshTokens.$inferSelect,
    grant: { accountId: string; clientId: string }
  ) {
    return {
      accountId: grant.accountId,
      clientId: grant.clientId,
      grantId: row.grantId,
      scope: row.scopes.join(' ') || undefined,
      sessionUid: row.sessionUid,
      expiresWithSession: row.expiresWithSession || undefined,
      sid: row.sid,
      iat: seconds(row.issuedAt),
      exp: seconds(row.expiresAt),
    }
  }

  async revokeByGrantId(grantId: string): Promise<void> {
    await (await db())
      .delete(this.table)
      .where(and(eq(this.table.tenant, this.tenant), eq(this.table.grantId, grantId)))
  }
}

const GRANTEE = { accountId: grants.accountId, clientId: grants.clientId }

class AuthorizationCodes extends UnderGrant {
  protected readonly table = authorizationCodes

  protected async save(id: string, payload: Payload, expiresIn: number): Promise<void> {
    assertKept('AuthorizationCode', payload)
    if (payload.codeChallengeMethod !== 'S256') throw new Error('A code needs a PKCE challenge, by S256')
    await (await db()).insert(authorizationCodes).values({
      ...this.shared(id, payload, expiresIn),
      redirectUri: String(payload.redirectUri),
      codeChallenge: String(payload.codeChallenge),
      nonce: (payload.nonce as string | undefined) ?? null,
      signedInAt: maybeDate(payload.authTime),
      amr: (payload.amr as string[] | undefined) ?? null,
      dpopJkt: (payload.dpopJkt as string | undefined) ?? null,
    })
  }

  protected async load(where: SQL): Promise<Payload | undefined> {
    const [found] = await (await db())
      .select({ row: authorizationCodes, grant: GRANTEE })
      .from(authorizationCodes)
      .innerJoin(grants, and(eq(grants.tenant, authorizationCodes.tenant), eq(grants.id, authorizationCodes.grantId)))
      .where(where)
    if (!found) return undefined
    const { row, grant } = found
    return payloadOf({
      kind: 'AuthorizationCode',
      ...this.sharedPayload(row, grant),
      redirectUri: row.redirectUri,
      codeChallenge: row.codeChallenge,
      codeChallengeMethod: 'S256',
      nonce: row.nonce,
      authTime: maybeSeconds(row.signedInAt),
      amr: row.amr,
      dpopJkt: row.dpopJkt,
      consumed: maybeSeconds(row.consumedAt),
    })
  }

  async consume(id: string): Promise<void> {
    const used = await (await db())
      .update(authorizationCodes)
      .set({ consumedAt: now })
      .where(and(this.row(id), isNull(authorizationCodes.consumedAt)))
      .returning({ id: authorizationCodes.id })
    if (!used.length) throw new errors.InvalidGrant('authorization code already used')
  }
}

class AccessTokens extends UnderGrant {
  protected readonly table = accessTokens

  protected async save(id: string, payload: Payload, expiresIn: number): Promise<void> {
    assertKept('AccessToken', payload)
    await (await db()).insert(accessTokens).values({
      ...this.shared(id, payload, expiresIn),
      jkt: (payload.jkt as string | undefined) ?? null,
      grantTypes: String(payload.gty),
    })
  }

  protected async load(where: SQL): Promise<Payload | undefined> {
    const [found] = await (await db())
      .select({ row: accessTokens, grant: GRANTEE })
      .from(accessTokens)
      .innerJoin(grants, and(eq(grants.tenant, accessTokens.tenant), eq(grants.id, accessTokens.grantId)))
      .where(where)
    if (!found) return undefined
    const { row, grant } = found
    return payloadOf({ kind: 'AccessToken', ...this.sharedPayload(row, grant), gty: row.grantTypes, jkt: row.jkt })
  }
}

class RefreshTokens extends UnderGrant {
  protected readonly table = refreshTokens

  protected async save(id: string, payload: Payload, expiresIn: number): Promise<void> {
    assertKept('RefreshToken', payload)
    const shared = this.shared(id, payload, expiresIn)
    await (await db()).insert(refreshTokens).values({
      ...shared,
      jkt: (payload.jkt as string | undefined) ?? null,
      grantTypes: String(payload.gty),
      nonce: (payload.nonce as string | undefined) ?? null,
      signedInAt: maybeDate(payload.authTime),
      amr: (payload.amr as string[] | undefined) ?? null,
      firstIssuedAt: maybeDate(payload.iiat) ?? shared.issuedAt,
      rotations: (payload.rotations as number | undefined) ?? 0,
    })
  }

  protected async load(where: SQL): Promise<Payload | undefined> {
    const [found] = await (await db())
      .select({ row: refreshTokens, grant: GRANTEE })
      .from(refreshTokens)
      .innerJoin(grants, and(eq(grants.tenant, refreshTokens.tenant), eq(grants.id, refreshTokens.grantId)))
      .where(where)
    if (!found) return undefined
    const { row, grant } = found
    return payloadOf({
      kind: 'RefreshToken',
      ...this.sharedPayload(row, grant),
      gty: row.grantTypes,
      jkt: row.jkt,
      nonce: row.nonce,
      authTime: maybeSeconds(row.signedInAt),
      amr: row.amr,
      iiat: seconds(row.firstIssuedAt),
      rotations: row.rotations || undefined,
      consumed: maybeSeconds(row.consumedAt),
    })
  }

  async consume(id: string): Promise<void> {
    const used = await (await db())
      .update(refreshTokens)
      .set({ consumedAt: now })
      .where(and(this.row(id), isNull(refreshTokens.consumedAt)))
      .returning({ id: refreshTokens.id })
    if (!used.length) throw new errors.InvalidGrant('refresh token already used')
  }
}

class PushedRequests extends Store {
  protected readonly table = pushedRequests

  protected key(id: string): string {
    return digest(id)
  }

  protected async save(id: string, payload: Payload, expiresIn: number): Promise<void> {
    assertKept('PushedAuthorizationRequest', payload)
    await (await db()).insert(pushedRequests).values({
      tenant: this.tenant,
      id: this.key(id),
      request: String(payload.request),
      trusted: payload.trusted === true,
      dpopJkt: (payload.dpopJkt as string | undefined) ?? null,
      ...lifetime(payload, expiresIn),
    })
  }

  protected async load(where: SQL): Promise<Payload | undefined> {
    const [row] = await (await db()).select().from(pushedRequests).where(where)
    if (!row) return undefined
    return payloadOf({
      kind: 'PushedAuthorizationRequest',
      request: row.request,
      trusted: row.trusted,
      dpopJkt: row.dpopJkt,
      consumed: maybeSeconds(row.consumedAt),
      iat: seconds(row.issuedAt),
      exp: seconds(row.expiresAt),
    })
  }

  async consume(id: string): Promise<void> {
    const used = await (await db())
      .update(pushedRequests)
      .set({ consumedAt: now })
      .where(and(this.row(id), isNull(pushedRequests.consumedAt)))
      .returning({ id: pushedRequests.id })
    if (!used.length) throw new errors.InvalidRequestUri('request_uri was already used')
  }
}

class Replays extends Store {
  protected readonly table = replays

  protected async save(id: string, payload: Payload, expiresIn: number): Promise<void> {
    assertKept('ReplayDetection', payload)
    const seen = await (await db())
      .insert(replays)
      .values({ tenant: this.tenant, id, issuer: String(payload.iss), ...lifetime(payload, expiresIn) })
      .onConflictDoNothing()
      .returning({ id: replays.id })
    if (!seen.length) throw new errors.InvalidRequest('that assertion or proof was already used')
  }

  protected async load(where: SQL): Promise<Payload | undefined> {
    const [row] = await (await db()).select().from(replays).where(where)
    return row && payloadOf({ kind: 'ReplayDetection', iss: row.issuer, iat: seconds(row.issuedAt), exp: seconds(row.expiresAt) })
  }
}

class Interactions extends Store {
  protected readonly table = interactions

  protected async save(id: string, payload: Payload, expiresIn: number): Promise<void> {
    const { jti: _jti, iat: _iat, exp: _exp, kind: _kind, ...state } = payload
    // The session is known by its `uid`; its cookie is nothing to keep beside it.
    if (state.session) {
      const { cookie: _cookie, ...session } = state.session as Record<string, unknown>
      state.session = session as never
    }
    const row = { state, ...lifetime(payload, expiresIn) }
    await (await db())
      .insert(interactions)
      .values({ tenant: this.tenant, id, ...row })
      .onConflictDoUpdate({ target: [interactions.tenant, interactions.id], set: row })
  }

  protected async load(where: SQL): Promise<Payload | undefined> {
    const [row] = await (await db()).select().from(interactions).where(where)
    return row && { ...row.state, kind: 'Interaction', iat: seconds(row.issuedAt), exp: seconds(row.expiresAt) }
  }
}

const STORES: Record<Model, new (tenant: string) => Store> = {
  Session: Sessions,
  Grant: Grants,
  AuthorizationCode: AuthorizationCodes,
  AccessToken: AccessTokens,
  RefreshToken: RefreshTokens,
  PushedAuthorizationRequest: PushedRequests,
  ReplayDetection: Replays,
  Interaction: Interactions,
}

/**
 * A model of a feature that is off. oidc-provider still looks for a client it
 * was not given, and for anything else a token might be; there is nothing.
 */
const nothing = (model: string): Adapter => ({
  async upsert() {
    throw new Error(`There is nowhere to keep oidc-provider's ${model}`)
  },
  async find() {
    return undefined
  },
  async findByUid() {
    return undefined
  },
  async findByUserCode() {
    return undefined
  },
  async consume() {},
  async destroy() {},
  async revokeByGrantId() {},
})

/** oidc-provider's `adapter` for one tenant's provider: a factory, given each model's name. */
export const adapterFor =
  (tenant: string) =>
  (model: string): Adapter =>
    model in STORES ? new STORES[model as Model](tenant) : nothing(model)

export interface StoredGrant {
  id: string
  accountId: string
  clientId: string
  scope: string
  rejectedScope: string
  /** In seconds, as is when it expires. */
  issuedAt: number
  expiresAt: number
}

/** Grants with the answers in each, the latest first. */
const readGrants = async (database: Executor, where: SQL): Promise<StoredGrant[]> => {
  const rows = await database
    .select({ grant: grants, answer: grantScopes })
    .from(grants)
    .leftJoin(grantScopes, and(eq(grantScopes.tenant, grants.tenant), eq(grantScopes.grantId, grants.id)))
    .where(where)
    .orderBy(desc(grants.issuedAt), grants.id, grantScopes.scope)
  const found = new Map<string, { grant: typeof grants.$inferSelect; granted: string[]; refused: string[] }>()
  for (const { grant, answer } of rows) {
    const entry = found.get(grant.id) ?? { grant, granted: [], refused: [] }
    found.set(grant.id, entry)
    if (answer) (answer.granted ? entry.granted : entry.refused).push(answer.scope)
  }
  return [...found.values()].map(({ grant, granted, refused }) => ({
    id: grant.id,
    accountId: grant.accountId,
    clientId: grant.clientId,
    scope: granted.join(' '),
    rejectedScope: refused.join(' '),
    issuedAt: seconds(grant.issuedAt),
    expiresAt: seconds(grant.expiresAt),
  }))
}

/** The grants a person has given, for the account page. */
export const listGrants = async (tenant: string, accountId: string): Promise<StoredGrant[]> =>
  readGrants(await db(), and(eq(grants.tenant, tenant), eq(grants.accountId, accountId), gt(grants.expiresAt, now))!)

/**
 * The grant a person already gave a service, from any session. oidc-provider
 * only looks in the current session, which would ask again on every new
 * device and leave a grant behind for each.
 */
export const findGrantId = async (
  tenant: string,
  accountId: string,
  clientId: string
): Promise<string | undefined> => {
  const [row] = await (await db())
    .select({ id: grants.id })
    .from(grants)
    .where(
      and(
        eq(grants.tenant, tenant),
        eq(grants.accountId, accountId),
        eq(grants.clientId, clientId),
        gt(grants.expiresAt, now)
      )
    )
    .orderBy(desc(grants.issuedAt))
    .limit(1)
  return row?.id
}

/** Remove a grant, and with it every code and token issued under it. */
export const revokeGrant = async (tenant: string, grantId: string): Promise<void> => {
  const database = await db()
  await database.delete(grants).where(and(eq(grants.tenant, tenant), eq(grants.id, grantId)))
  // As the release before this kept it, or rolling back would give it again.
  // Goes with the table.
  await database
    .delete(oldOidc)
    .where(
      and(
        eq(oldOidc.tenant, tenant),
        or(eq(oldOidc.grantId, grantId), and(eq(oldOidc.type, 'Grant'), eq(oldOidc.id, grantId)))
      )
    )
}

/**
 * Put everyone out of an account: every session, code and token, and every
 * sign-in to it still in progress, which could otherwise be finished, or add
 * a passkey, for an hour. What it let each service have (its grants) stays:
 * that is the account's, not whoever is signed in to it. Runs in the
 * caller's transaction, with whatever else it changes about the account.
 */
export const signOutEverywhere = async (database: Executor, tenant: string, accountId: string): Promise<void> => {
  await database.delete(sessions).where(and(eq(sessions.tenant, tenant), eq(sessions.accountId, accountId)))
  await database.delete(interactions).where(
    and(
      eq(interactions.tenant, tenant),
      or(eq(interactions.sessionAccountId, accountId), eq(interactions.loginAccountId, accountId))
    )
  )
  const given = database
    .select({ id: grants.id })
    .from(grants)
    .where(and(eq(grants.tenant, tenant), eq(grants.accountId, accountId)))
  for (const table of [authorizationCodes, accessTokens, refreshTokens]) {
    await database.delete(table).where(and(eq(table.tenant, tenant), inArray(table.grantId, given)))
  }
  // And out of what the release before this kept, or rolling back would let
  // them in again. Goes with the table.
  const names = (path: string) => sql`${oldOidc.payload} #>> ${path}::text[] = ${accountId}`
  await database
    .delete(oldOidc)
    .where(
      and(
        eq(oldOidc.tenant, tenant),
        ne(oldOidc.type, 'Grant'),
        or(names('{accountId}'), names('{result,login,accountId}'), names('{session,accountId}'))
      )
    )
}

/** Remove rows nothing will ask for again, whichever tenant they belong to. */
export const sweepExpired = async (database: Executor): Promise<void> => {
  const hourAgo = sql`now() - interval '1 hour'`
  // A grant last, as what was issued under it goes with it.
  for (const table of [
    interactions,
    replays,
    authorizationCodes,
    accessTokens,
    refreshTokens,
    sessions,
    grants,
    oldOidc,
  ]) {
    await database.delete(table).where(lt(table.expiresAt, hourAgo))
  }
  // Good for a minute, but used up only as the sign-in it began is done, and
  // someone may take hours over that.
  await database.delete(pushedRequests).where(lt(pushedRequests.expiresAt, sql`now() - interval '1 day'`))
  await database.delete(emailCodes).where(lt(emailCodes.expiresAt, sql`now() - interval '1 day'`))
  await database.delete(emailVerifications).where(lt(emailVerifications.expiresAt, sql`now() - interval '1 day'`))
  await database.delete(challenges).where(lt(challenges.expiresAt, now))
  await database
    .delete(mockMessages)
    .where(lt(mockMessages.createdAt, sql`now() - interval '7 days'`))
  const { retentionDays } = getConfig().policyLog
  await database
    .delete(policyDecisions)
    .where(lt(policyDecisions.decidedAt, sql`now() - ${retentionDays} * interval '1 day'`))
}

let sweptAt = 0

/** Sweep on roughly one write in a hundred, and at least once a day however few there are, without making the caller wait. */
const maybeSweep = (database: Executor): void => {
  if (Math.random() >= 0.01 && Date.now() - sweptAt < 24 * 60 * 60 * 1000) return
  sweptAt = Date.now()
  sweepExpired(database).catch((error: unknown) =>
    console.error('[id] sweeping expired rows failed', error)
  )
}
