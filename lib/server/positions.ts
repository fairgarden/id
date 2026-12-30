import { createHash, randomUUID } from 'node:crypto'
import { and, asc, eq, gt, inArray, isNotNull, isNull, lte, or, sql, type SQL } from 'drizzle-orm'
import { alias, type PgInsertValue } from 'drizzle-orm/pg-core'
import { today } from '@fairgarden/id/lib/day'
import type { Executor, Transaction } from './db.ts'
import { ApiError } from './errors.ts'
import { sameHolder } from './passing.ts'
import { accounts, electionLeavers, electionResults, positionHolders, positionsHeld, positionSites, positionsWaiting, type Keeps, type LeftOffice, type TookOffice } from './schema.ts'
import { positionsChanged } from './signals.ts'

/**
 * Who holds which position in the organization, who held it before, and how
 * each came to it and left it.
 *
 * There are three ways to one. A meeting elects somebody, and the service that
 * keeps the meetings says so (`tellResult`). Before an organization uses that,
 * and for a position nobody is elected to, whoever may writes it down here
 * (position-keeping.ts). And what the service that keeps the membership had
 * before any of this is handed over once (`takeFounding`).
 *
 * What meetings decided is kept as they said it, and who holds a position is
 * worked out from all of it, in the order the meetings were held. So a result
 * that comes late, or one that is corrected after another, leaves things as if
 * it had been right from the start. What was done by hand is never undone, but
 * for what had yet to begin or to end as a meeting decided otherwise, and where
 * a meeting elected the very same person.
 *
 * Every change of who holds what is made under one lock for the site
 * (`changing`), which is taken before any account is held. Whoever proves an
 * address shares it (`proving`), as a position may wait for that.
 */

/** A position, by the name the documents have for it, and what it is called. */
export interface Position {
  id: string
  title: string
}

/** Where a meeting decided it. */
export interface Meeting {
  /** Whose it was: `membership`, or `committee:tools`. */
  body: string
  name: string
  /** Which day it was held. */
  heldOn: string
  /** Where its minutes are. */
  url: string
}

/** What a meeting decided of a position. */
export interface Result {
  uid: string
  revision: number
  position: Position
  /** Whether the organization's documents have one hold it at a time. */
  oneSeat: boolean
  meeting: Meeting
  takes: { account: string; how: 'elected' | 'filled'; from: string; until: string | null }[]
  leaves: { account: string; how: LeftOffice }[]
}

/** Somebody who holds a position, or did. */
export interface Held {
  id: string
  position: Position
  /** Null for somebody who has no account here any more. */
  account: string | null
  /** Null where nobody said since when. */
  from: string | null
  until: string | null
  how: TookOffice
  meeting: Meeting | null
  /** The account of whoever wrote it down here. */
  givenBy: string | null
  givenAt: Date
  left: { on: string; how: LeftOffice; meeting: Meeting | null; by: string | null; at: Date } | null
  /** When a correction said that this never was. */
  takenBackAt: Date | null
  /** What they were seen to be let do by it, as a member in good standing. */
  keeps: Keeps | null
  /** Whether a meeting elected them to it for a time that was over as that was told: they never had it by that. */
  isHistory: boolean
}

/**
 * Today, for a position: a day has begun as soon as it has anywhere. So
 * whoever is elected at a meeting holds the position when it is over, wherever
 * that is, and one who follows another does so at the very moment that one
 * leaves.
 */
const TODAY = sql`(now() at time zone 'utc' + interval '14 hours')::date`
/** The day to write down for something that is so from now on: never one that has yet to begin for whoever reads it. */
const SINCE = sql`(now() at time zone 'utc' - interval '12 hours')::date`

/** Whether somebody holds it now, as far as the days go. Whose it is says `positionHolders`. */
const isNow = and(isNull(positionsHeld.takenBackAt), or(isNull(positionsHeld.startsOn), lte(positionsHeld.startsOn, TODAY)), or(isNull(positionsHeld.leftOn), gt(positionsHeld.leftOn, TODAY)))
/** Whether somebody holds it now, or is to from a day that has yet to come: not one that was over before it began. */
const isOpen = and(
  isNull(positionsHeld.takenBackAt),
  or(isNull(positionsHeld.leftOn), and(gt(positionsHeld.leftOn, TODAY), or(isNull(positionsHeld.startsOn), gt(positionsHeld.leftOn, positionsHeld.startsOn))))
)

const began = alias(electionResults, 'began')
const ended = alias(electionResults, 'ended')

/** The day it was at some moment, for something that is so from then on: as `SINCE` has it. */
const dayOf = (at: Date): string => new Date(at.getTime() - 12 * 60 * 60 * 1000).toISOString().slice(0, 10)
/** Whether what a meeting elected somebody for was over, wherever that was, as it was first told. That is written down, and gives nobody anything. */
const isOfThePast = ({ endsOn }: Pick<typeof positionsHeld.$inferSelect, 'endsOn'>, by: typeof electionResults.$inferSelect | null | undefined): boolean => Boolean(by && endsOn !== null && endsOn < dayOf(by.toldAt))

const meetingIn = (row: typeof electionResults.$inferSelect | null): Meeting | null => row && { body: row.body, name: row.meeting, heldOn: row.heldOn, url: row.url }

