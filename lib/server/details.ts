import { and, eq, inArray, isNotNull, isNull } from 'drizzle-orm'
import type { Executor, Transaction } from './db.ts'
import { ApiError } from './errors.ts'
import { contactUses, detailEvents, detailLocks, detailRequests, nameTags, VERIFIED_DETAILS, type VerifiedDetail } from './schema.ts'
import { digestOf, type Checkable } from './verifications.ts'

/**
 * What stands beside a detail somebody else can check: whether it is locked,
 * and what was asked of it. This is what `accounts.ts` goes by as an account
 * changes; what people do about it is in checks.ts.
 *
 * A locked detail is not changed by whose it is. What they would have it be is
 * asked for, and what is there stays, and is what every service gets, until
 * somebody accepts the other. A lock is about changing it alone: they can stop
 * sharing it whenever they like.
 *
 * All of it hangs on the account, and is read and written with that held.
 *
 * Loaded natively by the CLI as well, so it keeps to syntax Node can strip.
 */

interface Owner {
  tenant: string
  id: string
}

/** A lock: since when, what it is called where it is lifted, and whether it is there as the detail is on their name tag. */
export interface Lock {
  id: string
  since: Date
  onNameTag: boolean
}
/** Each detail that is locked. */
export type Locks = Partial<Record<VerifiedDetail, Lock>>

export const locksOf = async (database: Executor, { tenant, id }: Owner): Promise<Locks> => {
  const rows = await database
    .select({ detail: detailLocks.detail, id: detailLocks.id, since: detailLocks.lockedAt, onNameTag: detailLocks.onNameTag })
    .from(detailLocks)
    .where(and(eq(detailLocks.tenant, tenant), eq(detailLocks.accountId, id)))
  return Object.fromEntries(rows.map(({ detail, ...lock }) => [detail, lock]))
}

/** Which details read otherwise than they did. */
export const changedIn = (owner: Owner, before: Checkable, after: Checkable): VerifiedDetail[] =>
  VERIFIED_DETAILS.filter((detail) => digestOf(owner, detail, before[detail]) !== digestOf(owner, detail, after[detail]))

/** What the API calls each, in an account's `spec`. */
export const FIELDS: Record<VerifiedDetail, string> = {
  legal_name: 'legalName',
  preferred_name: 'preferredName',
  mailing_address: 'mailingAddress',
  residential_address: 'residentialAddress',
}

const SAID: Record<VerifiedDetail, string> = {
  legal_name: 'Your legal name',
  preferred_name: 'Your preferred name',
  mailing_address: 'Your mailing address',
  residential_address: 'Your residential address',
}

/** Refuse to change what is locked, whichever way it was to be changed, and say how to ask for it. */
export const refuseLocked = (locks: Locks, changed: readonly VerifiedDetail[]): void => {
  const causes = changed
    .filter((detail) => locks[detail])
    .map((detail) => ({
      field: `spec.${FIELDS[detail]}`,
      reason: 'DetailLocked',
      message: `${SAID[detail]} is locked. Ask for the change instead, with a DetailRequest: what is there stays until somebody accepts it.`,
    }))
  if (causes.length > 0) throw new ApiError(409, 'Conflict', causes[0].message, { kind: 'DetailRequest', causes })
}

const ofDetails = ({ tenant, id }: Owner, details: readonly VerifiedDetail[]) =>
  and(eq(detailRequests.tenant, tenant), eq(detailRequests.accountId, id), inArray(detailRequests.detail, [...details]))

/** Nothing of a value is left with a request. */
export const NO_VALUE = { name: null, streetAddress: null, locality: null, region: null, postalCode: null, country: null }

/**
 * Details were changed by whose they are, so what was asked of each is of how
 * it reads now: with nothing to check there is nothing asked, another they had
 * in mind before is not the one they put there, and what was said of it last
 * was of something else.
 */
export const followChange = async (tx: Transaction, owner: Owner, changed: readonly VerifiedDetail[], after: Checkable): Promise<void> => {
  if (changed.length === 0) return
  await tx.delete(detailRequests).where(and(ofDetails(owner, changed), isNotNull(detailRequests.decidedAt)))
  const gone = changed.filter((detail) => digestOf(owner, detail, after[detail]) === undefined)
  if (gone.length > 0) await tx.delete(detailRequests).where(ofDetails(owner, gone))
  await tx
    .update(detailRequests)
    .set({ kind: 'check', ...NO_VALUE })
    .where(and(ofDetails(owner, changed), isNull(detailRequests.decidedAt)))
}

/**
 * A username is asked for while there is none by the name somebody goes by.
 * Once there is, or another way on, nothing is asked any more; and what was
 * answered was of the name they had then.
 */
export const followUsername = async (tx: Transaction, { tenant, id }: Owner, { asksOn, renamed }: { asksOn: boolean; renamed: boolean }): Promise<void> => {
  if (asksOn && !renamed) return
  const own = and(eq(detailRequests.tenant, tenant), eq(detailRequests.accountId, id), eq(detailRequests.detail, 'username'))
  if (!asksOn) await tx.delete(detailRequests).where(and(own, isNull(detailRequests.decidedAt)))
  if (renamed) await tx.delete(detailRequests).where(and(own, isNotNull(detailRequests.decidedAt)))
}

/**
 * An account passed to whoever proved its address. What was asked was by
 * whoever had it until now, and the reasons that were given were given to them.
 * What is locked stays so: or proving an address would be a way to have it
 * unlocked. Their name tags have their name on them, so nothing is left of
 * those, nor of which services wrote to them.
 */
export const passDetailsOn = async (tx: Transaction, { tenant, id }: Owner): Promise<void> => {
  await tx.delete(detailRequests).where(and(eq(detailRequests.tenant, tenant), eq(detailRequests.accountId, id)))
  await tx
    .update(detailEvents)
    .set({ reason: null })
    .where(and(eq(detailEvents.tenant, tenant), eq(detailEvents.accountId, id), isNotNull(detailEvents.reason)))
  await tx.delete(nameTags).where(and(eq(nameTags.tenant, tenant), eq(nameTags.accountId, id)))
  await tx.delete(contactUses).where(and(eq(contactUses.tenant, tenant), eq(contactUses.accountId, id)))
}
