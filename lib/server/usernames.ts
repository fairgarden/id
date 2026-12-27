import { and, eq, sql } from 'drizzle-orm'
import { displayNameOf, nameFrom, type PersonNames } from '@fairgarden/id/lib/display-name'
import { isReserved, looksOf, tellsLegalName, tellsMoreThan, usernameFrom } from '@fairgarden/id/lib/username'
import type { Executor, Transaction } from './db.ts'
import { accounts, usernames } from './schema.ts'
import { takeForGood } from './username-digests.ts'

/**
 * Who has which username.
 *
 * It is made of the name somebody goes by, and follows that when it changes;
 * nobody chooses their own (lib/username.ts). There is none for somebody who
 * has not started to join, which the service that keeps the membership says
 * (api-usernames.ts), nor a new one while their address is not proven: one is
 * for good, and anybody can make an account with somebody else's address.
 *
 * Two things never happen:
 *
 * - Somebody's legal name is in one without their yes. It is on a name tag
 *   and in an address, which is no place for a name that only a service they
 *   let have it knows. So with no preferred name there is none until they say
 *   so, and neither is there where a preferred name comes to the same, or
 *   where one that somebody gave them shows more of it than they do. The yes
 *   is to one username, for as long as it is the one in use.
 * - One that was somebody's is anybody else's, also once they have another,
 *   or no account (username-digests.ts).
 *
 * Whether a name is taken is said to nobody but who would have it, and only
 * so often: or it could be asked of every name there is.
 *
 * Where theirs is taken they have none until that is settled, and everything
 * else goes on. They can go by another name, or ask whoever checks details
 * here to give them one (checks.ts).
 *
 * Every username comes to be, changes and goes in `keep`, and nowhere else.
 */

/** One that somebody has or had. */
export interface Username {
  username: string
  /** For one that was given to them: which it is instead of, that was taken. */
  insteadOf: string | null
}

/** Whose it is, by what a username is made of and what became of that. */
export interface Named extends PersonNames {
  tenant: string
  id: string
  emailVerified: boolean
  /** Since when they are joining, or have joined: null for whoever has not started to. */
  joiningSince: Date | null
  /** The one in use, if it still is: `standingOf` says. */
  username: string | null
  usernameAgreed: boolean
  usernameTaken: string | null
  usernameTries: number
  usernameTriesSince: Date | null
  usernames: readonly Username[]
}

/** How many somebody can have by changing their name, or one person could have all the good ones. */
export const MOST_USERNAMES = 20
/** And how many names that turn out to be taken they can try in an hour, or they could find out who is here, and who was, by trying each. */
export const MOST_TRIES = 20
const TRIES_LAST = 60 * 60 * 1000

/**
 * Why somebody has none: they have not started to join, so there is nothing of
 * usernames for them; they have no name yet, their address is not proven, they
 * are to say whether it may show their legal name, it is taken, none can be
 * made of their name, they had too many, they tried too many and it is not
 * looked at until then, or it has not been, as that failed.
 */
export type WhyNone = 'NotJoining' | 'NoName' | 'Unproven' | 'LegalName' | 'Taken' | 'NotMade' | 'TooMany' | 'TooManyTries' | 'Unavailable'
/** The one somebody has, or why they have none, and which it would be. With an address not proven that is not looked up, and says nothing of whether it is taken; nor is it said where it would show their legal name, which they are asked about after. */
export type Standing = { username: string } | { username: null; why: Exclude<WhyNone, 'TooManyTries'>; would: string | null } | { username: null; why: 'TooManyTries'; would: string; until: Date }

export const usernamesOf = (database: Executor, { tenant, id }: Pick<Named, 'tenant' | 'id'>): Promise<Username[]> =>
  database
    .select({ username: usernames.username, insteadOf: usernames.insteadOf })
    .from(usernames)
    .where(and(eq(usernames.tenant, tenant), eq(usernames.accountId, id)))

/** Every one there is or was on a site, with whose it is. */
export const usernamesIn = (database: Executor, tenant: string): Promise<(Username & { accountId: string })[]> =>
  database
    .select({ accountId: usernames.accountId, username: usernames.username, insteadOf: usernames.insteadOf })
    .from(usernames)
    .where(eq(usernames.tenant, tenant))

const hasOwnName = ({ preferredName }: PersonNames): boolean => nameFrom(preferredName) !== null
const isTheirs = ({ usernames: had }: Named, username: string): boolean => had.some((one) => looksOf(one.username) === looksOf(username))

