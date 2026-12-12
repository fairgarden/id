import { and, desc, eq, gt, isNull, lt, ne, or, sql } from 'drizzle-orm'
import type { Adapter, AdapterPayload } from 'oidc-provider'
import { db, type Executor } from './db.ts'
import { getConfig } from './config.ts'
import { challenges, emailCodes, emailVerifications, mockMessages, oidc, policyDecisions } from './schema.ts'

/**
 * oidc-provider's storage: sessions, grants, codes, tokens and interactions,
 * one row each in `id_oidc`, told apart by `type` (the model name), for one
 * tenant: each tenant's provider gets adapters of its own (`adapterFor`), and
 * every query names the tenant, so no provider can find another's rows.
 *
 * Tokens that belong to a grant carry its ID, so revoking a grant — signing
 * out of a service, or the person removing its access — is one delete.
 */
export class PostgresAdapter implements Adapter {
  private readonly tenant: string
  private readonly type: string

  constructor(tenant: string, type: string) {
    this.tenant = tenant
    this.type = type
  }

  async upsert(id: string, payload: AdapterPayload, expiresIn: number): Promise<void> {
    const database = await db()
    const row = {
      payload: payload as Record<string, unknown>,
      grantId: payload.grantId ?? null,
      userCode: payload.userCode ?? null,
      uid: payload.uid ?? null,
      expiresAt: Number.isFinite(expiresIn)
        ? sql`now() + ${Math.ceil(expiresIn)} * interval '1 second'`
        : null,
    }
    await database
      .insert(oidc)
      .values({ tenant: this.tenant, type: this.type, id, ...row })
      .onConflictDoUpdate({ target: [oidc.tenant, oidc.type, oidc.id], set: row })
    maybeSweep(database)
  }

  private async findBy(column: 'id' | 'uid' | 'userCode', value: string) {
    const database = await db()
    const [row] = await database
      .select({ payload: oidc.payload })
      .from(oidc)
      .where(
        and(
          eq(oidc.tenant, this.tenant),
          eq(oidc.type, this.type),
          eq(oidc[column], value),
          or(isNull(oidc.expiresAt), gt(oidc.expiresAt, sql`now()`))
        )
      )
      .limit(1)
    return row?.payload as AdapterPayload | undefined
  }

  find(id: string) {
    return this.findBy('id', id)
  }

  findByUid(uid: string) {
    return this.findBy('uid', uid)
  }

  findByUserCode(userCode: string) {
    return this.findBy('userCode', userCode)
  }

  async consume(id: string): Promise<void> {
    const database = await db()
    await database
      .update(oidc)
      .set({
        payload: sql`${oidc.payload} || jsonb_build_object('consumed', extract(epoch from now())::integer)`,
      })
      .where(and(eq(oidc.tenant, this.tenant), eq(oidc.type, this.type), eq(oidc.id, id)))
  }

  async destroy(id: string): Promise<void> {
    const database = await db()
    await database
      .delete(oidc)
      .where(and(eq(oidc.tenant, this.tenant), eq(oidc.type, this.type), eq(oidc.id, id)))
  }

  async revokeByGrantId(grantId: string): Promise<void> {
    const database = await db()
    await database
      .delete(oidc)
      .where(and(eq(oidc.tenant, this.tenant), eq(oidc.type, this.type), eq(oidc.grantId, grantId)))
  }
}

/** oidc-provider's `adapter` for one tenant's provider: a factory, given each model's name. */
export const adapterFor = (tenant: string) => (type: string) => new PostgresAdapter(tenant, type)

/** Remove a grant and every token issued under it, whatever the model. */
export const revokeGrant = async (tenant: string, grantId: string): Promise<void> => {
  const database = await db()
  await database
    .delete(oidc)
    .where(
      and(eq(oidc.tenant, tenant), or(eq(oidc.grantId, grantId), and(eq(oidc.type, 'Grant'), eq(oidc.id, grantId))))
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
  const names = (path: string) => sql`${oidc.payload} #>> ${path}::text[] = ${accountId}`
  await database.delete(oidc).where(
    and(
      eq(oidc.tenant, tenant),
      ne(oidc.type, 'Grant'),
      // Where a session or token says whose it is, then where an interaction
      // does: who just signed in, or whose session it began in.
      or(names('{accountId}'), names('{result,login,accountId}'), names('{session,accountId}'))
    )
  )
}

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
  const database = await db()
  const [row] = await database
    .select({ id: oidc.id })
    .from(oidc)
    .where(
      and(
        eq(oidc.tenant, tenant),
        eq(oidc.type, 'Grant'),
        sql`${oidc.payload} ->> 'accountId' = ${accountId}`,
        sql`${oidc.payload} ->> 'clientId' = ${clientId}`,
        or(isNull(oidc.expiresAt), gt(oidc.expiresAt, sql`now()`))
      )
    )
    .orderBy(desc(sql`(${oidc.payload} ->> 'iat')::bigint`))
    .limit(1)
  return row?.id
}

export interface StoredGrant {
  id: string
  clientId: string
  scope: string
  rejectedScope: string
  issuedAt: number
}

/** The grants a person has given, for the account page. */
export const listGrants = async (tenant: string, accountId: string): Promise<StoredGrant[]> => {
  const database = await db()
  const rows = await database
    .select({ id: oidc.id, payload: oidc.payload })
    .from(oidc)
    .where(
      and(
        eq(oidc.tenant, tenant),
        eq(oidc.type, 'Grant'),
        sql`${oidc.payload} ->> 'accountId' = ${accountId}`,
        or(isNull(oidc.expiresAt), gt(oidc.expiresAt, sql`now()`))
      )
    )
    .orderBy(desc(sql`(${oidc.payload} ->> 'iat')::bigint`))
  return rows.map(({ id, payload }) => {
    const openid = payload.openid as { scope?: string } | undefined
    const rejected = payload.rejected as { openid?: { scope?: string } } | undefined
    return {
      id,
      clientId: String(payload.clientId),
      scope: openid?.scope ?? '',
      rejectedScope: rejected?.openid?.scope ?? '',
      issuedAt: Number(payload.iat ?? 0),
    }
  })
}

/** Remove rows nothing will ask for again, whichever tenant they belong to. */
export const sweepExpired = async (database: Executor): Promise<void> => {
  const hourAgo = sql`now() - interval '1 hour'`
  await database.delete(oidc).where(lt(oidc.expiresAt, hourAgo))
  await database.delete(emailCodes).where(lt(emailCodes.expiresAt, sql`now() - interval '1 day'`))
  await database.delete(emailVerifications).where(lt(emailVerifications.expiresAt, sql`now() - interval '1 day'`))
  await database.delete(challenges).where(lt(challenges.expiresAt, sql`now()`))
  await database
    .delete(mockMessages)
    .where(lt(mockMessages.createdAt, sql`now() - interval '7 days'`))
  const { retentionDays } = getConfig().policyLog
  await database
    .delete(policyDecisions)
    .where(lt(policyDecisions.decidedAt, sql`now() - ${retentionDays} * interval '1 day'`))
}

/** Sweep on roughly one write in a hundred, without making the caller wait. */
const maybeSweep = (database: Executor): void => {
  if (Math.random() >= 0.01) return
  sweepExpired(database).catch((error: unknown) =>
    console.error('[id] sweeping expired rows failed', error)
  )
}