const read = async (database: Executor, tenant: string, which: SQL | undefined): Promise<Held[]> => {
  const rows = await database
    .select({ held: positionsHeld, accountId: accounts.id, passedOnAt: accounts.passedOnAt, began, ended })
    .from(positionsHeld)
    .leftJoin(positionHolders, and(eq(positionHolders.tenant, positionsHeld.tenant), eq(positionHolders.heldId, positionsHeld.id)))
    .leftJoin(accounts, and(eq(accounts.tenant, positionHolders.tenant), eq(accounts.id, positionHolders.accountId)))
    .leftJoin(began, and(eq(began.tenant, positionsHeld.tenant), eq(began.uid, positionsHeld.resultUid)))
    .leftJoin(ended, and(eq(ended.tenant, positionsHeld.tenant), eq(ended.uid, positionsHeld.leftResultUid)))
    .where(and(eq(positionsHeld.tenant, tenant), which))
    .orderBy(sql`${positionsHeld.startsOn} nulls first`, asc(positionsHeld.givenAt), asc(positionsHeld.id))
  return rows.map(({ held, accountId, passedOnAt, began, ended }) => ({
    id: held.id,
    position: { id: held.position, title: held.title },
    account: accountId !== null && sameHolder(tenant, accountId, passedOnAt) ? accountId : null,
    from: held.startsOn,
    until: held.endsOn,
    how: held.how,
    meeting: meetingIn(began),
    givenBy: held.givenBy,
    givenAt: held.givenAt,
    left: held.leftOn === null ? null : { on: held.leftOn, how: held.leftHow!, meeting: meetingIn(ended), by: held.endedBy, at: held.endedAt! },
    takenBackAt: held.takenBackAt,
    keeps: held.keeps,
    isHistory: isOfThePast(held, began),
  }))
}

/** Until when somebody has it: where that is settled, the day it is over on, and not the one it was given until. */
export const untilOf = ({ until, left }: Held): string | null => left?.on ?? until

/** Held by somebody. */
export type HeldBy = Held & { account: string }
const bySomebody = (held: Held): held is HeldBy => held.account !== null

/** Who holds which position now: everybody, or these people, or who holds this one. */
export const holdersNow = async (database: Executor, tenant: string, { accounts: whose, position }: { accounts?: readonly string[]; position?: string } = {}): Promise<HeldBy[]> => {
  if (whose?.length === 0) return []
  const which = and(isNow, position === undefined ? undefined : eq(positionsHeld.position, position), whose && inArray(positionHolders.accountId, [...whose]))
  return (await read(database, tenant, which)).filter(bySomebody)
}

/** The same, with whoever is to hold one from a day that has yet to come. */
export const holdersToCome = async (database: Executor, tenant: string, position?: string): Promise<HeldBy[]> =>
  (await read(database, tenant, and(isOpen, position === undefined ? undefined : eq(positionsHeld.position, position)))).filter(bySomebody)

/** Whoever held a position, and does: the last first, with what a correction took back. */
export const historyOf = async (database: Executor, tenant: string, position: string): Promise<Held[]> => (await read(database, tenant, eq(positionsHeld.position, position))).reverse()

/** A time that somebody holds a position, or did, or is to: from which day on, and from which day on no more. */
export interface Term {
  /** Null for somebody who has no account here any more. */
  account: string | null
  position: Position
  from: string | null
  over: string | null
  /** What it is known by, where it is one that is written down. */
  id?: string
  /** What they were seen to be let do by it. */
  keeps?: Keeps | null
}
/** Each there ever was or is to be: without what a correction took back, and without whoever never began, unless it was seen what they were let do. */
export const termsIn = async (database: Executor, tenant: string): Promise<Term[]> => {
  const hasBegun = or(isNull(positionsHeld.leftOn), isNull(positionsHeld.startsOn), gt(positionsHeld.leftOn, positionsHeld.startsOn))
  const isOne = and(isNull(positionsHeld.takenBackAt), or(hasBegun, isNotNull(positionsHeld.keeps)))
  return (await read(database, tenant, isOne)).map(({ id, account, position, from, left, keeps }) => ({ id, account, position, from, over: left?.on ?? null, keeps }))
}
/** Keep what somebody was seen to be let do by what they hold. */
export const keepWhat = async (database: Executor, tenant: string, keeps: Keeps, ids: readonly string[]): Promise<void> => {
  if (ids.length > 0) await database.update(positionsHeld).set({ keeps }).where(and(eq(positionsHeld.tenant, tenant), inArray(positionsHeld.id, [...ids])))
}

/** Which positions meetings elected somebody to, by what is still so of their results. */
export const electedTo = async (database: Executor, tenant: string): Promise<Set<string>> => {
  const isSo = and(eq(positionsHeld.tenant, tenant), isNotNull(positionsHeld.resultUid), isNull(positionsHeld.takenBackAt))
  return new Set((await database.selectDistinct({ position: positionsHeld.position }).from(positionsHeld).where(isSo)).map(({ position }) => position))
}

/** Every position that was ever held here, as it was called last. */
export const positionsKept = async (database: Executor, tenant: string): Promise<Position[]> => {
  const rows = await database
    .selectDistinctOn([positionsHeld.position], { id: positionsHeld.position, title: positionsHeld.title })
    .from(positionsHeld)
    .where(and(eq(positionsHeld.tenant, tenant), isNull(positionsHeld.takenBackAt)))
    .orderBy(asc(positionsHeld.position), sql`${positionsHeld.givenAt} desc`)
  return rows
}

/**
 * What somebody holds now, for a token that says so. It waits for whoever
 * changes that at the moment: a token made meanwhile would say what was true
 * before, and count as newer than what the services are told of the change.
 */
export const holdsNow = async (database: Executor, tenant: string, accountId: string): Promise<HeldBy[]> =>
  database.transaction(async (tx) => {
    await tx.select({ id: accounts.id }).from(accounts).where(and(eq(accounts.tenant, tenant), eq(accounts.id, accountId))).for('key share')
    return holdersNow(tx, tenant, { accounts: [accountId] })
  })

