import { randomUUID } from 'node:crypto'
import { isDeepStrictEqual } from 'node:util'
import { and, eq, gt, sql, type SQL } from 'drizzle-orm'
import type { AnyPgColumn } from 'drizzle-orm/pg-core'
import { ACCOUNT_CLIENT_ID } from './config.ts'
import type { Executor, Transaction } from './db.ts'
import { somethingToTell } from './passing.ts'
import { grants, grantScopes, signals } from './schema.ts'
import { MEMBERSHIP, OWN_CLAIMS } from './scopes.ts'

/**
 * What the services of a site have yet to be told of somebody: that something
 * they share there changed or is taken back, that a sign-in is over, or that
 * every one of them is. It is written in the transaction in which that comes
 * about, so there is the one exactly where there is the other, and sent once
 * whoever did it has their answer: see signals-sending.ts.
 *
 * A row says who, which service and which claims, by name. What they are now
 * is read as it is sent, so several changes one after another are one row, and
 * a service that was down is told how things are and not how they were.
 *
 * Whatever changes a claim, what a service may know, or a session, says so
 * here: `whose-told.test.ts` finds what does not. Never why, to anybody.
 */

/** Objects, which no event can have: a service is told that there is none, or none for it any more, and nothing else of what becomes of it. */
export const ADDRESSES: readonly string[] = ['address', 'residential_address']

/** This changes with anything of theirs, so by it a service would hear of what it may not know: no event has it. */
export const NEVER_TOLD = 'updated_at'

/**
 * The service that keeps the membership, as a row here names it, whatever its
 * client ID is on that site. It is told that somebody's positions are others
 * now, or that anything about them is, and then asks which: see
 * `api-positions.ts`. No service can be enrolled under this.
 */
export const KEEPER = '(membership)'
/** What it is told, and nobody else: how many somebody holds now, since an event has room for no more. It says so each time, whether it is another number or not. */
export const POSITIONS = 'positions'

/** How long a service is asked to take something. */
export const GIVEN_UP_DAYS = 3

/** Somebody, and a service that knows them. */
export interface Shared {
  tenant: string
  accountId: string
  clientId: string
}

type Row = Shared & Pick<typeof signals.$inferInsert, 'kind' | 'sid' | 'claims' | 'scopes'>

/**
 * How long a transaction can go on once it has written what is to be told. An
 * event is dated no later than a minute after that (signals-sending.ts), and
 * has to be from after what it tells of was committed. Before Postgres 17
 * there is no limit on the whole of one, so each step of it has one, of which
 * it would take a dozen to come to a minute.
 */
export const LIMIT_MS = 20_000
const STEP_MS = 2_500
const limited = sql`select case when current_setting('server_version_num')::int >= 170000
  then set_config('transaction_timeout', ${String(LIMIT_MS)}, true)
  else set_config('statement_timeout', ${String(STEP_MS)}, true) || set_config('idle_in_transaction_session_timeout', ${String(STEP_MS)}, true) end`

const write = async (tx: Transaction, rows: Row[]): Promise<void> => {
  const kept = rows
    // The account's own pages are nobody to tell.
    .filter(({ clientId }) => clientId !== ACCOUNT_CLIENT_ID)
    // Two that write of the same take them in the same order.
    .map((row) => ({ row, order: JSON.stringify([row.tenant, row.accountId, row.clientId, row.kind, row.sid]) }))
    .sort((one, other) => (one.order < other.order ? -1 : 1))
  if (kept.length === 0) return
  await tx.execute(limited)
  const anew = {
    changedAt: sql`clock_timestamp()`,
    happenedAt: null,
    attempts: 0,
    nextAt: sql`clock_timestamp()`,
    expiresAt: sql`clock_timestamp() + ${GIVEN_UP_DAYS} * interval '1 day'`,
  }
  await tx
    .insert(signals)
    .values(kept.map(({ row }) => ({ ...row, ...anew, jti: randomUUID() })))
    .onConflictDoUpdate({
      target: [signals.tenant, signals.accountId, signals.clientId, signals.kind, signals.sid],
      set: { ...anew, jti: sql`excluded.jti`, claims: both(signals.claims, sql`excluded.claims`), scopes: both(signals.scopes, sql`excluded.scopes`) },
    })
  somethingToTell()
}
const both = (one: AnyPgColumn, other: SQL) => sql`array(select distinct unnest(${one} || ${other}))`

const takingBack = (shared: Shared, all: readonly string[]): Row[] => {
  // Who they are is no claim that a service can have no more.
  const scopes = all.filter((scope) => scope !== 'openid')
  return scopes.length ? [{ ...shared, kind: 'claims-changed', scopes }] : []
}

