import { createHash, randomUUID } from 'node:crypto'
import { and, asc, desc, eq, inArray, isNull, ne, sql, type SQL, type SQLWrapper } from 'drizzle-orm'
import type { PgColumn } from 'drizzle-orm/pg-core'
import { displayNameOf } from '@fairgarden/id/lib/display-name'
import { changeDetailOf, checkable, displayNamesOf, findAccount, findAccountByEmail, giveUsernameTo, lockedFor, recordVerification, type Account, type Checked, type StoredAddress } from './accounts.ts'
import type { Database, Executor, Transaction } from './db.ts'
import { locksOf, NO_VALUE, type Lock } from './details.ts'
import { ApiError, invalid } from './errors.ts'
import { isStillTheirs } from './passing.ts'
import {
  detailEvents,
  detailLocks,
  detailRequests,
  verifications,
  REQUEST_OUTCOMES,
  type AskedDetail,
  type DetailAct,
  type RequestOutcome,
  type VerificationMethod,
  type VerifiedDetail,
} from './schema.ts'
import { standing } from './standing.ts'
import { canAskFor, standingOf } from './usernames.ts'
import { digestOf, type DetailValue } from './verifications.ts'

/**
 * Checking somebody's details: what they ask for, and what a person who may
 * does about it.
 *
 * Somebody asks for one detail to be checked. Whoever may check it is shown
 * that one, and says that it is right, and how they know; or that it is wrong,
 * and what is right, which is a check too; or that it could not be checked,
 * and why. They may lock it, so that changing it is asked for as well, and the
 * same people accept the change or turn it down.
 *
 * Who may is for the organization's documents, which `api-details.ts` asks
 * before every act, and here nobody acts on an account of their own whatever
 * those say. An act compares what was looked at with what is there, with both
 * accounts held: so of two people at once the second is told that it is
 * another by now, and what one did is not undone by the other.
 *
 * A username is asked for as well, where the one that somebody's name makes is
 * taken. There is nothing to check then: whoever may check a preferred name
 * gives them another, or says why not.
 *
 * An answer sent twice is given once, where all of it is the same: by what was
 * kept of it. Another answer, by the same person too, is refused, or they
 * would be told that it was saved.
 *
 * Whoever may lift a lock can find every one there is, whatever became of the
 * request it came with, and nothing more of whose it is than their name. Of
 * one lifted and set again since they looked, they are told that it is another.
 *
 * Whoever may lock a preferred name can also lock the name on somebody's name
 * tag, with nothing asked and nothing checked: everybody reads it there, and
 * another would leave the tag wrong. That is the lock on the preferred name,
 * whichever of their names it is that they go by.
 *
 * Every act is kept, for as long as the account is there, for whose it is to
 * read. Nothing of a value is kept with it.
 */

type RequestRow = typeof detailRequests.$inferSelect
type Owner = Pick<Account, 'tenant' | 'id'>

/** Whoever is signed in, by the session they are signed in with. */
export interface Actor {
  account: Account
  sessionUid: string
}

const isAddress = (detail: AskedDetail) => detail === 'mailing_address' || detail === 'residential_address'
/** The username they have, or would. */
const usernameOf = (account: Account): string | null => {
  const now = standingOf(account)
  return now.username ?? ('would' in now ? now.would : null)
}
export const valueOf = (account: Account, detail: AskedDetail): DetailValue | null => (detail === 'username' ? usernameOf(account) : checkable(account)[detail])
/** Nobody verifies a username or locks it: who may lock a name does that with it. */
const isVerified = (account: Account, detail: AskedDetail): boolean => detail !== 'username' && account.verified[detail]
const lockOn = (account: Account, detail: AskedDetail) => (detail === 'username' ? undefined : account.locks[detail])

/** What a waiting change would have the detail be; null for taking it away. */
const proposedIn = (row: RequestRow): DetailValue | null => {
  if (!isAddress(row.detail)) return row.name
  const address: StoredAddress = {
    ...(row.streetAddress ? { street_address: row.streetAddress } : {}),
    ...(row.locality ? { locality: row.locality } : {}),
    ...(row.region ? { region: row.region } : {}),
    ...(row.postalCode ? { postal_code: row.postalCode } : {}),
    ...(row.country ? { country: row.country } : {}),
  }
  return Object.keys(address).length > 0 ? address : null
}

const columnsOf = (value: DetailValue | null): typeof NO_VALUE | Partial<RequestRow> =>
  typeof value === 'string'
    ? { ...NO_VALUE, name: value }
    : value === null
      ? NO_VALUE
      : {
          name: null,
          streetAddress: value.street_address ?? null,
          locality: value.locality ?? null,
          region: value.region ?? null,
          postalCode: value.postal_code ?? null,
          country: value.country ?? null,
        }