/**
 * What tells one state of a site's positions from another, or of one of them:
 * who holds what, who is to, whom it waits for, and whether meetings say.
 * Whoever decides something by what they were shown says which that was.
 */
export const versionOf = async (database: Executor, tenant: string, position?: string): Promise<string> => {
  const [open, waiting, { meetingsSince }] = [
    await holdersToCome(database, tenant, position),
    await waitingAt(database, tenant, position),
    await positionSiteOf(database, tenant),
  ]
  const said = [open.map(({ id, account, from, until, left }) => [id, account, from, until, left?.on]), waiting.map(({ id }) => id), meetingsSince !== null]
  return createHash('sha256').update(JSON.stringify(said)).digest('base64url').slice(0, 16)
}

export interface PositionSite {
  /** When what the service that keeps the membership had of this was handed over. */
  foundedAt: Date | null
  /** Since when meetings say who is elected. */
  meetingsSince: Date | null
}
export const positionSiteOf = async (database: Executor, tenant: string): Promise<PositionSite> => {
  const [row] = await database.select().from(positionSites).where(eq(positionSites.tenant, tenant))
  return { foundedAt: row?.foundedAt ?? null, meetingsSince: row?.meetingsSince ?? null }
}
const setSite = async (tx: Transaction, tenant: string, set: Partial<PositionSite>): Promise<void> => {
  await tx.insert(positionSites).values({ tenant, ...set }).onConflictDoUpdate({ target: positionSites.tenant, set })
}

/** Whoever runs the site said that its meetings are not kept in a service of it any more: elected positions are written down here again, until the next result comes. */
export const withoutMeetings = (tx: Transaction, tenant: string): Promise<void> => setSite(tx, tenant, { meetingsSince: null })

const lockOf = (tenant: string) => sql`hashtextextended(${`fg-id positions ${tenant}`}, 0)`
/** Hold everything about positions on a site until a transaction ends. Before any account is, or two would wait for each other. */
export const changing = async (tx: Transaction, tenant: string): Promise<void> => {
  await tx.execute(sql`select pg_advisory_xact_lock(${lockOf(tenant)})`)
}
/**
 * The same for whoever proves an address, which any number do at once: nobody
 * changes positions meanwhile. So what is handed over for that address either
 * waits by the time that this looks for it, or finds it proven. Before their
 * account is held as well.
 */
export const proving = async (tx: Transaction, tenant: string): Promise<void> => {
  await tx.execute(sql`select pg_advisory_xact_lock_shared(${lockOf(tenant)})`)
}

/** Hold these accounts, and say which of them there are: all at once, by their IDs. */
const hold = async (tx: Transaction, tenant: string, ids: Iterable<string>): Promise<Set<string>> => {
  const all = [...new Set(ids)]
  if (all.length === 0) return new Set()
  const rows = await tx
    .select({ id: accounts.id })
    .from(accounts)
    .where(and(eq(accounts.tenant, tenant), inArray(accounts.id, all)))
    .orderBy(asc(accounts.id))
    .for('update')
  return new Set(rows.map(({ id }) => id))
}

/** What a position goes by from here on, where that is another name. */
type Names = (id: string) => string
/** What some people hold: which positions, and with everything about them, to tell one change from another. */
const standOf = async (tx: Transaction, tenant: string, whose: readonly string[], nameOf: Names) => {
  const all = whose.length === 0 ? [] : await read(tx, tenant, and(isOpen, inArray(positionHolders.accountId, [...whose])))
  const now = new Set((await holdersNow(tx, tenant, { accounts: whose })).map(({ id }) => id))
  return new Map(
    whose.map((account) => {
      const own = all.filter((held) => held.account === account)
      const said = (some: Held[], of: (held: Held) => unknown) => JSON.stringify(some.map(of).map((one) => JSON.stringify(one)).sort())
      return [account, { which: JSON.stringify([...new Set(own.filter(({ id }) => now.has(id)).map(({ position }) => nameOf(position.id)))].sort()), all: said(own, ({ position, from, until, left }) => [position, from, until, left?.on ?? null]) }]
    })
  )
}

/**
 * Change who holds what, and have it told: to the service that keeps the
 * membership whatever changed for somebody, and to the others only where they
 * hold other positions now than before. `whose` are held by then. That one goes
 * by another name (`nameOf`) makes it no other position.
 */
const telling = async <T>(tx: Transaction, tenant: string, whose: readonly string[], act: () => Promise<T>, nameOf: Names = (id) => id): Promise<T> => {
  const before = await standOf(tx, tenant, whose, nameOf)
  const result = await act()
  const after = await standOf(tx, tenant, whose, nameOf)
  const changed = whose.filter((account) => before.get(account)!.all !== after.get(account)!.all)
  await positionsChanged(tx, tenant, changed.map((id) => ({ id, holdsOthers: before.get(id)!.which !== after.get(id)!.which })))
  return result
}

/** The next day on which what a row says becomes true, where that is not yet. */
const tellOn = sql`case
  when ${positionsHeld.takenBackAt} is not null or ${positionsHeld.leftOn} <= ${positionsHeld.startsOn} then null
  when ${positionsHeld.startsOn} > ${TODAY} then ${positionsHeld.startsOn}
  when ${positionsHeld.leftOn} > ${TODAY} then ${positionsHeld.leftOn} end`
const markToTell = async (tx: Transaction, tenant: string, which: SQL | undefined): Promise<void> => {
  await tx.update(positionsHeld).set({ tellOn }).where(and(eq(positionsHeld.tenant, tenant), which))
}