/** Until when it is not looked at whether this one is free for them, as they tried so many: null where it is, or where that is no question, as it is theirs. */
export const waitsUntil = (person: Named, username: string): Date | null => {
  const { usernameTries, usernameTriesSince } = person
  if (usernameTries < MOST_TRIES || usernameTriesSince === null || isTheirs(person, username)) return null
  const until = new Date(usernameTriesSince.getTime() + TRIES_LAST)
  return until > new Date() ? until : null
}

interface Would {
  /** What the name they go by now makes; null where it makes none. */
  made: string | null
  /** What one that is given to them is kept as being instead of: that or, where there is none, their preferred name, which has a space before it here as no username has. */
  instead: string | null
  /** Which they would have: that one, or the one they were given instead. */
  would: string | null
}
const wouldBe = (person: Named): Would => {
  const made = usernameFrom(displayNameOf(person) ?? '') ?? null
  const instead = made ?? (hasOwnName(person) ? ` ${nameFrom(person.preferredName)}` : null)
  const had = person.usernames.find((one) => one.username === made) ?? person.usernames.find((one) => one.insteadOf !== null && one.insteadOf === instead)
  return { made, instead, would: had?.username ?? made }
}

/** Whether a username shows somebody's legal name, or more of it than what they go by does: that is for them to say. */
const showsLegalName = (person: Named, username: string, made: string | null): boolean => {
  const legalName = nameFrom(person.legalName)
  if (legalName === null) return false
  const own = hasOwnName(person)
  return (!own && username === made) || tellsLegalName(username, legalName) || tellsMoreThan(username, legalName, own ? made : null)
}

/**
 * Which username somebody has, by what is kept and the name they go by now.
 * One that is kept for a name they no longer go by is none.
 */
export const standingOf = (person: Named): Standing => {
  if (person.joiningSince === null) return { username: null, why: 'NotJoining', would: null }
  if (displayNameOf(person) === null) return { username: null, why: 'NoName', would: null }
  const { made, would } = wouldBe(person)
  const shows = would !== null && showsLegalName(person, would, made)
  // One that is theirs stays so whatever becomes of their address.
  if (!person.emailVerified && !(would !== null && isTheirs(person, would))) return { username: null, why: 'Unproven', would: shows ? null : would }
  if (would === null) return { username: null, why: 'NotMade', would }
  // Beside a preferred name it was theirs already, so a legal name that comes to be the same takes nothing away.
  if (person.username === would && (!shows || person.usernameAgreed || hasOwnName(person))) return { username: would }
  if (person.usernameTaken === made && would === made) return { username: null, why: 'Taken', would }
  if (!isTheirs(person, would) && person.usernames.filter(({ insteadOf }) => insteadOf === null).length >= MOST_USERNAMES) return { username: null, why: 'TooMany', would }
  if (shows) return { username: null, why: 'LegalName', would }
  const until = waitsUntil(person, would)
  return until ? { username: null, why: 'TooManyTries', would, until } : { username: null, why: 'Unavailable', would }
}

/** Whether what is kept is what it comes to, so that there is nothing to be done about it. */
export const isSettled = (person: Named): boolean => {
  const standing = standingOf(person)
  return standing.username === person.username && !(standing.username === null && standing.why === 'Unavailable')
}

/**
 * Whether somebody who checks details here can be asked to give them one:
 * where there is none by their name, or it is not the one that they would
 * have. Not where all there is to do is for them to say something, nor before
 * they can have any.
 */
export const canAskFor = (person: Named): boolean => {
  if (!person.emailVerified) return false
  const standing = standingOf(person)
  if (standing.username !== null) return false
  if (standing.why === 'LegalName') return standing.would !== wouldBe(person).made
  return standing.why === 'Taken' || standing.why === 'TooMany' || (standing.why === 'NotMade' && hasOwnName(person))
}

interface Kept {
  username: string | null
  agreed?: boolean
  taken?: string | null
}
/** Keep what became of somebody's username: the one place where one comes to be, changes or goes. */
const keep = async (tx: Transaction, { tenant, id }: Pick<Named, 'tenant' | 'id'>, { username, agreed = false, taken = null }: Kept): Promise<void> => {
  await tx
    .update(accounts)
    .set({ username, usernameAgreedAt: agreed ? sql`clock_timestamp()` : null, usernameTaken: taken })
    .where(and(eq(accounts.tenant, tenant), eq(accounts.id, id)))
}
/** And the person as they are with that. */
const keepOf = async <Person extends Named>(tx: Transaction, person: Person, now: Kept): Promise<Person> => {
  await keep(tx, person, now)
  const { username, agreed = false, taken = null } = now
  return { ...person, username, usernameAgreed: agreed, usernameTaken: taken, usernames: await usernamesOf(tx, person) }
}