/** What somebody asked of one of their details, as they are told of it. */
export interface DetailRequest {
  id: string
  detail: AskedDetail
  kind: RequestRow['kind']
  askedAt: Date
  /** For a change that waits: what the detail would be. */
  proposed: DetailValue | null
  outcome: RequestOutcome | null
  decidedAt: Date | null
}

const toRequest = (row: RequestRow): DetailRequest => ({
  id: row.id,
  detail: row.detail,
  kind: row.kind,
  askedAt: row.askedAt,
  proposed: proposedIn(row),
  outcome: row.outcome,
  decidedAt: row.decidedAt,
})

const ofOwner = ({ tenant, id }: Owner) => and(eq(detailRequests.tenant, tenant), eq(detailRequests.accountId, id))

/** After reading something that is theirs alone: what was read may be of whoever the account has passed to since. */
const stillTheirs = async (database: Executor, { tenant, id }: Owner): Promise<void> => {
  if (!(await isStillTheirs(database, tenant, id))) throw new ApiError(410, 'Gone', 'You were signed out. Sign in again.')
}

/** What somebody asked of their own details, each once: what waits, and how the last of it went. */
export const requestsOf = async (database: Executor, owner: Account): Promise<DetailRequest[]> => {
  const rows = await database.select().from(detailRequests).where(ofOwner(owner)).orderBy(asc(detailRequests.askedAt))
  await stillTheirs(database, owner)
  return rows.map(toRequest)
}

const by = ({ sessionUid }: Actor) => ({ type: 'Session', uid: sessionUid }) as const

/**
 * Ask to have a detail of their own checked as it is or, with `change`, one
 * that is locked changed to that. Asking again for the same is the same
 * request; another change takes the place of the one that waits, in its turn.
 * Or to be given a username, where there is none by the name they go by.
 */
export const askAbout = (database: Database, actor: Actor, detail: AskedDetail, change?: { to: DetailValue | null }): Promise<DetailRequest> =>
  standing(database, actor.account, by(actor), async (tx) => {
    const account = (await findAccount(tx, actor.account.tenant, actor.account.id))!
    const now = digestOf(account, detail, valueOf(account, detail))
    const own = and(ofOwner(account), eq(detailRequests.detail, detail))
    const [before] = await tx.select().from(detailRequests).where(own)
    const waiting = before && before.decidedAt === null ? before : undefined
    if (detail === 'username') {
      if (change) throw invalid('spec.change', 'A username is made of the name you go by. Ask for one with no change.')
      if (!canAskFor(account)) throw new ApiError(409, 'Conflict', 'There is no need to ask for a username: status.usernameHeld says how you get one.')
      if (waiting) return toRequest(waiting)
    } else if (change) {
      if (!lockedFor(account)[detail]) throw new ApiError(409, 'Conflict', 'That is not locked, so you can change it yourself.')
      if (digestOf(account, detail, change.to) === now) throw invalid('spec.change', 'That is what is there already.')
    } else {
      if (now === undefined) throw invalid('spec.detail', 'There is nothing there to check yet.')
      if (account.verified[detail]) throw new ApiError(409, 'Conflict', 'That is verified already.')
      if (waiting) return toRequest(waiting)
    }
    const asked = { kind: change ? 'change' : 'check', ...columnsOf(change ? change.to : null) } as const
    if (waiting) {
      const [row] = await tx.update(detailRequests).set(asked).where(own).returning()
      return toRequest(row)
    }
    await tx.delete(detailRequests).where(own)
    const [row] = await tx.insert(detailRequests).values({ tenant: account.tenant, id: randomUUID(), accountId: account.id, detail, ...asked }).returning()
    return toRequest(row)
  })

/** Take back what they asked, while nobody has decided it. Says whether there was such a thing. */
export const takeBack = (database: Database, actor: Actor, id: string): Promise<boolean> =>
  standing(database, actor.account, by(actor), async (tx) => {
    const taken = await tx
      .delete(detailRequests)
      .where(and(ofOwner(actor.account), eq(detailRequests.id, id), isNull(detailRequests.decidedAt)))
      .returning({ id: detailRequests.id })
    return taken.length > 0
  })