type NewHeld = Omit<PgInsertValue<typeof positionsHeld>, 'tenant' | 'id' | 'position' | 'title'>
/** Write down that somebody has a position; or that somebody had it, and not who, where nobody has it by that now. */
const add = async (tx: Transaction, tenant: string, account: string | null, position: Position, held: NewHeld): Promise<string> => {
  const id = randomUUID()
  await tx.insert(positionsHeld).values({ tenant, id, position: position.id, title: position.title, ...held })
  if (account !== null) await tx.insert(positionHolders).values({ tenant, heldId: id, accountId: account })
  await markToTell(tx, tenant, eq(positionsHeld.id, id))
  return id
}

/** Give somebody a position by hand. */
export const give = async (tx: Transaction, tenant: string, { account, position, from, until, by }: { account: string; position: Position; from: string | null; until: string | null; by: string | null }): Promise<string> => {
  await hold(tx, tenant, [account])
  return telling(tx, tenant, [account], () => add(tx, tenant, account, position, { how: 'given', startsOn: from ?? SINCE, endsOn: until, givenBy: by }))
}

const NOT_SETTLED = { settledOn: null, settledHow: null, settledBy: null, settledAt: null }
/** Have what somebody holds be over from a day on, by hand; and which day the one after them begins, where nobody said. One that has yet to begin never did. */
const leave = async (tx: Transaction, tenant: string, { id, how, by, on = null }: { id: string; how: LeftOffice; by: string | null; on?: string | null }): Promise<string> => {
  const [{ left, begun }] = await tx
    .update(positionsHeld)
    .set({ leftOn: sql`greatest(${on === null ? SINCE : sql`${on}::date`}, ${positionsHeld.startsOn})`, leftHow: how, leftResultUid: null, endedBy: by, endedAt: sql`now()`, ...NOT_SETTLED })
    .where(and(eq(positionsHeld.tenant, tenant), eq(positionsHeld.id, id)))
    .returning({ left: positionsHeld.leftOn, begun: sql<boolean>`${positionsHeld.startsOn} is null or ${positionsHeld.startsOn} <= ${TODAY}` })
  await markToTell(tx, tenant, eq(positionsHeld.id, id))
  return begun ? left! : (await tx.select({ since: sql<string>`${SINCE}::text` }).from(sql`(select 1) as today`))[0].since
}

const openBy = async (tx: Transaction, tenant: string, id: string): Promise<HeldBy | undefined> => (await read(tx, tenant, and(eq(positionsHeld.id, id), isOpen))).filter(bySomebody)[0]

/** End what somebody holds, by hand, from today on. False where it is over already. */
export const end = async (tx: Transaction, tenant: string, { id, how, by }: { id: string; how: LeftOffice; by: string | null }): Promise<boolean> => {
  const held = await openBy(tx, tenant, id)
  if (!held) return false
  await hold(tx, tenant, [held.account])
  await telling(tx, tenant, [held.account], () => leave(tx, tenant, { id, how, by }))
  return true
}

/**
 * Give somebody a position in place of whoever holds it by `id`: their term is
 * over on the very day that the next one begins. It is written down as the two
 * that it is, and told once. False where theirs is over already.
 */
export const handOver = async (
  tx: Transaction,
  tenant: string,
  { id, account, position, from, until, by }: { id: string; account: string; position: Position; from: string | null; until: string | null; by: string | null }
): Promise<boolean> => {
  const held = await openBy(tx, tenant, id)
  if (!held) return false
  const both = [...new Set([held.account, account])]
  await hold(tx, tenant, both)
  await telling(tx, tenant, both, async () => {
    const day = await leave(tx, tenant, { id, how: 'term_over', by, on: from })
    await add(tx, tenant, account, position, { how: 'given', startsOn: from ?? day, endsOn: until, givenBy: by })
  })
  return true
}

/** That somebody's time with a position is over from a day on, as it was written down here. */
interface ByHand {
  on: string
  how: LeftOffice
  by: string | null
  at: Date
}
type Row = typeof positionsHeld.$inferSelect & { account: string | null; byHand: ByHand | null }
type ResultRow = typeof electionResults.$inferSelect

/** How it ended by hand, or was to where a result has it over sooner. */
const byHandOf = ({ leftOn, leftHow, leftResultUid, endedBy, endedAt, settledOn, settledHow, settledBy, settledAt }: typeof positionsHeld.$inferSelect): ByHand | null =>
  leftOn !== null && leftResultUid === null
    ? { on: leftOn, how: leftHow!, by: endedBy, at: endedAt! }
    : settledOn !== null
      ? { on: settledOn, how: settledHow!, by: settledBy, at: settledAt! }
      : null

const later = (one: string | null, other: string): string => (one !== null && one > other ? one : other)
/** The day it was when a result was first told, as `TODAY` has it. */
const dayTold = ({ toldAt }: ResultRow): string => today(toldAt)
/** Whether somebody was yet to begin as a result was first told. */
const isToBegin = ({ startsOn }: Pick<Row, 'startsOn'>, result: ResultRow): boolean => startsOn !== null && startsOn > dayTold(result)
/** Whether something was written down here by the day of a meeting, wherever that was: what came later the meeting could not mean. */
const isByMeeting = (writtenAt: Date, heldOn: string): boolean => dayOf(writtenAt) <= heldOn
const nextDay = (day: string): string => new Date(Date.parse(day) + 24 * 60 * 60 * 1000).toISOString().slice(0, 10)

/** From which day on a position isn't somebody's any more, how, and by which result. */
type Over = Map<string, { on: string; how: LeftOffice; uid: string }>

