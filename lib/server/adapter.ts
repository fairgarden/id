import { createHash, randomBytes } from 'node:crypto'
import { and, desc, eq, gt, inArray, isNull, lt, or, sql, type SQL } from 'drizzle-orm'
import { alias, type AnyPgColumn, type PgTable } from 'drizzle-orm/pg-core'
import { errors, type Adapter, type AdapterPayload } from 'oidc-provider'
import { getConfig } from './config.ts'
import { db, type Executor, type Transaction } from './db.ts'
import { ApiError } from './errors.ts'
import { logError } from './log.ts'
import { isFromBefore, isThere, sameHolder, stillHeld, tookAway, wasRead } from './passing.ts'
import {
  accessTokens,
  accounts,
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
 *
 * So it does with a session: it reads it as a request begins, and saves it as
 * that ends. What is of an account is saved here only while the account is
 * still whose it was, and what was read and is gone is not put back: see
 * `passing.ts`.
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

/** What oidc-provider is told where whoever a request is for was put out of the account meanwhile. */
const signedOut = () => new errors.SessionNotFound('signed out while signing in')

/** Any table with these columns, for what is the same for them all. */
type Kept = PgTable & { tenant: AnyPgColumn; id: AnyPgColumn; expiresAt: AnyPgColumn }

/** Keeps one model for one tenant. What each has in common; the rest is its own. */
abstract class Store implements Adapter {
  protected readonly tenant: string
  /** A transaction to keep things in, where one is under way. */
  protected readonly within: Transaction | undefined

  constructor(tenant: string, within?: Transaction) {
    this.tenant = tenant
    this.within = within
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
    const uid = String(payload.uid)
    await (await db()).transaction(async (tx) => {
      // Theirs no more: the request goes on, signed in to nothing.
      if (payload.accountId && !(await stillHeld(tx, tenant, payload.accountId))) return
      // A grant may have been taken back since the session was read. Before the
      // session, as whatever takes one back goes on to what hangs from it.
      const named = authorizations.flatMap(([, { grantId }]) => (grantId ? [grantId] : []))
      const standing = named.length
        ? await tx
            .select({ id: grants.id })
            .from(grants)
            .where(and(eq(grants.tenant, tenant), inArray(grants.id, named)))
            .for('key share')
        : []
      const [kept] = isThere(tenant, 'Session', uid)
        ? []
        : await tx
            .insert(sessions)
            .values({ tenant, id: key, uid, ...row })
            .onConflictDoNothing()
            .returning({ id: sessions.id })
      if (!kept) {
        const [updated] = await tx
          .update(sessions)
          .set(row)
          .where(and(eq(sessions.tenant, tenant), eq(sessions.id, key)))
          .returning({ id: sessions.id })
        // The session has another ID by now, or is over: someone signed in or
        // out of it while this request was under way, and theirs is the one
        // that counts.
        if (!updated) return
        await tx
          .delete(sessionClients)
          .where(and(eq(sessionClients.tenant, tenant), eq(sessionClients.sessionId, key)))
      }
      const stands = new Set(standing.map((grant) => grant.id))
      const rows = authorizations
        .filter(([, { grantId }]) => !grantId || stands.has(grantId))
        .map(([clientId, { sid, grantId }]) => ({ tenant, sessionId: key, clientId, sid, grantId }))
      if (rows.length) await tx.insert(sessionClients).values(rows)
    })
  }

  protected async load(where: SQL): Promise<Payload | undefined> {
    const rows = await (await db())
      .select({ session: sessions, client: sessionClients, passedOnAt: accounts.passedOnAt })
      .from(sessions)
      .leftJoin(accounts, and(eq(accounts.tenant, sessions.tenant), eq(accounts.id, sessions.accountId)))
      .leftJoin(
        sessionClients,
        and(eq(sessionClients.tenant, sessions.tenant), eq(sessionClients.sessionId, sessions.id))
      )
      .where(where)
    if (rows.length === 0) return undefined
    const { session, passedOnAt } = rows[0]
    if (session.accountId && (!sameHolder(this.tenant, session.accountId, passedOnAt) || isFromBefore(session.signedInAt, passedOnAt))) return undefined
    wasRead(this.tenant, 'Session', session.uid)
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

  // To sign out, or to go on under another ID: then it is saved anew.
  async destroy(id: string): Promise<void> {
    const gone = await (await db()).delete(sessions).where(this.row(id)).returning({ uid: sessions.uid })
    for (const { uid } of gone) tookAway(this.tenant, 'Session', uid)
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

    const accountId = String(payload.accountId)
    await (this.within ?? (await db())).transaction(async (tx) => {
      if (!(await stillHeld(tx, tenant, accountId))) throw signedOut()
      if (isThere(tenant, 'Grant', id)) {
        // Whose it is, and which service's, never changes.
        const [kept] = await tx.update(grants).set({ expiresAt }).where(this.row(id)).returning({ id: grants.id })
        if (!kept) throw signedOut()
      } else {
        await tx
          .insert(grants)
          .values({ tenant, id, accountId, clientId: String(payload.clientId), issuedAt, expiresAt })
          .onConflictDoUpdate({ target: [grants.tenant, grants.id], set: { expiresAt } })
      }
      await tx.delete(grantScopes).where(and(eq(grantScopes.tenant, tenant), eq(grantScopes.grantId, id)))
      const rows = [...answers].map(([scope, granted]) => ({ tenant, grantId: id, scope, granted }))
      if (rows.length) await tx.insert(grantScopes).values(rows)
    })
  }

  protected async load(where: SQL): Promise<Payload | undefined> {
    const [grant] = await readGrants(await db(), where)
    if (!grant) return undefined
    wasRead(this.tenant, 'Grant', grant.id)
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

  /** What oidc-provider is told where nothing can be issued any more. */
  protected refuse(): Error {
    return new errors.InvalidGrant('whoever this was issued to was signed out')
  }

  /** Issue something, with its grant and the account both held, or not at all. */
  protected async issue(payload: Payload, insert: (tx: Transaction) => Promise<unknown>): Promise<void> {
    await (await db()).transaction(async (tx) => {
      const accountId = String(payload.accountId)
      if (!(await stillHeld(tx, this.tenant, accountId))) throw this.refuse()
      const [grant] = await tx
        .select({ id: grants.id })
        .from(grants)
        .where(and(eq(grants.tenant, this.tenant), eq(grants.id, String(payload.grantId)), eq(grants.accountId, accountId)))
        .for('key share')
      if (!grant) throw this.refuse()
      await insert(tx)
    })
  }

  /** Whether something issued is still good for the account it is for. */
  protected stands(row: { issuedAt: Date }, { accountId, passedOnAt }: { accountId: string; passedOnAt: Date | null }): boolean {
    return sameHolder(this.tenant, accountId, passedOnAt) && !isFromBefore(row.issuedAt, passedOnAt)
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

  // With the grant held first: oidc-provider may take that away at the same
  // moment, and the same rows with it.
  async revokeByGrantId(grantId: string): Promise<void> {
    await (await db()).transaction(async (tx) => {
      await tx
        .select({ id: grants.id })
        .from(grants)
        .where(and(eq(grants.tenant, this.tenant), eq(grants.id, grantId)))
        .for('update')
      await tx.delete(this.table).where(and(eq(this.table.tenant, this.tenant), eq(this.table.grantId, grantId)))
    })
  }
}

const GRANTEE = { accountId: grants.accountId, clientId: grants.clientId, passedOnAt: accounts.passedOnAt }
const ofGrantee = and(eq(accounts.tenant, grants.tenant), eq(accounts.id, grants.accountId))

class AuthorizationCodes extends UnderGrant {
  protected readonly table = authorizationCodes

  protected refuse(): Error {
    return new errors.LoginRequired('signed out while signing in')
  }

  protected async save(id: string, payload: Payload, expiresIn: number): Promise<void> {
    assertKept('AuthorizationCode', payload)
    if (payload.codeChallengeMethod !== 'S256') throw new Error('A code needs a PKCE challenge, by S256')
    await this.issue(payload, (tx) =>
      tx.insert(authorizationCodes).values({
        ...this.shared(id, payload, expiresIn),
        redirectUri: String(payload.redirectUri),
        codeChallenge: String(payload.codeChallenge),
        nonce: (payload.nonce as string | undefined) ?? null,
        signedInAt: maybeDate(payload.authTime),
        amr: (payload.amr as string[] | undefined) ?? null,
        dpopJkt: (payload.dpopJkt as string | undefined) ?? null,
      })
    )
  }

  protected async load(where: SQL): Promise<Payload | undefined> {
    const [found] = await (await db())
      .select({ row: authorizationCodes, grant: GRANTEE })
      .from(authorizationCodes)
      .innerJoin(grants, and(eq(grants.tenant, authorizationCodes.tenant), eq(grants.id, authorizationCodes.grantId)))
      .innerJoin(accounts, ofGrantee)
      .where(where)
    if (!found) return undefined
    const { row, grant } = found
    if (!this.stands(row, grant)) return undefined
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
    await this.issue(payload, (tx) =>
      tx.insert(accessTokens).values({
        ...this.shared(id, payload, expiresIn),
        jkt: (payload.jkt as string | undefined) ?? null,
        grantTypes: String(payload.gty),
      })
    )
  }

  protected async load(where: SQL): Promise<Payload | undefined> {
    const [found] = await (await db())
      .select({ row: accessTokens, grant: GRANTEE })
      .from(accessTokens)
      .innerJoin(grants, and(eq(grants.tenant, accessTokens.tenant), eq(grants.id, accessTokens.grantId)))
      .innerJoin(accounts, ofGrantee)
      .where(where)
    if (!found) return undefined
    const { row, grant } = found
    if (!this.stands(row, grant)) return undefined
    return payloadOf({ kind: 'AccessToken', ...this.sharedPayload(row, grant), gty: row.grantTypes, jkt: row.jkt })
  }
}

class RefreshTokens extends UnderGrant {
  protected readonly table = refreshTokens

  protected async save(id: string, payload: Payload, expiresIn: number): Promise<void> {
    assertKept('RefreshToken', payload)
    const shared = this.shared(id, payload, expiresIn)
    await this.issue(payload, (tx) =>
      tx.insert(refreshTokens).values({
        ...shared,
        jkt: (payload.jkt as string | undefined) ?? null,
        grantTypes: String(payload.gty),
        nonce: (payload.nonce as string | undefined) ?? null,
        signedInAt: maybeDate(payload.authTime),
        amr: (payload.amr as string[] | undefined) ?? null,
        firstIssuedAt: maybeDate(payload.iiat) ?? shared.issuedAt,
        rotations: (payload.rotations as number | undefined) ?? 0,
      })
    )
  }

  protected async load(where: SQL): Promise<Payload | undefined> {
    const [found] = await (await db())
      .select({ row: refreshTokens, grant: GRANTEE })
      .from(refreshTokens)
      .innerJoin(grants, and(eq(grants.tenant, refreshTokens.tenant), eq(grants.id, refreshTokens.grantId)))
      .innerJoin(accounts, ofGrantee)
      .where(where)
    if (!found) return undefined
    const { row, grant } = found
    if (!this.stands(row, grant)) return undefined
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
  /** What had become of it as it was read, where nothing may have since. */
  private readonly since: { result: unknown } | undefined

  constructor(tenant: string, within?: Transaction, since?: { result: unknown }) {
    super(tenant, within)
    this.since = since
  }

  /** Whether that is still all. */
  private get unchanged(): SQL | undefined {
    if (!this.since) return undefined
    const result = sql`${interactions.state} -> 'result'`
    return this.since.result === undefined ? isNull(result) : sql`${result} = ${JSON.stringify(this.since.result)}::jsonb`
  }

  protected async save(id: string, payload: Payload, expiresIn: number): Promise<void> {
    const { jti: _jti, iat: _iat, exp: _exp, kind: _kind, ...state } = payload
    // The session is known by its `uid`; its cookie is nothing to keep beside it.
    if (state.session) {
      const { cookie: _cookie, ...session } = state.session as Record<string, unknown>
      state.session = session as never
    }
    const row = { state, ...lifetime(payload, expiresIn) }
    const { tenant } = this
    // Who is signed in to it, and who was as it began.
    const { result, session } = state as { result?: { login?: { accountId?: string } }; session?: { accountId?: string } }
    const named = [...new Set([result?.login?.accountId, session?.accountId])].filter((one) => one !== undefined).sort()
    await (this.within ?? (await db())).transaction(async (tx) => {
      for (const accountId of named) if (!(await stillHeld(tx, tenant, accountId))) throw signedOut()
      if (isThere(tenant, 'Interaction', id)) {
        const [kept] = await tx.update(interactions).set(row).where(and(this.row(id), this.unchanged)).returning({ id: interactions.id })
        if (kept) return
        const [there] = this.since ? await tx.select({ id: interactions.id }).from(interactions).where(this.row(id)) : []
        if (!there) throw signedOut()
        throw new ApiError(409, 'Conflict', 'This sign-in went on meanwhile, so that cannot be done now.', { kind: 'Interaction', name: id })
      } else {
        await tx
          .insert(interactions)
          .values({ tenant, id, ...row })
          .onConflictDoUpdate({ target: [interactions.tenant, interactions.id], set: row })
      }
    })
  }

  protected async load(where: SQL): Promise<Payload | undefined> {
    const [ofLogin, ofSession] = [alias(accounts, 'of_login'), alias(accounts, 'of_session')]
    const [found] = await (await db())
      .select({ row: interactions, login: ofLogin.passedOnAt, session: ofSession.passedOnAt })
      .from(interactions)
      .leftJoin(ofLogin, and(eq(ofLogin.tenant, interactions.tenant), eq(ofLogin.id, interactions.loginAccountId)))
      .leftJoin(ofSession, and(eq(ofSession.tenant, interactions.tenant), eq(ofSession.id, interactions.sessionAccountId)))
      .where(where)
    if (!found) return undefined
    const { row, login, session } = found
    for (const [accountId, passedOnAt] of [[row.loginAccountId, login], [row.sessionAccountId, session]] as const) {
      if (accountId && !sameHolder(this.tenant, accountId, passedOnAt)) return undefined
    }
    wasRead(this.tenant, 'Interaction', row.id)
    return { ...row.state, kind: 'Interaction', iat: seconds(row.issuedAt), exp: seconds(row.expiresAt) }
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

/**
 * Save a grant in a transaction that is under way, and return its ID.
 * oidc-provider asks a model for its adapter as it saves one, and this one
 * answers for itself.
 */
export const saveGrantWithin = (tx: Transaction, tenant: string, grant: { save(): Promise<string> }): Promise<string> => {
  Object.defineProperty(grant, 'adapter', { configurable: true, value: new Grants(tenant, tx) })
  return grant.save()
}

/**
 * The same for what becomes of a sign-in, which goes on for as long as it had
 * left: kept only if nothing has become of it since it was read, and refused
 * as a conflict otherwise. Two answers may come at once, as somebody who hears
 * nothing gives another, and whichever is second would else take the place of
 * the first with nobody told: whose sign-in it is, or a yes that was given.
 */
export const keepResultWithin = <Result>(
  tx: Transaction,
  tenant: string,
  interaction: { result?: Result; persist(): Promise<string> },
  result: Result
): Promise<string> => {
  Object.defineProperty(interaction, 'adapter', { configurable: true, value: new Interactions(tenant, tx, { result: interaction.result }) })
  interaction.result = result
  return interaction.persist()
}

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

/** Grants with the answers in each, the latest first: none whose account has passed on since this request first read of it. */
const readGrants = async (database: Executor, where: SQL): Promise<StoredGrant[]> => {
  const rows = await database
    .select({ grant: grants, answer: grantScopes, passedOnAt: accounts.passedOnAt })
    .from(grants)
    .innerJoin(accounts, and(eq(accounts.tenant, grants.tenant), eq(accounts.id, grants.accountId)))
    .leftJoin(grantScopes, and(eq(grantScopes.tenant, grants.tenant), eq(grantScopes.grantId, grants.id)))
    .where(where)
    .orderBy(desc(grants.issuedAt), grants.id, grantScopes.scope)
  const found = new Map<string, { grant: typeof grants.$inferSelect; granted: string[]; refused: string[] }>()
  for (const { grant, answer, passedOnAt } of rows) {
    if (!sameHolder(grant.tenant, grant.accountId, passedOnAt)) continue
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
    .select({ id: grants.id, passedOnAt: accounts.passedOnAt })
    .from(grants)
    .innerJoin(accounts, and(eq(accounts.tenant, grants.tenant), eq(accounts.id, grants.accountId)))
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
  return row && sameHolder(tenant, accountId, row.passedOnAt) ? row.id : undefined
}

/** Remove a grant, and with it every code and token issued under it. */
export const revokeGrant = async (tenant: string, grantId: string): Promise<void> => {
  await (await db()).transaction(async (tx) => {
    await tx.delete(grants).where(and(eq(grants.tenant, tenant), eq(grants.id, grantId)))
    // As the release before this kept it, or rolling back would give it again.
    // Goes with the table.
    await tx
      .delete(oldOidc)
      .where(
        and(
          eq(oldOidc.tenant, tenant),
          or(eq(oldOidc.grantId, grantId), and(eq(oldOidc.type, 'Grant'), eq(oldOidc.id, grantId)))
        )
      )
  })
}

/**
 * Pass an account on: put everyone out of it, with every session and every
 * sign-in to it still in progress, which could otherwise be finished, or add
 * a passkey, for an hour. What it let each service have stays, but for what is
 * not among `still`: that is as if nobody had been asked. Each grant has
 * another ID from here on, so a code or a token that was issued under the old
 * one fits nothing, now or when it is saved late. Runs in the caller's
 * transaction, which holds the account.
 *
 * Everything here that holds more than one row takes them in one order, or two
 * could each wait for the other: the account, its grants, and then sessions,
 * sign-ins and whatever was issued. Deleting a grant deletes what is under it,
 * so whoever wants any of that and the grant has the grant first.
 */
export const passOn = async (tx: Transaction, tenant: string, accountId: string, still: readonly string[]): Promise<void> => {
  const given = await tx
    .select()
    .from(grants)
    .where(and(eq(grants.tenant, tenant), eq(grants.accountId, accountId)))
    .orderBy(grants.id)
    .for('update')
  await tx.delete(sessions).where(and(eq(sessions.tenant, tenant), eq(sessions.accountId, accountId)))
  await tx.delete(interactions).where(
    and(
      eq(interactions.tenant, tenant),
      or(eq(interactions.sessionAccountId, accountId), eq(interactions.loginAccountId, accountId))
    )
  )
  for (const grant of given) {
    const id = randomBytes(32).toString('base64url')
    await tx.insert(grants).values({ ...grant, id })
    await tx
      .update(grantScopes)
      .set({ grantId: id })
      .where(and(eq(grantScopes.tenant, tenant), eq(grantScopes.grantId, grant.id), inArray(grantScopes.scope, [...still])))
    // With it goes the rest: the other answers, and everything issued under it.
    await tx.delete(grants).where(and(eq(grants.tenant, tenant), eq(grants.id, grant.id)))
  }
  // And out of what the release before this kept, or rolling back would let
  // them in again. Goes with the table.
  const names = (path: string) => sql`${oldOidc.payload} #>> ${path}::text[] = ${accountId}`
  await tx
    .delete(oldOidc)
    .where(
      and(
        eq(oldOidc.tenant, tenant),
        or(names('{accountId}'), names('{result,login,accountId}'), names('{session,accountId}'))
      )
    )
}

/** Remove rows nothing will ask for again, whichever tenant they belong to. */
export const sweepExpired = async (database: Executor): Promise<void> => {
  // It takes many rows in whatever order they come, so not one anybody holds:
  // the next sweep has that.
  const sweep = (table: PgTable & { expiresAt: AnyPgColumn }, before: SQL) =>
    database
      .delete(table)
      .where(inArray(sql`ctid`, database.select({ ctid: sql`ctid` }).from(table).where(lt(table.expiresAt, before)).for('update', { skipLocked: true })))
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
    await sweep(table, hourAgo)
  }
  // Good for a minute, but used up only as the sign-in it began is done, and
  // someone may take hours over that.
  const dayAgo = sql`now() - interval '1 day'`
  for (const table of [pushedRequests, emailCodes, emailVerifications]) await sweep(table, dayAgo)
  await sweep(challenges, now)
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
    logError('[id] sweeping expired rows failed', error)
  )
}