/** Where a page of a list ends: when that was, in microseconds, as a `Date` has only the milliseconds of it, and its name. */
export type Place = readonly [at: string, name: string]
export interface Paged<Item> {
  items: Item[]
  /** Where the next begins, and how many are after this; null and none at the end. */
  next: Place | null
  remaining: number
}
/** One line of a list of details that are not somebody's own: whose, by the name they go by, and which, and not what it reads. */
interface Line {
  id: string
  detail: AskedDetail
  person: string | null
}
export interface Waiting extends Line {
  kind: RequestRow['kind']
  askedAt: Date
}
export interface Locked extends Line {
  detail: VerifiedDetail
  lockedAt: Date
  onNameTag: boolean
}
/** Which locking of a detail it is: another once it was lifted and locked again. */
export const lockVersion = (since: Date): string => since.getTime().toString(36)
/** What the lock on a detail is called, each time it is locked: or whoever would lift one from a list could not be told that it is another by now. */
const lockNameOf = ({ tenant, id }: Owner, detail: VerifiedDetail): string => createHash('sha256').update(JSON.stringify(['lock', tenant, id, detail])).digest('hex').slice(0, 32)

const placeOf = (at: PgColumn) => sql<string>`(extract(epoch from ${at}) * 1000000)::bigint::text`
const after = (at: PgColumn, id: PgColumn, from: Place | undefined): SQL | undefined =>
  from && sql`(${at}, ${id}) > (timestamptz 'epoch' + ${from[0]}::bigint * interval '1 microsecond', ${from[1]}::text)`

/** The page of these rows, with the name of whose each is, all read at once. */
const paged = async <Row extends { accountId: string; at: string; id: string }>(
  database: Executor,
  tenant: string,
  rows: Row[],
  limit: number,
  count: () => Promise<number>
): Promise<Paged<Omit<Row, 'accountId' | 'at'> & { person: string | null }>> => {
  const page = rows.slice(0, limit)
  const names = await displayNamesOf(database, tenant, new Set(page.map((row) => row.accountId)))
  const last = rows.length > limit ? page.at(-1) : undefined
  return {
    items: page.flatMap(({ accountId, at: _at, ...row }) => (names.has(accountId) ? [{ ...row, person: names.get(accountId) ?? null }] : [])),
    next: last ? [last.at, last.id] : null,
    remaining: last ? Math.max((await count()) - limit, 0) : 0,
  }
}

const waitsFor = (reader: Owner, details: readonly AskedDetail[]) =>
  and(eq(detailRequests.tenant, reader.tenant), ne(detailRequests.accountId, reader.id), inArray(detailRequests.detail, [...details]), isNull(detailRequests.decidedAt))

const isLocked = (reader: Owner, details: readonly VerifiedDetail[]) =>
  and(eq(detailLocks.tenant, reader.tenant), ne(detailLocks.accountId, reader.id), inArray(detailLocks.detail, [...details]))

/** How many wait of these details: none that `reader` asked themselves. */
export const countWaiting = async (database: Executor, reader: Owner, details: readonly AskedDetail[]): Promise<number> =>
  details.length === 0 ? 0 : database.$count(detailRequests, waitsFor(reader, details))

/** Which of these details are locked on somebody's account that is not `reader`'s. */
export const lockedAmong = async (database: Executor, reader: Owner, details: readonly VerifiedDetail[]): Promise<Set<VerifiedDetail>> => {
  if (details.length === 0) return new Set()
  const rows = await database.selectDistinct({ detail: detailLocks.detail }).from(detailLocks).where(isLocked(reader, details))
  return new Set(rows.map(({ detail }) => detail))
}

/** What waits of these details, the oldest first: nothing that `reader` asked themselves. */
export const waitingFor = async (database: Executor, reader: Owner, details: readonly AskedDetail[], { limit, from }: { limit: number; from?: Place }): Promise<Paged<Waiting>> => {
  if (details.length === 0) return { items: [], next: null, remaining: 0 }
  const where = and(waitsFor(reader, details), after(detailRequests.askedAt, detailRequests.id, from))
  const { id, accountId, detail, kind, askedAt } = detailRequests
  const rows = await database
    .select({ id, accountId, detail, kind, askedAt, at: placeOf(askedAt) })
    .from(detailRequests)
    .where(where)
    .orderBy(asc(askedAt), asc(id))
    .limit(limit + 1)
  return paged(database, reader.tenant, rows, limit, () => database.$count(detailRequests, where))
}

/** Which of these details are locked, and whose, the longest first: none of `reader`'s own. */
export const lockedOf = async (database: Executor, reader: Owner, details: readonly VerifiedDetail[], { limit, from }: { limit: number; from?: Place }): Promise<Paged<Locked>> => {
  if (details.length === 0) return { items: [], next: null, remaining: 0 }
  const { id, accountId, detail, lockedAt, onNameTag } = detailLocks
  const where = and(isLocked(reader, details), after(lockedAt, id, from))
  const rows = await database
    .select({ id, accountId, detail, lockedAt, onNameTag, at: placeOf(lockedAt) })
    .from(detailLocks)
    .where(where)
    .orderBy(asc(lockedAt), asc(id))
    .limit(limit + 1)
  return paged(database, reader.tenant, rows, limit, () => database.$count(detailLocks, where))
}