/**
 * Who left a position by which result, worked out from all of them in the
 * order the meetings were held: whom each had leave, and whoever it had take
 * it again, whose time before is over with that. With one seat, also whoever
 * was to have it by hand from a day that had yet to come. What was given by
 * hand after the day of a meeting, for a day after it, is nothing that it
 * meant, whosever that is. What somebody ended by hand stays as it is, unless
 * that day had yet to come as well and the meeting had it end sooner.
 */
const leavers = (rows: readonly Row[], results: readonly ResultRow[], said: ReadonlyMap<string, readonly (typeof electionLeavers.$inferSelect)[]>): Over => {
  const over: Over = new Map()
  const place = new Map(results.map(({ uid }, at) => [uid, at]))
  const resultOf = ({ resultUid }: Row): ResultRow | undefined => (resultUid === null ? undefined : results[place.get(resultUid)!])
  const isHistory = (row: Row): boolean => isOfThePast(row, resultOf(row))
  const isBefore = (row: Row, at: number): boolean => {
    if (row.resultUid !== null) return place.get(row.resultUid)! < at
    // By hand, and here by then. It is meant also where it was written down after the meeting, as minutes are told late, but had begun by its day.
    const { toldAt, heldOn } = results[at]
    return row.givenAt <= toldAt && (row.startsOn === null || row.startsOn <= heldOn || isByMeeting(row.givenAt, heldOn))
  }
  for (const [at, result] of results.entries()) {
    const { uid, heldOn, oneSeat } = result
    const isHeld = (row: Row) => row.takenBackAt === null && !over.has(row.id) && (row.byHand === null || row.byHand.on > later(row.startsOn, dayTold(result)))
    const have = (row: Row, day: string, how: LeftOffice) => {
      const on = later(row.startsOn, day)
      if (row.byHand === null || row.byHand.on > on) over.set(row.id, { on, how, uid })
    }
    const takes = rows.filter((row) => row.takenBackAt === null && row.resultUid === uid)
    const left = said.get(uid) ?? []
    // A term is over as the next one begins.
    const begins = takes.map(({ startsOn }) => startsOn!).sort()[0]
    for (const { accountId, how } of left) {
      const day = how === 'term_over' && begins !== undefined ? begins : heldOn
      const own = rows.filter((row) => row.account === accountId && isHeld(row) && isBefore(row, at))
      // A correction since says that it was somebody else all along: then that one's time is what was over.
      const instead = () => {
        const mistaken = rows.find((row) => row.takenBackAt !== null && row.account === accountId && row.resultUid !== null && isBefore(row, at))
        return rows.filter((row) => mistaken && row.resultUid === mistaken.resultUid && row.account !== accountId && isHeld(row) && row.givenAt > result.toldAt && !left.some((one) => one.accountId === row.account)).slice(0, 1)
      }
      for (const row of own.length > 0 ? own : instead()) have(row, day, how)
    }
    // Elected again: what they have by hand is below. A time that is past takes nothing from them that they have.
    for (const next of takes) {
      for (const row of rows.filter((row) => row.account !== null && row.account === next.account && row.resultUid !== null && isHeld(row) && isBefore(row, at) && (isHistory(row) || !isHistory(next)))) have(row, next.startsOn!, 'term_over')
    }
    if (!oneSeat || begins === undefined) continue
    for (const row of rows.filter((row) => row.resultUid === null && isToBegin(row, result) && isHeld(row) && isBefore(row, at))) {
      have(row, row.startsOn!, 'term_over')
      // Whoever they were to follow goes on until somebody does.
      const before = rows.find(({ id, byHand }) => !over.has(id) && byHand?.how === 'term_over' && byHand.on === row.startsOn && byHand.on < begins)
      if (before) over.set(before.id, { on: begins, how: 'term_over', uid })
    }
  }
  for (const row of rows) {
    const by = resultOf(row)
    const on = over.get(row.id)?.on ?? row.byHand?.on
    if (by && isHistory(row) && (on === undefined || on > dayTold(by))) over.set(row.id, { on: nextDay(row.endsOn!), how: 'term_over', uid: by.uid })
  }
  haveOnce(rows, over, resultOf)
  return over
}

/**
 * Somebody who has a position by hand and is elected to it is there once: the
 * elected term takes the place of the other from the day that both are so. Not
 * where it was over by the day that the other was written down, which is of
 * the time after it; nor of what somebody had ended by then.
 */
const haveOnce = (rows: readonly Row[], over: Over, resultOf: (row: Row) => ResultRow | undefined): void => {
  for (const next of rows) {
    const by = resultOf(next)
    if (!by || next.takenBackAt !== null || isOfThePast(next, by)) continue
    for (const row of rows) {
      if (row.resultUid !== null || row.account === null || row.account !== next.account) continue
      const [on, ends] = [later(row.startsOn, next.startsOn!), over.get(next.id)?.on ?? next.byHand?.on]
      if ((ends !== undefined && ends <= later(on, today(row.givenAt))) || (row.byHand && (row.byHand.on <= on || row.byHand.on <= dayTold(by)))) continue
      if (on < (over.get(row.id)?.on ?? '9999')) over.set(row.id, { on, how: 'term_over', uid: by.uid })
    }
  }
}