/** A service may not know any more what these scopes let it. */
export const takenBack = (tx: Transaction, shared: Shared, scopes: readonly string[]): Promise<void> => write(tx, takingBack(shared, scopes))

/** Every session of somebody's at a service is over, and what `scopes` let it know is taken back with that. Their account has to be held: what began a session before is kept by then, and nothing that would is after. */
export const sessionsEnded = (tx: Transaction, at: (Shared & { scopes?: readonly string[] })[]): Promise<void> =>
  write(
    tx,
    at.flatMap(({ scopes = [], ...shared }): Row[] => [{ ...shared, kind: 'sessions-ended' }, ...takingBack(shared, scopes)])
  )

/** These sign-ins are over, each at the one service that knows it by that `sid`. */
export const signInsEnded = (tx: Transaction, over: (Shared & { sid: string })[]): Promise<void> =>
  write(
    tx,
    over.map((signIn) => ({ ...signIn, kind: 'sign-in-ended' }))
  )

/** What each service may know of somebody, by its scopes: whichever of their grants to it says so. */
export const allowedTo = async (database: Executor, tenant: string, accountId: string): Promise<Map<string, Set<string>>> => {
  const given = await database
    .select({ clientId: grants.clientId, scope: grantScopes.scope })
    .from(grants)
    .innerJoin(grantScopes, and(eq(grantScopes.tenant, grants.tenant), eq(grantScopes.grantId, grants.id)))
    .where(and(eq(grants.tenant, tenant), eq(grants.accountId, accountId), gt(grants.expiresAt, sql`now()`), eq(grantScopes.granted, true)))
  const allowed = new Map<string, Set<string>>()
  for (const { clientId, scope } of given) allowed.set(clientId, (allowed.get(clientId) ?? new Set()).add(scope))
  return allowed
}

type Claims = Readonly<Record<string, unknown>>

const claimsIn = (scopes: Iterable<string>): string[] => [...scopes].flatMap((scope) => OWN_CLAIMS[scope] ?? [])
/** Whether something is verified is of no use without what it is about, nor the other way about: so whichever changes, both are told. */
const pairs = Object.values(OWN_CLAIMS).filter((claims) => claims.some((claim) => claim.endsWith('_verified')))
const withItsPair = (claim: string): readonly string[] => pairs.find((pair) => pair.includes(claim)) ?? [claim]

/**
 * Each service is told what changed of what it may know of somebody, and none
 * that anything else did. Their account has to be held for the change: whoever
 * says yes to a service at the same moment then waits, and the service is told
 * what is true after; or they are done, and this finds that they did.
 */
export const claimsChanged = async (tx: Transaction, { tenant, id }: { tenant: string; id: string }, before: Claims, after: Claims): Promise<void> => {
  const changed = claimsIn(Object.keys(OWN_CLAIMS))
    .filter((claim) => !isDeepStrictEqual(before[claim], after[claim]))
    .filter((claim) => claim !== NEVER_TOLD)
    .filter((claim) => !(ADDRESSES.includes(claim) && after[claim]))
    .flatMap(withItsPair)
  if (changed.length === 0) return
  const rows = [...(await allowedTo(tx, tenant, id))].flatMap(([clientId, scopes]): Row[] => {
    const known = claimsIn(scopes)
    const claims = [...new Set(changed)].filter((claim) => known.includes(claim))
    return claims.length ? [{ tenant, accountId: id, clientId, kind: 'claims-changed', claims }] : []
  })
  await write(tx, rows)
}

/** Somebody whose positions are not as they were. */
export interface PositionsChanged {
  id: string
  /** Whether they hold others than before: not where it is only until when, say. */
  holdsOthers: boolean
}

/**
 * The titles of somebody's positions are part of what the services that may
 * know their membership are told, as they sign in. No event has room for them,
 * so somebody who holds others now signs in again there: they are sent here and
 * straight back, with what is true by then. Their accounts have to be held.
 */
export const positionsChanged = async (tx: Transaction, tenant: string, changed: readonly PositionsChanged[]): Promise<void> => {
  const rows: Row[] = []
  for (const { id: accountId, holdsOthers } of changed) {
    rows.push({ tenant, accountId, clientId: KEEPER, kind: 'claims-changed', claims: [POSITIONS] })
    if (!holdsOthers) continue
    for (const [clientId, scopes] of await allowedTo(tx, tenant, accountId)) if (scopes.has(MEMBERSHIP)) rows.push({ tenant, accountId, clientId, kind: 'sessions-ended' })
  }
  await write(tx, rows)
}