/** What somebody last found of a detail, for those who may do the same to it. */
export interface Decided {
  outcome: RequestOutcome
  at: Date
  /** The name whoever did it goes by now; null for somebody who has no account here any more. */
  by: string | null
  /** Why it was turned down, as the person was told. */
  reason: string | null
}

/** One detail of one person, as whoever may check it is shown it. */
export interface Shown {
  detail: AskedDetail
  /** Whose it is, by the name they go by. */
  person: string | null
  value: DetailValue | null
  verified: boolean
  lock: Lock | null
  /** Stands for all of that: an act is refused where it is another by then. */
  version: string
}
/** And what was asked of it. */
export interface Review extends Shown {
  request: DetailRequest
  /** Whose it is, for `api-details.ts` to tell them, and to refuse whoever it is. */
  owner: Account
  /** How it was decided, by whom and when; null while it waits. */
  decision: Decided | null
}

const versionOf = (account: Account, detail: AskedDetail, row?: RequestRow): string => {
  const reads = [digestOf(account, detail, valueOf(account, detail)), isVerified(account, detail), lockOn(account, detail)?.since.getTime()]
  const asked = row && [row.id, row.kind, row.decidedAt?.getTime(), digestOf(account, detail, proposedIn(row))]
  return createHash('sha256').update(JSON.stringify([reads, asked])).digest('base64url').slice(0, 24)
}

const shownOf = <Detail extends AskedDetail>(account: Account, detail: Detail, row?: RequestRow): Shown & { detail: Detail } => ({
  detail,
  person: displayNameOf(account),
  value: valueOf(account, detail),
  verified: isVerified(account, detail),
  lock: lockOn(account, detail) ?? null,
  version: versionOf(account, detail, row),
})

/** A request, with the detail as it is now. Whether whoever asks may see it is for the caller to find out before it tells them. */
export const findReview = async (database: Executor, tenant: string, id: string): Promise<Review | undefined> => {
  const [row] = await database.select().from(detailRequests).where(and(eq(detailRequests.tenant, tenant), eq(detailRequests.id, id)))
  const owner = row && (await findAccount(database, tenant, row.accountId))
  return owner && { ...shownOf(owner, row.detail, row), request: toRequest(row), owner, decision: await decisionOf(database, row) }
}

/** What was done to a detail at one time, which is one act. */
const actAt = (owner: Owner, detail: AskedDetail, at: SQLWrapper) =>
  and(eq(detailEvents.tenant, owner.tenant), eq(detailEvents.accountId, owner.id), eq(detailEvents.detail, detail), eq(detailEvents.doneAt, at))
/** When a request was decided, as the database has it. */
const timeOf = (database: Executor, { tenant, id }: Pick<RequestRow, 'tenant' | 'id'>) =>
  database.select({ at: detailRequests.decidedAt }).from(detailRequests).where(and(eq(detailRequests.tenant, tenant), eq(detailRequests.id, id)))

const decisionOf = async (database: Executor, row: RequestRow): Promise<Decided | null> => {
  const { tenant, detail, decidedAt, decidedBy, outcome } = row
  if (!decidedAt || !decidedBy || !outcome) return null
  const [said] = await database.select({ reason: detailEvents.reason }).from(detailEvents).where(and(actAt({ tenant, id: row.accountId }, detail, timeOf(database, row)), eq(detailEvents.act, outcome)))
  return { outcome, at: decidedAt, by: (await displayNamesOf(database, tenant, new Set([decidedBy]))).get(decidedBy) ?? null, reason: said?.reason ?? null }
}

const gone = () => new ApiError(404, 'NotFound', 'There is no such request. It may have been taken back.')
const stale = () => new ApiError(409, 'Conflict', 'This changed since you opened it. Look at it again before you decide.', { causes: [{ reason: 'DetailChanged' }] })
const answered = () => new ApiError(409, 'Conflict', 'This has been answered already, and not with that.', { causes: [{ reason: 'RequestDecided' }] })
const taken = () => new ApiError(409, 'Conflict', 'That username is taken. Give another.', { causes: [{ field: 'spec.username', reason: 'UsernameTaken' }] })
export const noUsername = () => new ApiError(404, 'NotFound', 'Nobody has that username now. Look at the name tag again.')
const ownAccount = () => new ApiError(403, 'Forbidden', 'This is your own. Somebody else has to do it.')