/** Everything about a position as it was ever written down, and what the meetings said of it. */
const settlePosition = async (tx: Transaction, tenant: string, position: string): Promise<void> => {
  const rows = (
    await tx
      .select({ held: positionsHeld, account: positionHolders.accountId })
      .from(positionsHeld)
      .leftJoin(positionHolders, and(eq(positionHolders.tenant, positionsHeld.tenant), eq(positionHolders.heldId, positionsHeld.id)))
      .where(and(eq(positionsHeld.tenant, tenant), eq(positionsHeld.position, position)))
      .orderBy(asc(positionsHeld.givenAt), asc(positionsHeld.id))
  ).map(({ held, account }): Row => ({ ...held, account, byHand: byHandOf(held) }))
  const results = await tx
    .select()
    .from(electionResults)
    .where(and(eq(electionResults.tenant, tenant), eq(electionResults.position, position)))
    .orderBy(asc(electionResults.heldOn), asc(electionResults.toldAt), asc(electionResults.uid))
  const said = results.length === 0 ? [] : await tx.select().from(electionLeavers).where(and(eq(electionLeavers.tenant, tenant), inArray(electionLeavers.uid, results.map(({ uid }) => uid))))
  const over = leavers(rows, results, Map.groupBy(said, ({ uid }) => uid))
  for (const row of rows) {
    const { byHand } = row
    const now = over.get(row.id)
    const [on, how, uid] = [now?.on ?? byHand?.on ?? null, now?.how ?? byHand?.how ?? null, now?.uid ?? null]
    // Nor of somebody who has no account here any more: nothing says any longer which of these that was.
    if (row.account === null || row.takenBackAt !== null || (row.leftOn === on && row.leftHow === how && row.leftResultUid === uid)) continue
    const left = now ? { endedBy: null, endedAt: sql`now()` } : { endedBy: byHand?.by ?? null, endedAt: byHand?.at ?? null }
    const settled = now && byHand ? { settledOn: byHand.on, settledHow: byHand.how, settledBy: byHand.by, settledAt: byHand.at } : NOT_SETTLED
    await tx
      .update(positionsHeld)
      .set({ leftOn: on, leftHow: how, leftResultUid: uid, ...left, ...settled })
      .where(and(eq(positionsHeld.tenant, tenant), eq(positionsHeld.id, row.id)))
  }
  await markToTell(tx, tenant, eq(positionsHeld.position, position))
}

/**
 * Have a position go by the name that the organization's documents have for it
 * by now, with everything there is of it here: who holds it and did, whom it
 * waits for, and what meetings said. Nobody has anything by that name before.
 */
export const goByName = async (tx: Transaction, tenant: string, before: string, name: string): Promise<void> => {
  await changing(tx, tenant)
  const whose = [...new Set((await read(tx, tenant, inArray(positionsHeld.position, [before, name]))).flatMap(({ account }) => account ?? []))]
  await hold(tx, tenant, whose)
  const rename = async () => {
    await tx.update(positionsHeld).set({ position: name }).where(and(eq(positionsHeld.tenant, tenant), eq(positionsHeld.position, before)))
    await tx.update(electionResults).set({ position: name }).where(and(eq(electionResults.tenant, tenant), eq(electionResults.position, before)))
    await tx.update(positionsWaiting).set({ position: name }).where(and(eq(positionsWaiting.tenant, tenant), eq(positionsWaiting.position, before)))
    await settlePosition(tx, tenant, name)
  }
  await telling(tx, tenant, whose, rename, (id) => (id === before ? name : id))
}

/** Which of these accounts there are none of here, by where each was named. */
export interface NotHere {
  field: string
  account: string
}
const notHere = (missing: readonly NotHere[]): ApiError => {
  const message = 'Somebody named has no account on this site. Nothing of it was taken.'
  return new ApiError(422, 'Invalid', message, { causes: missing.map(({ field, account }) => ({ field, reason: 'AccountNotHere', message: `There is no account ${account} on this site.` })) })
}
const refuseOthers = (here: ReadonlySet<string>, named: readonly NotHere[]): void => {
  const missing = named.filter(({ account }) => !here.has(account))
  if (missing.length > 0) throw notHere(missing)
}

const namedIn = ({ takes, leaves }: Result): NotHere[] => [
  ...takes.map(({ account }, at) => ({ field: `spec.takesOffice.${at}.account`, account })),
  ...leaves.map(({ account }, at) => ({ field: `spec.leavesOffice.${at}.account`, account })),
]

/**
 * Which of these accounts passed to whoever proved their address since a
 * meeting decided this, or since it was first told here. The meeting meant
 * whoever had it until then, and nobody has a position by reading their email.
 */
const passedSince = async (tx: Transaction, tenant: string, { takes, meeting }: Result, toldAt: Date | undefined): Promise<Set<string>> => {
  if (takes.length === 0) return new Set()
  // The day of the meeting is over everywhere by then.
  const decided = toldAt ?? sql`(${meeting.heldOn}::date + interval '36 hours') at time zone 'utc'`
  const passed = await tx
    .select({ id: accounts.id })
    .from(accounts)
    .where(and(eq(accounts.tenant, tenant), inArray(accounts.id, takes.map(({ account }) => account)), gt(accounts.passedOnAt, decided)))
  return new Set(passed.map(({ id }) => id))
}

/**
 * Take what a meeting decided, or the correction of it: whatever it said last
 * is no longer so. False where the same or a later one is known already, and
 * nothing is changed. From the first on, elected positions are a meeting's to
 * give.
 */