/** Have one be theirs, if it is nobody else's, and never was. By what was theirs or is somebody's now as well, whatever its digest says. */
const take = async (tx: Transaction, person: Named, username: string, insteadOf: string | null): Promise<boolean> => {
  const { tenant, id } = person
  if (!isTheirs(person, username) && (isReserved(username) || !(await takeForGood(tx, tenant, username)))) return false
  const theirs = await tx
    .insert(usernames)
    .values({ tenant, username, accountId: id, insteadOf })
    .onConflictDoUpdate({ target: [usernames.tenant, usernames.username], set: { insteadOf }, setWhere: eq(usernames.accountId, id) })
    .returning({ username: usernames.username })
  return theirs.length > 0
}

/** Keep that somebody tried a name that is taken, which begins an hour where none is running. */
export const countTry = async (tx: Transaction, { tenant, id }: Pick<Named, 'tenant' | 'id'>): Promise<void> => {
  const isNew = sql`(${accounts.usernameTriesSince} is null or ${accounts.usernameTriesSince} <= now() - interval '1 hour')`
  await tx
    .update(accounts)
    .set({
      usernameTries: sql`case when ${isNew} then 1 else ${accounts.usernameTries} + 1 end`,
      usernameTriesSince: sql`case when ${isNew} then now() else ${accounts.usernameTriesSince} end`,
    })
    .where(and(eq(accounts.tenant, tenant), eq(accounts.id, id)))
}

/**
 * Have somebody's username be what it comes to by the name they go by now,
 * with their account held. `agreesTo` is one they said may show their legal
 * name.
 */
export const settleUsername = async <Person extends Named>(tx: Transaction, person: Person, agreesTo?: string): Promise<Person> => {
  const standing = standingOf(person)
  if (standing.username !== null) return person
  const { why, would } = standing
  const agreed = why === 'LegalName' && agreesTo === would && waitsUntil(person, would) === null
  if (would !== null && (agreed || why === 'Unavailable')) {
    const given = person.usernames.find((one) => one.username === would)?.insteadOf ?? null
    if (await take(tx, person, would, given)) return keepOf(tx, person, { username: would, agreed })
    await countTry(tx, person)
    return keepOf(tx, person, { username: null, taken: would })
  }
  // One that is no longer right is not in use, and what was taken may be of another name.
  const taken = why === 'Taken' ? would : null
  return person.username === null && person.usernameTaken === taken ? person : keepOf(tx, person, { username: null, taken })
}

/**
 * Have somebody have this one instead of the one their name makes, for as long
 * as they go by that name, with their account held. Undefined where it is
 * somebody else's. Where it shows more of their legal name than they do, it is
 * kept for them, and in use once they say so.
 */
export const giveUsername = async <Person extends Named>(tx: Transaction, person: Person, username: string): Promise<Person | undefined> => {
  const { instead } = wouldBe(person)
  if (instead !== null) {
    // Another that was given instead of the same gives way: it stays theirs, and leads to them.
    const same = and(eq(usernames.tenant, person.tenant), eq(usernames.accountId, person.id), eq(usernames.insteadOf, instead))
    await tx.update(usernames).set({ insteadOf: null }).where(same)
  }
  return (await take(tx, person, username, instead)) ? settleUsername(tx, { ...person, usernames: await usernamesOf(tx, person) }) : undefined
}

/**
 * Somebody's account is somebody else's by now, and that whoever had it
 * started to join is not of them: it is said anew, or not. It had no username,
 * as its address was not proven until this; and should there be any all the
 * same, it is not theirs, and nobody has it from here on.
 */
export const passUsernameOn = async (tx: Transaction, owner: Pick<Named, 'tenant' | 'id'>): Promise<void> => {
  await keep(tx, owner, { username: null })
  await tx
    .update(accounts)
    .set({ joiningSince: null, usernameTries: 0, usernameTriesSince: null })
    .where(and(eq(accounts.tenant, owner.tenant), eq(accounts.id, owner.id)))
  await tx.delete(usernames).where(and(eq(usernames.tenant, owner.tenant), eq(usernames.accountId, owner.id)))
}