/** What was done to somebody's detail just now, for them to be told of. */
export interface Done {
  owner: Account
  detail: AskedDetail
  acts: DetailAct[]
}
/** And the request it was done about, as it is then. */
export interface Reviewed extends Done {
  review: Review
}

/** Keep what was done, for whose detail it is. */
const keepEvents = async (tx: Transaction, owner: Owner, detail: AskedDetail, doneBy: string, acts: readonly DetailAct[], reason?: string): Promise<void> => {
  for (const act of acts) {
    await tx.insert(detailEvents).values({ tenant: owner.tenant, id: randomUUID(), accountId: owner.id, detail, act, doneBy, reason: act === 'turned_down' || act === 'refused' || act === 'unlocked' ? reason : null })
  }
}

/** Lock a detail or unlock it, and say whether it was the other before. */
const setLock = async (tx: Transaction, owner: Account, detail: VerifiedDetail, lockedBy: string, lock: boolean): Promise<DetailAct[]> => {
  if (lock === Boolean(owner.locks[detail])) return []
  if (lock) await tx.insert(detailLocks).values({ tenant: owner.tenant, id: lockNameOf(owner, detail), accountId: owner.id, detail, lockedBy })
  else await tx.delete(detailLocks).where(and(eq(detailLocks.tenant, owner.tenant), eq(detailLocks.accountId, owner.id), eq(detailLocks.detail, detail)))
  return [lock ? 'locked' : 'unlocked']
}

/** How somebody checked a detail: `said` is which other way it was, in their words. */
export interface How {
  method: VerificationMethod
  said?: string
}

/** Have a detail read as somebody found that it should, and checked: nothing is left to be done where it is taken away. */
const settleAt = async (tx: Transaction, owner: Account, detail: VerifiedDetail, value: DetailValue | null, { method, said }: How, verifiedBy: string): Promise<void> => {
  if (digestOf(owner, detail, value) !== digestOf(owner, detail, valueOf(owner, detail))) await changeDetailOf(tx, owner.tenant, owner.id, detail, value)
  if (value !== null && !(await recordVerification(tx, owner.tenant, owner.id, { detail, method, said, verifiedBy, checked: value } as Checked))) throw stale()
}

/** What somebody says of what they were asked to check. */
export type Decision = { outcome: 'right'; how: How } | { outcome: 'wrong'; how: How; correction: DetailValue } | { outcome: 'given'; username: string } | { outcome: 'unsettled'; reason: string }

/**
 * Whether what somebody sends is, all of it, what they did in the act of that
 * time: its answer was lost on the way, say. By what is there: who did what
 * and why, how it was checked, whether it was locked with that, and that it
 * reads now as they would have it. Of what is gone there is only that.
 */
const isSame = async (
  tx: Transaction,
  owner: Account,
  detail: AskedDetail,
  me: string,
  at: SQLWrapper,
  sent: { came: readonly DetailAct[]; how?: How; value?: DetailValue | null; reason?: string; lock?: boolean }
): Promise<boolean> => {
  const then = await tx.select().from(detailEvents).where(actAt(owner, detail, at))
  const did = (act: DetailAct) => then.some((one) => one.act === act)
  if (!then.every(({ doneBy }) => doneBy === me) || !sent.came.some(did)) return false
  if (detail === 'username' && sent.came.includes('given')) return sent.value === valueOf(owner, detail)
  if (detail === 'username' || !sent.how) return then.some(({ reason }) => reason === sent.reason)
  const now = valueOf(owner, detail)
  if (now === null) return sent.value === undefined || sent.value === null
  const [checked] = await tx.select().from(verifications).where(and(eq(verifications.tenant, owner.tenant), eq(verifications.accountId, owner.id), eq(verifications.detail, detail)))
  const { method, said = null } = sent.how
  if (!isVerified(owner, detail) || checked?.verifiedBy !== me || checked.method !== method || checked.methodSaid !== said) return false
  if (sent.value !== undefined && digestOf(owner, detail, sent.value) !== digestOf(owner, detail, now)) return false
  // Left as it was, or as it was already, nothing was done to the lock.
  const locked = did('locked') ? true : did('unlocked') ? false : undefined
  return sent.lock === locked || (locked === undefined && sent.lock === Boolean(lockOn(owner, detail)))
}

/** What is put right is something else than what was looked at: or they would be told that it was, and nothing was. */
const refuseSame = (owner: Account, row: RequestRow, correction: DetailValue): void => {
  const { detail, kind } = row
  const at = `spec.correction.${isAddress(detail) ? 'address.streetAddress' : 'name'}`
  const is = digestOf(owner, detail, correction)
  if (kind === 'change' && is === digestOf(owner, detail, proposedIn(row))) throw invalid(at, 'That is what they ask for. If it is right, answer Right.')
  if (is !== digestOf(owner, detail, valueOf(owner, detail))) return
  throw invalid(at, kind === 'change' ? 'That is what is there already. To leave it so, answer TurnedDown, and why.' : 'That is what is there already. If it is right, answer Right.')
}