export const tellResult = async (tx: Transaction, tenant: string, result: Result): Promise<boolean> => {
  await changing(tx, tenant)
  const { uid, revision, position, oneSeat, meeting } = result
  const [known] = await tx.select().from(electionResults).where(and(eq(electionResults.tenant, tenant), eq(electionResults.uid, uid)))
  if (known && known.revision >= revision) return false

  const concerned = [...new Set([position.id, known?.position ?? position.id])]
  const [had, named] = [await read(tx, tenant, inArray(positionsHeld.position, concerned)), namedIn(result)]
  const whose = [...new Set([...had.flatMap(({ account }) => account ?? []), ...named.map(({ account }) => account)])]
  refuseOthers(await hold(tx, tenant, whose), named)

  await telling(tx, tenant, whose, async () => {
    const said = { revision, position: position.id, title: position.title, oneSeat, body: meeting.body, meeting: meeting.name, heldOn: meeting.heldOn, url: meeting.url }
    await tx
      .insert(electionResults)
      .values({ tenant, uid, ...said })
      .onConflictDoUpdate({ target: [electionResults.tenant, electionResults.uid], set: { ...said, correctedAt: sql`now()` } })
    await tx.delete(electionLeavers).where(and(eq(electionLeavers.tenant, tenant), eq(electionLeavers.uid, uid)))
    const leaves = new Map(result.leaves.map(({ account, how }) => [account, how]))
    if (leaves.size > 0) await tx.insert(electionLeavers).values([...leaves].map(([accountId, how]) => ({ tenant, uid, accountId, how })))

    const by = await tx
      .select({ held: positionsHeld, account: positionHolders.accountId })
      .from(positionsHeld)
      .leftJoin(positionHolders, and(eq(positionHolders.tenant, positionsHeld.tenant), eq(positionHolders.heldId, positionsHeld.id)))
      .where(and(eq(positionsHeld.tenant, tenant), eq(positionsHeld.resultUid, uid), isNull(positionsHeld.takenBackAt)))
    const passed = await passedSince(tx, tenant, result, known?.toldAt)
    const takes = new Map(result.takes.filter(({ account }) => !passed.has(account)).map((one) => [one.account, one]))
    // That one of these held it is written down without who, and is so once.
    const nobodys = result.takes.filter(({ account }) => passed.has(account))
    for (const { held, account } of by) {
      const now = held.position !== position.id ? undefined : account === null ? nobodys.shift() : takes.get(account)
      if (now) takes.delete(now.account)
      await tx
        .update(positionsHeld)
        .set(now ? { title: position.title, startsOn: now.from, endsOn: now.until, how: now.how } : { takenBackAt: sql`now()` })
        .where(and(eq(positionsHeld.tenant, tenant), eq(positionsHeld.id, held.id)))
    }
    for (const { account, how, from, until } of takes.values()) await add(tx, tenant, account, position, { how, startsOn: from, endsOn: until, resultUid: uid })
    for (const { how, from, until } of nobodys) await add(tx, tenant, null, position, { how, startsOn: from, endsOn: until, resultUid: uid })
    for (const one of concerned) await settlePosition(tx, tenant, one)
  })
  // With one seat, somebody else has it than whoever was to once they prove an address. With more, or where nobody says how many, only a person can tell.
  if (oneSeat && result.takes.length > 0) {
    const waiting = await tx.select({ id: positionsWaiting.id, createdAt: positionsWaiting.createdAt }).from(positionsWaiting).where(and(eq(positionsWaiting.tenant, tenant), eq(positionsWaiting.position, position.id)))
    for (const { id } of waiting.filter(({ createdAt }) => isByMeeting(createdAt, meeting.heldOn))) await stopWaiting(tx, tenant, id)
  }
  if ((await positionSiteOf(tx, tenant)).meetingsSince === null) await setSite(tx, tenant, { meetingsSince: new Date() })
  return true
}

/** Somebody who held a position before any of this was kept here, by their account, or by an address that somebody has to prove. */
export interface Founding {
  account?: string
  email?: string
  position: Position
  /** How many there are of it, where the organization's documents say. */
  seats?: number
  from: string | null
  until: string | null
}

/** What became of each of them: given, waiting for the address, or left as it was here already. */
export type Founded = 'given' | 'waiting' | 'kept'

/**
 * Take over who held what before. Undefined where it was done before, which it
 * is once for a site, ever.
 *
 * What was given here already stays as it is, whatever became of that: whoever
 * had a position here is not given it once more. With one seat, nobody else is
 * either. Nor where nobody says how many seats there are and a meeting elected
 * somebody: nobody could take back by hand what it knew nothing of.
 */
export const takeFounding = async (tx: Transaction, tenant: string, all: readonly Founding[]): Promise<Founded[] | undefined> => {
  await changing(tx, tenant)
  if ((await positionSiteOf(tx, tenant)).foundedAt !== null) return undefined
  const emails = [...new Set(all.flatMap(({ email }) => (email === undefined ? [] : [email.toLowerCase()])))]
  // One that nobody has proven is nobody's yet, whoever made an account with it.
  const proven = emails.length === 0 ? [] : await tx.select({ id: accounts.id, email: accounts.email }).from(accounts).where(and(eq(accounts.tenant, tenant), eq(accounts.emailVerified, true), inArray(sql`lower(${accounts.email})`, emails)))
  const byEmail = new Map(proven.map(({ id, email }) => [email.toLowerCase(), id]))
  const named = all.flatMap(({ account }, at) => (account === undefined ? [] : [{ field: `spec.positions.${at}.account`, account }]))
  const whose = [...new Set([...named.map(({ account }) => account), ...byEmail.values()])]
  refuseOthers(await hold(tx, tenant, whose), named)

  const here = (await read(tx, tenant, isNull(positionsHeld.takenBackAt))).filter(({ isHistory }) => !isHistory)
  const isTheirs = (position: Position, holder: string | undefined, seats: number | undefined): boolean =>
    here.some((held) => held.position.id === position.id && (seats === 1 || (seats === undefined && held.meeting !== null) || (holder !== undefined && held.account === holder)))
  const became: Founded[] = []
  await telling(tx, tenant, whose, async () => {
    const done = new Set<string>()
    for (const { account, email, position, seats, from, until } of all) {
      const holder = account ?? byEmail.get(email!.toLowerCase())
      const once = JSON.stringify([holder ?? email!.toLowerCase(), position.id])
      if (isTheirs(position, holder, seats) || done.has(once)) {
        became.push('kept')
        continue
      }
      done.add(once)
      if (holder !== undefined) await add(tx, tenant, holder, position, { how: 'founding', startsOn: from, endsOn: until })
      else await tx.insert(positionsWaiting).values({ tenant, id: randomUUID(), email: email!, position: position.id, title: position.title, startsOn: from, endsOn: until })
      became.push(holder === undefined ? 'waiting' : 'given')
    }
  })
  await setSite(tx, tenant, { foundedAt: new Date() })
  return became
}