const came = ({ outcome }: Decision, kind: RequestRow['kind']): RequestOutcome => {
  if (outcome === 'given') return 'given'
  if (outcome === 'unsettled') return kind === 'change' ? 'refused' : 'turned_down'
  return outcome === 'wrong' ? 'corrected' : kind === 'change' ? 'accepted' : 'verified'
}

/** What came with a decision that says the same if it is sent again. */
const sentWith = (decision: Decision, lock: boolean | undefined) =>
  decision.outcome === 'unsettled'
    ? { reason: decision.reason }
    : decision.outcome === 'given'
      ? { value: decision.username }
      : { how: decision.how, value: decision.outcome === 'wrong' ? decision.correction : undefined, lock }

/**
 * Decide what was asked of a detail, and lock it or unlock it with that; or
 * give somebody a username. `version` is of what they were shown.
 */
export const decide = (
  database: Database,
  actor: Actor,
  { request, owner: { id: ownerId } }: Review,
  { version, decision, lock }: { version: string; decision: Decision; lock?: boolean }
): Promise<Reviewed> => {
  const { tenant, id: me } = actor.account
  if (ownerId === me) throw ownAccount()
  return standing(
    database,
    actor.account,
    by(actor),
    async (tx) => {
      const same = and(eq(detailRequests.tenant, tenant), eq(detailRequests.id, request.id))
      const [row] = await tx.select().from(detailRequests).where(same)
      const owner = row && (await findAccount(tx, tenant, row.accountId))
      if (!owner || owner.id !== ownerId) throw gone()
      const { detail, kind } = row
      const outcome = came(decision, kind)
      if (row.decidedAt) {
        if (row.outcome !== outcome || !(await isSame(tx, owner, detail, me, timeOf(tx, row), { came: [outcome], ...sentWith(decision, lock) }))) throw answered()
        return { owner, detail, acts: [], review: (await findReview(tx, tenant, row.id))! }
      }
      if (version !== versionOf(owner, detail, row)) throw stale()
      if (decision.outcome === 'wrong') refuseSame(owner, row, decision.correction)

      const acts: DetailAct[] = [outcome]
      if (decision.outcome === 'unsettled') {
        await keepEvents(tx, owner, detail, me, acts, decision.reason)
      } else if (detail === 'username') {
        if (decision.outcome !== 'given') throw invalid('spec.outcome', 'Give them a username, or say why not.')
        // Only where there is none by their name: nobody gives them another for the one they have.
        if (!canAskFor(owner)) throw stale()
        if (!(await giveUsernameTo(tx, owner, decision.username))) throw taken()
        await keepEvents(tx, owner, detail, me, acts)
      } else {
        if (decision.outcome === 'given') throw invalid('spec.outcome', 'That is for a username alone.')
        const value = decision.outcome === 'wrong' ? decision.correction : kind === 'change' ? proposedIn(row) : valueOf(owner, detail)
        await settleAt(tx, owner, detail, value, decision.how, me)
        // With nothing there any more there is nothing to keep as it was, but for a name: they go by the other then.
        const isGone = value === null && detail !== 'preferred_name'
        acts.push(...(await setLock(tx, owner, detail, me, isGone ? false : (lock ?? Boolean(owner.locks[detail])))))
        await keepEvents(tx, owner, detail, me, acts)
      }
      await tx.update(detailRequests).set({ ...NO_VALUE, decidedAt: sql`now()`, decidedBy: me, outcome }).where(same)
      const review = (await findReview(tx, tenant, row.id))!
      return { owner: review.owner, detail, acts, review }
    },
    [ownerId]
  )
}

/** Lock a detail that was asked about, while it is verified. `version` is of what they were shown. */
export const lockAt = (database: Database, actor: Actor, { request, owner: { id: ownerId } }: Review, version: string): Promise<Reviewed> => {
  const { tenant, id: me } = actor.account
  if (ownerId === me) throw ownAccount()
  return standing(
    database,
    actor.account,
    by(actor),
    async (tx) => {
      const [row] = await tx.select().from(detailRequests).where(and(eq(detailRequests.tenant, tenant), eq(detailRequests.id, request.id)))
      const owner = row && (await findAccount(tx, tenant, row.accountId))
      if (!owner || owner.id !== ownerId) throw gone()
      const { detail } = row
      if (detail === 'username') throw new ApiError(409, 'Conflict', 'A username is locked with the preferred name it is made of.')
      if (!owner.locks[detail]) {
        if (version !== versionOf(owner, detail, row)) throw stale()
        if (!owner.verified[detail]) throw new ApiError(409, 'Conflict', 'Only what is verified can be locked.')
      }
      const acts = await setLock(tx, owner, detail, me, true)
      await keepEvents(tx, owner, detail, me, acts)
      const review = (await findReview(tx, tenant, row.id))!
      return { owner: review.owner, detail, acts, review }
    },
    [ownerId]
  )
}

/**
 * Lock the name that somebody goes by, as it is on their name tag. `goesBy` is
 * what the tag has, so that no other is locked than whoever made it read; and
 * they have the username, or somebody else would be locked in their place.
 * Locked already, by a check, it is on their name tag now as well.
 */
export const lockForTag = (database: Database, actor: Actor, { id: ownerId }: Owner, { username, goesBy }: { username: string; goesBy: string | null }): Promise<Locked> => {
  const { tenant, id: me } = actor.account
  if (ownerId === me) throw ownAccount()
  return standing(
    database,
    actor.account,
    by(actor),
    async (tx) => {
      const owner = await findAccount(tx, tenant, ownerId)
      if (!owner || standingOf(owner).username !== username) throw noUsername()
      if (displayNameOf(owner) !== goesBy) throw stale()
      const detail = 'preferred_name'
      const acts = await setLock(tx, owner, detail, me, true)
      await tx.update(detailLocks).set({ onNameTag: true }).where(and(eq(detailLocks.tenant, tenant), eq(detailLocks.accountId, ownerId), eq(detailLocks.detail, detail)))
      await keepEvents(tx, owner, detail, me, acts)
      const { id, since, onNameTag } = (await locksOf(tx, owner))[detail]!
      return { id, detail, person: goesBy, lockedAt: since, onNameTag }
    },
    [ownerId]
  )
}

/** A lock by its own name, with whose it is. Whether whoever asks may lift it is for the caller to find out. */
export const findLock = async (database: Executor, tenant: string, id: string): Promise<(Omit<Lock, 'id'> & { owner: Account; detail: VerifiedDetail }) | undefined> => {
  const [row] = await database.select().from(detailLocks).where(and(eq(detailLocks.tenant, tenant), eq(detailLocks.id, id)))
  const owner = row && (await findAccount(database, tenant, row.accountId))
  return owner && { owner, detail: row.detail, since: row.lockedAt, onNameTag: row.onNameTag }
}

/**
 * Lift a lock, and say why to whose detail it is on. Whatever that reads now,
 * or whether there is anything of it, it is theirs to change again. `version`
 * is of the lock they were shown. Undefined where there is none any more.
 */
export const unlock = (database: Database, actor: Actor, id: string, { id: ownerId }: Owner, { version, reason }: { version: string; reason: string }): Promise<Done | undefined> => {
  const { tenant, id: me } = actor.account
  if (ownerId === me) throw ownAccount()
  return standing(
    database,
    actor.account,
    by(actor),
    async (tx) => {
      const found = await findLock(tx, tenant, id)
      if (!found || found.owner.id !== ownerId) return undefined
      const { owner, detail, since } = found
      if (version !== lockVersion(since)) throw stale()
      const acts = await setLock(tx, owner, detail, me, false)
      await keepEvents(tx, owner, detail, me, acts, reason)
      return { owner, detail, acts }
    },
    [ownerId]
  )
}

/** The last first; and of what was done together, the lock came after what was decided. */
const LAST_FIRST = [desc(detailEvents.doneAt), desc(inArray(detailEvents.act, ['locked', 'unlocked'])), desc(detailEvents.id)] as const

/** One detail of a record, with what was last found of it. Why it was turned down was said of a request, and is not in it. */
export type Recorded = Shown & { detail: VerifiedDetail; decision: Decided | null }

/** Those details of somebody's, each with who last checked it. */
const recorded = async (database: Executor, owner: Account, details: readonly VerifiedDetail[]): Promise<Recorded[]> => {
  const rows = await database
    .select()
    .from(detailEvents)
    .where(and(eq(detailEvents.tenant, owner.tenant), eq(detailEvents.accountId, owner.id), inArray(detailEvents.act, [...REQUEST_OUTCOMES])))
    .orderBy(...LAST_FIRST)
  const last = new Map(rows.toReversed().map((row) => [row.detail, row]))
  const names = await displayNamesOf(database, owner.tenant, new Set([...last.values()].map(({ doneBy }) => doneBy)))
  return details.map((detail) => {
    const row = last.get(detail)
    return { ...shownOf(owner, detail), decision: row ? { outcome: row.act as RequestOutcome, at: row.doneAt, by: names.get(row.doneBy) ?? null, reason: null } : null }
  })
}