/** Positions that wait for somebody to prove an address: for one of them, or all. */
export interface Waiting {
  id: string
  email: string
  position: Position
  from: string | null
  until: string | null
}
export const waitingAt = async (database: Executor, tenant: string, position?: string): Promise<Waiting[]> =>
  (
    await database
      .select()
      .from(positionsWaiting)
      .where(and(eq(positionsWaiting.tenant, tenant), position === undefined ? undefined : eq(positionsWaiting.position, position)))
      .orderBy(asc(positionsWaiting.createdAt), asc(positionsWaiting.email))
  ).map(({ id, email, position, title, startsOn, endsOn }) => ({ id, email, position: { id: position, title }, from: startsOn, until: endsOn }))

/** Nobody is to have it any more by proving that address. False where that is so already. */
export const stopWaiting = async (tx: Transaction, tenant: string, id: string): Promise<boolean> =>
  (await tx.delete(positionsWaiting).where(and(eq(positionsWaiting.tenant, tenant), eq(positionsWaiting.id, id))).returning({ id: positionsWaiting.id })).length > 0

/** Somebody proved an address, and has what waited for it from here on. Their account is held. */
export const claimWaiting = async (tx: Transaction, tenant: string, accountId: string, email: string): Promise<void> => {
  const theirs = await tx.delete(positionsWaiting).where(and(eq(positionsWaiting.tenant, tenant), eq(sql`lower(${positionsWaiting.email})`, email.toLowerCase()))).returning()
  if (theirs.length === 0) return
  await telling(tx, tenant, [accountId], async () => {
    const has = new Set((await read(tx, tenant, and(isOpen, eq(positionHolders.accountId, accountId)))).map(({ position }) => position.id))
    for (const { position, title, startsOn, endsOn } of theirs) if (!has.has(position)) await add(tx, tenant, accountId, { id: position, title }, { how: 'founding', startsOn, endsOn })
  })
}

/**
 * An account passed to whoever proved its address. A position was given to
 * whoever had it until now, and nobody has it by reading their email: it is
 * vacant, and that somebody held it is all that is left.
 */
export const passPositionsOn = async (tx: Transaction, { tenant, id }: { tenant: string; id: string }): Promise<void> => {
  const theirs = await tx.select({ id: positionHolders.heldId }).from(positionHolders).where(and(eq(positionHolders.tenant, tenant), eq(positionHolders.accountId, id)))
  await tx.delete(electionLeavers).where(and(eq(electionLeavers.tenant, tenant), eq(electionLeavers.accountId, id)))
  if (theirs.length === 0) return
  await telling(tx, tenant, [id], async () => {
    await tx.delete(positionHolders).where(and(eq(positionHolders.tenant, tenant), eq(positionHolders.accountId, id)))
  })
}

/**
 * Have it told that somebody holds a position from today on, or no more, where
 * that was settled before. Nothing else happens on that day.
 */
export const tellOfToday = async (tx: Transaction, tenant: string): Promise<void> => {
  const isDue = and(eq(positionsHeld.tenant, tenant), isNotNull(positionsHeld.tellOn), lte(positionsHeld.tellOn, TODAY))
  const [any] = await tx.select({ id: positionsHeld.id }).from(positionsHeld).where(isDue).limit(1)
  if (!any) return
  await changing(tx, tenant)
  const ofSomebody = and(eq(positionHolders.tenant, positionsHeld.tenant), eq(positionHolders.heldId, positionsHeld.id))
  const due = await tx.select({ id: positionsHeld.id, account: positionHolders.accountId }).from(positionsHeld).leftJoin(positionHolders, ofSomebody).where(isDue)
  const whose = [...new Set(due.flatMap(({ account }) => account ?? []))]
  await hold(tx, tenant, whose)
  const theirs =
    whose.length === 0
      ? []
      : await tx
          .select({
            account: positionHolders.accountId,
            position: positionsHeld.position,
            isNow: sql<boolean>`${isNow}`,
            // As the services know it: of one that begins today they know nothing yet, and one that is over since today they take for theirs.
            was: sql<boolean>`case when ${isDue} then ${positionsHeld.tellOn} is distinct from ${positionsHeld.startsOn} else ${isNow} end`,
          })
          .from(positionsHeld)
          .innerJoin(positionHolders, ofSomebody)
          .where(and(eq(positionsHeld.tenant, tenant), inArray(positionHolders.accountId, whose)))
  if (due.length > 0) await markToTell(tx, tenant, inArray(positionsHeld.id, due.map(({ id }) => id)))
  const which = (account: string, of: 'isNow' | 'was') => [...new Set(theirs.filter((row) => row.account === account && row[of]).map(({ position }) => position))].sort().join(' ')
  await positionsChanged(tx, tenant, whose.map((id) => ({ id, holdsOthers: which(id, 'isNow') !== which(id, 'was') })))
}