/** Those of somebody's details, by the whole of their address: nothing for one there is no account of. */
export const recordAt = async (database: Executor, tenant: string, email: string, details: readonly VerifiedDetail[]): Promise<{ owner: Account; shown: Recorded[] } | undefined> => {
  const owner = await findAccountByEmail(database, tenant, email)
  return owner && { owner, shown: await recorded(database, owner, details) }
}

/**
 * Put a detail right that nobody asked about, or say that it is right as it
 * is, which is to send what is there. What waited to be checked is; a change
 * somebody asked for waits on, but for one to what it is now.
 */
export const putRight = (
  database: Database,
  actor: Actor,
  owner: Account,
  { detail, version, value, how, lock }: { detail: VerifiedDetail; version: string; value: DetailValue; how: How; lock?: boolean }
): Promise<Done & { shown: Recorded[] }> => {
  const { tenant, id: me } = actor.account
  if (owner.id === me) throw ownAccount()
  return standing(
    database,
    actor.account,
    by(actor),
    async (tx) => {
      const before = await findAccount(tx, tenant, owner.id)
      if (!before) throw stale()
      const same = digestOf(before, detail, value) === digestOf(before, detail, valueOf(before, detail))
      if (version !== versionOf(before, detail)) {
        const last = tx
          .select({ at: detailEvents.doneAt })
          .from(detailEvents)
          .where(and(eq(detailEvents.tenant, tenant), eq(detailEvents.accountId, before.id), eq(detailEvents.detail, detail), inArray(detailEvents.act, [...REQUEST_OUTCOMES])))
          .orderBy(desc(detailEvents.doneAt))
          .limit(1)
        if (await isSame(tx, before, detail, me, last, { came: ['verified', 'corrected'], how, value, lock })) return { owner: before, detail, acts: [], shown: await recorded(tx, before, [detail]) }
        throw stale()
      }
      await settleAt(tx, before, detail, value, how, me)
      const acts: DetailAct[] = [same ? 'verified' : 'corrected', ...(await setLock(tx, before, detail, me, lock ?? Boolean(before.locks[detail])))]
      await keepEvents(tx, before, detail, me, acts)
      const after = (await findAccount(tx, tenant, owner.id))!
      const [row] = await tx.select().from(detailRequests).where(and(ofOwner(after), eq(detailRequests.detail, detail), isNull(detailRequests.decidedAt)))
      if (row && (row.kind === 'check' || digestOf(after, detail, proposedIn(row)) === digestOf(after, detail, value))) {
        await tx
          .update(detailRequests)
          .set({ ...NO_VALUE, decidedAt: sql`now()`, decidedBy: me, outcome: acts[0] as RequestOutcome })
          .where(and(ofOwner(after), eq(detailRequests.id, row.id)))
      }
      return { owner: after, detail, acts, shown: await recorded(tx, after, [detail]) }
    },
    [owner.id]
  )
}

export interface DetailEvent {
  id: string
  detail: AskedDetail
  act: DetailAct
  at: Date
  /** The name whoever did it goes by now; null for somebody who has no account here any more. */
  by: string | null
  reason: string | null
  /** Of a check: which other way than the ones there are, in the words of whoever it was. */
  said: string | null
}

/** What others did to somebody's details, the last first. */
export const eventsOf = async (database: Executor, owner: Account): Promise<DetailEvent[]> => {
  const { tenant, id, accountId, detail, act, doneBy, reason, doneAt } = detailEvents
  const rows = await database
    .select({ id, detail, act, doneBy, reason, doneAt, said: verifications.methodSaid })
    .from(detailEvents)
    // The words are kept with that check, and gone with it: with the next one, say.
    .leftJoin(
      verifications,
      and(
        eq(verifications.tenant, tenant),
        eq(verifications.accountId, accountId),
        eq(verifications.detail, detail),
        eq(verifications.verifiedAt, doneAt),
        inArray(act, ['verified', 'corrected', 'accepted'])
      )
    )
    .where(and(eq(detailEvents.tenant, owner.tenant), eq(detailEvents.accountId, owner.id)))
    .orderBy(...LAST_FIRST)
  await stillTheirs(database, owner)
  const names = await displayNamesOf(database, owner.tenant, new Set(rows.map(({ doneBy }) => doneBy)))
  return rows.map(({ doneAt, doneBy, ...row }) => ({ ...row, at: doneAt, by: names.get(doneBy) ?? null }))
}
