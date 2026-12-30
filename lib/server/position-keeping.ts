import { and, eq, isNotNull, sql } from 'drizzle-orm'
import { isToCome, today } from '@fairgarden/id/lib/day'
import { displayNameOf } from '@fairgarden/id/lib/display-name'
import { displayNamesOf, everybodyNamed, findAccount } from './accounts.ts'
import type { RouteContext } from './api-route.ts'
import type { Actor } from './checks.ts'
import { fetchMembership, type Membership } from './claims.ts'
import { ACCOUNT_CLIENT_ID } from './config.ts'
import { db, type Transaction } from './db.ts'
import { ApiError } from './errors.ts'
import { membersServiceOf, openerOf, standingOf } from './organization.ts'
import { bodiesSaid, mayKeepPosition } from './policy.ts'
import { isElectedByName, isOfficeByName, MOST_LETTERS, namedSo, nameOf, plainOf } from './position-names.ts'
import { isInStanding, positionsHere, refuseUntilKnown, titleIn, type PositionHere } from './position-titles.ts'
import {
  changing,
  end,
  give,
  handOver,
  historyOf,
  holdersToCome,
  positionSiteOf,
  stopWaiting,
  termsIn,
  versionOf,
  waitingAt,
  type Held,
  type HeldBy,
  type Meeting,
  type Position,
  type Term,
  type Waiting,
} from './positions.ts'
import { currentSigningKey } from './provider.ts'
import { accounts, type LeftOffice } from './schema.ts'
import { standing } from './standing.ts'
import { standingOf as usernameOf } from './usernames.ts'

/**
 * Writing down by hand who holds which position.
 *
 * It is for whoever the organization's documents leave it to, an officer where
 * they say nothing. Until the day that the first of them holds a position that
 * lets them, whoever set the organization up does it. Each of them has to be a
 * member in good standing at that moment, and so has whoever is given one.
 * After that day it never is theirs again by having set it up, whatever the
 * documents say later. While everybody who may is on hold nobody may, and
 * whoever runs the site can have somebody hold a position
 * (`createPositionAssignment`).
 *
 * Documents that leave it to somebody else would leave it to nobody until that
 * one has begun. So whoever could write down who holds every position goes on,
 * and only to give the positions that they leave it to now, to somebody else
 * (`onlyGives`). Once one of those has begun, that is over for good.
 *
 * Once a meeting's first result came, a position that somebody is elected to
 * is a meeting's to give, and is only read here: whoever writes things down is
 * not whoever elects. The rest go on being written down here. So does whatever
 * was given by hand and has yet to begin, or waits for an address: whoever
 * keeps the meetings sees neither, and it can only be taken back. And so does
 * a position that the documents have no more, which nobody is elected to again:
 * it can only be ended.
 *
 * Nothing is changed that would leave nobody who may keep this, on any day
 * from today on (`refuseUnlessKept`). Whoever may is worked out from who holds
 * what, and other services are asked for it. So what is changed is changed
 * only if nobody changed anything meanwhile, and is worked out anew where
 * somebody did. That way, two of the last ones who may can't both leave at
 * once.
 */

/** A position as it is on a site: as the documents have it, and with who holds it. */
export interface PositionNow extends Position {
  elected: boolean
  /** Whether the organization's documents have it. */
  isSaid: boolean
  /** Whether they had it before, and have it no more. */
  isGone: boolean
  /** The first of what it sits on: by its name, where the documents don't have it; null for one that sits on nothing. */
  body: { id: string; name: string | null } | null
  term: number | null
  seats: number | null
  holders: HolderNow[]
  waiting: Waiting[]
}
/** Whoever holds it, or is to. `decidedSince` is of what was given by hand and has yet to begin: a meeting that elected somebody to it as well, as was told after that. */
export type HolderNow = HeldBy & { decidedSince: Meeting | null }

/** What whoever is signed in may do here. */
export interface Keeper extends Actor {
  may: (position: Kept, purpose: 'Show' | 'Read' | 'Act') => Promise<boolean>
  /** Of whoever opened the site, where they may for that alone: until which day, and who begins then. */
  until: (position: Kept) => Promise<{ on: string; account: string } | null>
  /** The positions they may give to somebody else and do nothing besides, as the documents leave all of this to whoever has one of those now. */
  onlyGives: () => Promise<ReadonlySet<string>>
}
/** What there is to know of a position to say who may keep it. */
type Kept = Pick<PositionNow, 'id' | 'title' | 'elected'>

const unknownMembership = () => {
  const message = 'Who is a member can’t be checked right now. Try again shortly.'
  return new ApiError(503, 'ServiceUnavailable', message, { causes: [{ reason: 'MembershipUnknown', message }] })
}
const nobodys = () => new ApiError(403, 'Forbidden', 'Who holds which position is written down by somebody else here.')
const refused = (reason: string, message: string, field?: string) => new ApiError(409, 'Conflict', message, { causes: [{ ...(field ? { field } : {}), reason, message }] })

/** Of what it sits on, the one it is listed under. */
const FIRST = ['officers', 'board', 'executive']
const bodyOf = (on: readonly string[], names: ReadonlyMap<string, string>): PositionNow['body'] => {
  const id = FIRST.find((one) => on.includes(one)) ?? on[0]
  return id === undefined ? null : { id, name: names.get(id) ?? null }
}

/** The same where the documents don't say, by what it is called. */
const bodyByName = (title: string): PositionNow['body'] => (isOfficeByName(title) ? { id: 'officers', name: null } : isElectedByName(title) ? { id: 'board', name: null } : null)

/** What the service that keeps the membership says of somebody, with the positions they hold; or with these in place of them. */
const askMembership = async ({ site, services }: RouteContext, subject: string, supposed?: readonly Position[]): Promise<Membership | undefined> =>
  fetchMembership({ site, services, subject, client: { id: ACCOUNT_CLIENT_ID, name: site.name }, signingJwk: await currentSigningKey(site) }, supposed)

const isHere = ({ status }: Membership): boolean => isInStanding(status) || status === 'organizer'

/** Whether it has begun by a day, and whether it is over by then. */
const hasBegun = ({ from }: Term, day: string): boolean => from === null || from <= day
const isPast = ({ over }: Term, day: string): boolean => over !== null && over <= day
const isOn = (term: Term, day: string): boolean => hasBegun(term, day) && !isPast(term, day)
/** Every term there ever was or is to be on a site, with each position called as it is now. */
const termsAt = async (site: RouteContext['site']): Promise<Term[]> => {
  const { said } = await positionsHere(site)
  return (await termsIn(await db(), site.tenant)).map((term) => ({ ...term, position: { ...term.position, title: titleIn(said, term.position) } }))
}
/** Who holds something on a day, each once. */
const holdersOn = (terms: readonly Term[], day: string): string[] => [...new Set(terms.filter((term) => isOn(term, day)).flatMap(({ account }) => account ?? []))]

/** How many people the service that keeps the membership is asked about at once. */
const AT_ONCE = 8
/** The first of these of whom something is so, or null for none. Undefined where nobody can say. */
const firstOf = async (accounts: readonly string[], isSo: (account: string) => Promise<boolean | undefined>): Promise<string | null | undefined> => {
  let isKnown = true
  for (let at = 0; at < accounts.length; at += AT_ONCE) {
    const some = accounts.slice(at, at + AT_ONCE)
    const are = await Promise.all(some.map(isSo))
    if (are.includes(true)) return some[are.indexOf(true)]
    if (are.includes(undefined)) isKnown = false
  }
  return isKnown ? null : undefined
}

/**
 * Who may keep a position on a day, by who holds what on it: as things are,
 * or as they would be. What somebody is besides is what they are today, as
 * nobody knows more. Each is asked about once for the positions they hold.
 */
const keepingBy = (context: RouteContext) => {
  const { site, services } = context
  const asked = new Map<string, Promise<Membership | undefined>>()
  /** With these positions, or with those they hold where none are said. */
  const membershipOf = (account: string, holds?: readonly Position[]) => {
    const key = JSON.stringify([account, holds?.map(({ id }) => id).sort()])
    const known = asked.get(key) ?? askMembership(context, account, holds)
    asked.set(key, known)
    return known
  }
  const said = new Map<string, Promise<boolean>>()
  /** What the documents say, once for a person with the same roles: it is asked for every day and every position. */
  const lets = (user: string, roles: string[], position: Kept): Promise<boolean> => {
    const key = JSON.stringify([user, roles, position.id, position.title, position.elected])
    const known = said.get(key) ?? mayKeepPosition(site, { user, roles, position, elected: position.elected, purpose: 'Show' }).then(({ allowed }) => allowed)
    said.set(key, known)
    return known
  }

  /** Whether this one may, by what they hold on that day and what they are besides. Undefined where nobody can say. */
  const mayBy = async (account: string, position: Kept, terms: readonly Term[], day: string): Promise<boolean | undefined> => {
    const membership = await membershipOf(account, terms.filter((term) => term.account === account && isOn(term, day)).map((term) => term.position))
    return membership && isHere(membership) && (await lets(account, membership.roles, position))
  }
  /** The first who may of those who hold something on that day. */
  const holderWhoMay = (position: Kept, terms: readonly Term[], day: string) => firstOf(holdersOn(terms, day), (account) => mayBy(account, position, terms, day))
  let here: ReturnType<typeof positionsHere> | undefined
  /** Whether a position of this title lets somebody keep any there is, by itself. */
  const letsAny = async (user: string, title: string): Promise<boolean> => {
    for (const position of (await (here ??= positionsHere(site))).all) if (await lets(user, [title], position)) return true
    return false
  }

  /**
   * Whoever opened the site. Where the service that keeps the membership has
   * yet to hand over who held what, its word counts for that, and whoever
   * opened it long ago has no say by that alone.
   */
  const findOpener = async (): Promise<string | undefined> => {
    const database = await db()
    const account = await openerOf(database, site.tenant)
    if (!account) return undefined
    const { stage } = await standingOf(database, site.tenant)
    return stage !== 'Opening' && (await positionSiteOf(database, site.tenant)).foundedAt === null && membersServiceOf(services) ? undefined : account
  }
  let opened: Promise<string | undefined> | undefined
  const whoOpened = () => (opened ??= findOpener())
  /**
   * Whether somebody has begun by a day who says who holds this in their
   * place. That is for good: it goes by what each was seen to be let do, and
   * one that let somebody keep every position does so for every position there
   * is, whatever the documents say by now. So does one that let them keep some,
   * where it lets them keep none any more. Of the days to come it is by what
   * the documents say today, as nobody was seen on them yet.
   */
  const hasBegunFor = async (user: string, position: Kept, terms: readonly Term[], day: string): Promise<boolean> => {
    if (terms.some(({ keeps }) => keeps === 'all' || keeps === 'before')) return true
    for (const term of terms) {
      const { title } = term.position
      if ((term.keeps || (isPast(term, day) && !isPast(term, today()))) && (await lets(user, [title], position))) return true
      if (term.keeps && !(await letsAny(user, title))) return true
    }
    return false
  }
  /** Whoever opened the site, as long as they still say who holds what: until the day that the first who may holds a position that lets them. */
  const opener = async (position: Kept, terms: readonly Term[], day: string, isNow = false): Promise<string | undefined> => {
    const account = await whoOpened()
    if (!account || (await hasBegunFor(account, position, terms, day))) return undefined
    const holder = await holderWhoMay(position, terms, day)
    if (holder === undefined) throw unknownMembership()
    if (holder === null) return account
    // As they are, and not as they would be: that is what has it kept that it was seen (`rolesWith`).
    if (isNow) await membershipOf(holder)
    return undefined
  }

  return {
    /**
     * Whether it is theirs today. Who that could be at all is found out first:
     * every member who is signed in comes by here, and nobody else is asked
     * about for one that it could never be.
     */
    isOpener: async (me: string, position: Kept, terms: () => Promise<readonly Term[]>): Promise<boolean> => (await whoOpened()) === me && (await opener(position, await terms(), today(), true)) === me,
    /** Whether there is anybody at all. `me` is for whoever may by what they are, and holds nothing. */
    anybody: async (me: string, position: Kept, terms: readonly Term[], day: string): Promise<boolean> => {
      const mine = await mayBy(me, position, terms, day)
      const other = mine ? me : await holderWhoMay(position, terms, day)
      if (other) return true
      const account = await opener(position, terms, day)
      const membership = account && (await membershipOf(account, []))
      if (membership && isHere(membership)) return true
      if (mine === undefined || other === undefined || (account && !membership)) throw unknownMembership()
      return false
    },
    /**
     * Which positions somebody who could write down who holds every one may
     * still give, where the documents leave that to somebody else now and
     * nobody they name has begun: those that they name, but for a meeting's,
     * and where there is a seat. It goes by what they hold: a position that the
     * last who could had it by. Whoever holds none of those is told so before
     * anybody else is asked about.
     */
    onlyGives: async (me: string, terms: readonly Term[]): Promise<ReadonlySet<string>> => {
      const none = new Set<string>()
      const last = terms.some(({ keeps }) => keeps === 'all') ? 'all' : terms.some(({ keeps }) => keeps === 'some') ? null : 'before'
      const by = new Set(terms.filter(({ keeps }) => keeps === last).map(({ position }) => position.id))
      if (last === null || !terms.some((term) => term.account === me && by.has(term.position.id) && isOn(term, today()))) return none
      const { all, meetingsSince } = await positionsAt(context)
      const named: PositionNow[] = []
      for (const position of all) if (await letsAny(me, position.title)) named.push(position)
      const holders = holdersOn(terms.filter((term) => named.some(({ id }) => id === term.position.id)), today())
      const begun = await firstOf(holders, async (account) => {
        const membership = await membershipOf(account)
        return membership && isInStanding(membership.status)
      })
      if (begun === undefined) throw unknownMembership()
      if (begun !== null) return none
      return new Set(named.filter((position) => !isMeetings(position, meetingsSince) && !isFull(position, besides(position.holders, today()))).map(({ id }) => id))
    },
    /** The next day on which somebody else begins who may, and who that is. */
    next: async (me: string, position: Kept, terms: readonly Term[]): Promise<{ on: string; account: string } | null> => {
      const toCome = terms.flatMap(({ account, from }) => (account !== null && account !== me && from !== null && isToCome(from) ? [{ on: from, account }] : [])).sort((one, other) => (one.on < other.on ? -1 : 1))
      for (const one of toCome) if (await mayBy(one.account, position, terms, one.on)) return one
      return null
    },
  }
}

/** Whoever is signed in, with what they are to the organization right now, or as was just asked. */
export const keeperOf = async (context: RouteContext, actor: Actor, known?: Membership): Promise<Keeper> => {
  const { account } = actor
  const none: Keeper = { ...actor, may: async () => false, until: async () => null, onlyGives: async () => new Set() }
  // Nobody is a member of anything where no service says so, and nobody has anything by a position then.
  if (!account.emailVerified || !membersServiceOf(context.services)) return none
  const membership = known ?? (await askMembership(context, account.id))
  if (!membership) throw unknownMembership()
  if (!isHere(membership)) return none
  const by = keepingBy(context)
  let read: Promise<Term[]> | undefined
  const terms = () => (read ??= termsAt(context.site))
  let given: Promise<ReadonlySet<string>> | undefined
  const mayByRole = async (position: Kept, purpose: 'Show' | 'Read' | 'Act') => (await mayKeepPosition(context.site, { user: account.id, roles: membership.roles, position, elected: position.elected, purpose })).allowed
  return {
    ...actor,
    may: async (position, purpose) => (await mayByRole(position, purpose)) || (await by.isOpener(account.id, position, terms)),
    until: async (position) => ((await mayByRole(position, 'Show')) ? null : by.next(account.id, position, await terms())),
    onlyGives: () => (given ??= (async () => (isInStanding(membership.status) ? by.onlyGives(account.id, await terms()) : new Set<string>()))()),
  }
}

/** Whether it was given by hand, and from a day that has yet to come. */
const isYetToBegin = ({ how, from }: Held): boolean => (how === 'given' || how === 'founding') && from !== null && isToCome(from)

export interface Positions {
  all: PositionNow[]
  /** Since when meetings say who is elected. */
  meetingsSince: Date | null
}
/** Every position on a site: the documents' in their order, and any other that somebody holds or held. */
export const positionsAt = async ({ site }: Pick<RouteContext, 'site'>): Promise<Positions> => {
  const { tenant } = site
  const database = await db()
  const [{ all }, bodies] = [await positionsHere(site), new Map((await bodiesSaid(site)).map(({ id, name }) => [id, name]))]
  const [open, waiting, { meetingsSince }] = [await holdersToCome(database, tenant), await waitingAt(database, tenant), await positionSiteOf(database, tenant)]
  const now = ({ id, title, elected, said, isGone }: PositionHere): PositionNow => {
    const holders = open.filter(({ position }) => position.id === id)
    // A meeting's, as was told since that was written down.
    const decided = ({ givenAt }: Held) => holders.find((one) => one.meeting !== null && one.givenAt >= givenAt)?.meeting ?? null
    return {
      id,
      title,
      elected,
      isSaid: said !== undefined,
      isGone,
      body: said ? bodyOf(said.on, bodies) : bodyByName(title),
      term: said?.term ?? null,
      seats: said?.seats ?? null,
      holders: holders.map((held) => ({ ...held, decidedSince: isYetToBegin(held) ? decided(held) : null })),
      waiting: waiting.filter(({ position }) => position.id === id),
    }
  }
  return { all: all.map(now), meetingsSince }
}

/** One of them, by its name or by what it is called, however that is written; or one that nobody has had yet, by what it is to be called. None where that could be several, which `isSeveral` says. */
export const positionAt = async (context: Pick<RouteContext, 'site'>, { id, title }: { id: string; title?: string }): Promise<{ position?: PositionNow; isSeveral?: boolean; meetingsSince: Date | null }> => {
  const { all, meetingsSince } = await positionsAt(context)
  const [found, ...others] = namedSo(all, { id, title: title ?? id })
  if (others.length > 0) return { isSeveral: true, meetingsSince }
  if (found || id === '' || title === undefined || title.length > MOST_LETTERS || nameOf(title) !== id) return { position: found, meetingsSince }
  return { position: { id, title, elected: isElectedByName(title), isSaid: false, isGone: false, body: bodyByName(title), term: null, seats: null, holders: [], waiting: [] }, meetingsSince }
}

/** Whether a meeting says who holds it, and nobody here. */
export const isMeetings = ({ elected }: Pick<PositionNow, 'elected'>, meetingsSince: Date | null): boolean => elected && meetingsSince !== null

/** Whether what somebody holds can be ended by hand, by whoever may keep it: not what is a meeting's, unless it was given by hand and has yet to begin, or the documents have it no more. */
export const canEnd = (position: PositionNow, held: Held, meetingsSince: Date | null): boolean => !isMeetings(position, meetingsSince) || position.isGone || isYetToBegin(held)

const byMeetings = () => refused('ElectedInMeetings', 'Somebody is elected to this position at a meeting, and that is where it changes.')

/** How often something is worked out anew because somebody else changed something meanwhile. */
const TIMES = 3

/**
 * Change something about who holds what, for whoever may. `decide` works out
 * whether they do from how things are, which takes other services and the
 * documents; and what it returns is done only while they are still so. Nothing
 * is while the documents can't be asked: whoever they leave it to is who may.
 */
const keeping = async <T>(context: RouteContext, actor: Actor, decide: (keeper: Keeper) => Promise<{ also: string[]; act: (tx: Transaction) => Promise<T> }>): Promise<T> => {
  const { account, sessionUid } = actor
  const { tenant } = context.site
  refuseUntilKnown(await positionsHere(context.site))
  const database = await db()
  for (let time = 0; time < TIMES; time += 1) {
    const seen = await versionOf(database, tenant)
    const { also, act } = await decide(await keeperOf(context, actor))
    const done = await database.transaction(async (tx) => {
      await changing(tx, tenant)
      if ((await versionOf(tx, tenant)) !== seen) return undefined
      return { result: await standing(tx, account, { type: 'Session', uid: sessionUid }, act, also) }
    })
    if (done) return done.result
  }
  throw refused('PositionChanged', 'Somebody else is changing who holds what. Look again.')
}

export interface ToGive {
  position: { id: string; title?: string }
  /** What it was as whoever gives it was shown it. */
  version: string
  account: string
  from: string | null
  until: string | null
  /** Whose term is over with it, by what they hold: somebody else's, or their own before this. Nobody's, unless it is said. */
  inPlaceOf?: string
}

/** Whoever has it when somebody new does, of those who hold or are to hold it now: all but the one they follow, and those who are to leave it by then. */
const besides = (holders: readonly HeldBy[], from: string, inPlaceOf?: string): HeldBy[] => holders.filter(({ id, left }) => id !== inPlaceOf && (left === null || left.on > from))
const isFull = ({ seats }: PositionNow, holders: readonly HeldBy[]): boolean => seats !== null && holders.length >= seats

/**
 * Give a member a position: as well as whoever holds it, or in their place,
 * which ends the one and begins the other at once. So the last one who may
 * keep this can hand that on, to anybody who may then.
 */
export const giveByHand = (context: RouteContext, actor: Actor, { position: named, version, account, from, until, inPlaceOf }: ToGive): Promise<void> =>
  keeping(context, actor, async (keeper) => {
    const { tenant } = context.site
    const { position, isSeveral, meetingsSince } = await positionAt(context, named)
    // Whoever may do none of it is told nothing of what there is.
    if (!position) {
      if (!(await keeper.may({ ...named, title: named.title ?? named.id, elected: true }, 'Read'))) throw nobodys()
      throw isSeveral ? isAnother(SEVERAL) : noSuch()
    }
    if (!(await keeper.may(position, 'Act'))) {
      if (inPlaceOf !== undefined || !(await keeper.onlyGives()).has(position.id)) throw nobodys()
      const message = 'Whoever holds this says who holds which position from then on, so it has to be somebody else.'
      if (account === actor.account.id) throw new ApiError(422, 'Invalid', message, { causes: [{ field: 'spec.account', reason: 'NotThemselves', message }] })
    }
    if (isMeetings(position, meetingsSince)) throw byMeetings()
    // By another name than it goes by, it would be a second one of the same.
    if (plainOf(position.id) !== plainOf(named.id)) throw isAnother(`That is what the position ${position.id} is called.`)
    if ((await versionOf(await db(), tenant, position.id)) !== version) throw refused('PositionChanged', 'Somebody else has changed this since. Look again.')
    const before = position.holders.find(({ id, left }) => id === inPlaceOf && left === null)
    if (inPlaceOf !== undefined && !before) throw isOver()
    if (before?.from && before.from <= today() && from !== null && from < before.from) {
      throw new ApiError(422, 'Invalid', 'The first day is before that of whoever holds the position until then.', { causes: [{ field: 'spec.from', reason: 'BeforeTheirs' }] })
    }
    const others = besides(position.holders, from ?? today(), inPlaceOf)
    if (others.some((held) => held.account === account)) throw refused('HoldsIt', 'They hold this position already.', 'spec.account')
    if (isFull(position, others)) throw refused('SeatsTaken', 'Every seat there is of this is taken.')
    const who = await findAccount(await db(), tenant, account)
    const membership = who && (await askMembership(context, account))
    if (who && !membership) throw unknownMembership()
    // An account whose address nobody has proven passes to whoever does, and one that is proven to nobody.
    if (!who?.emailVerified || !membership || !(isInStanding(membership.status) || (membership.status === 'organizer' && account === actor.account.id))) {
      throw new ApiError(422, 'Invalid', 'Only a member in good standing is given a position.', { causes: [{ field: 'spec.account', reason: 'NotMember' }] })
    }
    const begins: Term = { account, position, from: from ?? today(), over: null }
    await refuseUnlessKept(context, actor, position, (terms) => [...(before ? without(terms, before, from ?? today()) : terms), begins])
    const given = { account, position: { id: position.id, title: position.title }, from, until, by: actor.account.id }
    return {
      also: [account, ...(before ? [before.account] : [])],
      act: async (tx) => {
        if (!before) await give(tx, tenant, given)
        else if (!(await handOver(tx, tenant, { ...given, id: before.id }))) throw isOver()
      },
    }
  })

const SEVERAL = 'More than one position is called that.'
const isAnother = (message: string) => new ApiError(422, 'Invalid', message, { causes: [{ field: 'spec.position.name', reason: 'AnotherPosition', message }] })
const noSuch = (isSeveral = false) => new ApiError(404, 'NotFound', isSeveral ? SEVERAL : 'There is no such position.', isSeveral ? { causes: [{ reason: 'SeveralPositions', message: SEVERAL }] } : undefined)
const isOver = () => refused('Ended', 'That is over already. Look again.')

/** The terms there are, with one of them over from a day on; and none of it, where it has yet to begin by then and nobody ever saw what they were let do. */
const without = (terms: readonly Term[], { id }: HeldBy, day: string): Term[] =>
  terms.flatMap((term) => (term.id !== id ? [term] : term.from !== null && term.from >= day && !term.keeps ? [] : [{ ...term, over: day }]))

/**
 * Refuse what would leave nobody who may keep a position, on any day from
 * today on: this one, or any other there is, as the documents can leave each
 * to somebody else. `change` is what it makes of the terms there are. A day on
 * which nobody could before is no reason, or whoever still may could do
 * nothing until then.
 *
 * Who holds what changes on a day that a term begins or ends, as things are or
 * as they would be. However many days and positions there are, whoever holds
 * something is asked about once for what they hold (`keepingBy`).
 */
const refuseUnlessKept = async (context: RouteContext, { account: { id: me } }: Actor, position: PositionNow, change: (terms: readonly Term[]) => Term[]): Promise<void> => {
  const { all } = await positionsAt(context)
  const before = await termsAt(context.site)
  const after = change(before)
  const days = new Set([today(), ...[...before, ...after].flatMap(({ from, over }) => [from, over]).filter((day): day is string => day !== null && isToCome(day))])
  const by = keepingBy(context)
  for (const kept of new Map([position, ...all].map((one) => [one.id, one])).values()) {
    for (const day of [...days].sort()) {
      if ((await by.anybody(me, kept, after, day)) || !(await by.anybody(me, kept, before, day))) continue
      throw refused('LastKeeper', 'Nobody could say who holds which position after that. Give somebody else a position that lets them first.')
    }
  }
}

/** End what somebody holds. */
export const endByHand = (context: RouteContext, actor: Actor, { id, how }: { id: string; how: LeftOffice }): Promise<void> =>
  keeping(context, actor, async (keeper) => {
    const { tenant } = context.site
    const { all, meetingsSince } = await positionsAt(context)
    const position = all.find((one) => one.holders.some((one) => one.id === id))
    const held = position?.holders.find((one) => one.id === id)
    if (!position || !held) throw (await mayAny(keeper, all, 'Read')) ? isOver() : nobodys()
    if (!(await keeper.may(position, 'Act'))) throw nobodys()
    if (!canEnd(position, held, meetingsSince)) throw byMeetings()
    await refuseUnlessKept(context, actor, position, (terms) => without(terms, held, today()))
    return {
      also: [held.account],
      act: async (tx) => {
        if (!(await end(tx, tenant, { id, how, by: actor.account.id }))) throw isOver()
      },
    }
  })

/** Have a position wait for an address no longer. */
export const forgetWaiting = (context: RouteContext, actor: Actor, id: string): Promise<void> =>
  keeping(context, actor, async (keeper) => {
    const { all } = await positionsAt(context)
    const position = all.find(({ waiting }) => waiting.some((one) => one.id === id))
    if (!position) throw (await mayAny(keeper, all, 'Read')) ? isOver() : nobodys()
    // Also one that meetings say by now: it was never anybody's.
    if (!(await keeper.may(position, 'Act'))) throw nobodys()
    return {
      also: [],
      act: async (tx) => {
        if (!(await stopWaiting(tx, context.site.tenant, id))) throw isOver()
      },
    }
  })

/** One that somebody is elected to, and one that nobody is: what the documents say is most often the same for all of a kind. */
const eachKind = (all: readonly PositionNow[]): PositionNow[] => [all.find(({ elected }) => elected), all.find(({ elected }) => !elected)].filter((one) => one !== undefined)

/** Whether they may do this for any of these, or may give any. */
export const mayAny = async (keeper: Keeper, all: readonly PositionNow[], purpose: 'Show' | 'Read'): Promise<boolean> => {
  for (const position of new Set([...eachKind(all), ...(purpose === 'Read' ? all : [])])) if (await keeper.may(position, purpose)) return true
  return (await keeper.onlyGives()).size > 0
}

/** A position as whoever asks is shown it. */
export interface Seen extends PositionNow {
  /** Whether they may keep it, by what they are here. */
  mayKeep: boolean
  /** Whether they may give it and end it here: a meeting's they may only look at. */
  mayChange: boolean
  /** Whether they may give it to somebody else, and do nothing besides. */
  mayOnlyGive: boolean
  mayChangeUntil: Awaited<ReturnType<Keeper['until']>>
}
const seenBy = async (keeper: Keeper, position: PositionNow, meetingsSince: Date | null, purpose: 'Show' | 'Read'): Promise<Seen> => {
  const mayKeep = await keeper.may(position, purpose)
  const mayOnlyGive = !mayKeep && (await keeper.onlyGives()).has(position.id)
  return { ...position, mayKeep, mayChange: mayKeep && !isMeetings(position, meetingsSince), mayOnlyGive, mayChangeUntil: mayKeep ? await keeper.until(position) : null }
}

/** Everything there is to see here, for whoever may keep or give any of it, and which of it that is. */
export const readPositions = async (context: RouteContext, actor: Actor): Promise<{ all: Seen[]; meetingsSince: Date | null }> => {
  const [keeper, { all, meetingsSince }] = [await keeperOf(context, actor), await positionsAt(context)]
  const those = []
  for (const position of all) those.push(await seenBy(keeper, position, meetingsSince, 'Show'))
  if (!those.some(({ mayKeep, mayOnlyGive }) => mayKeep || mayOnlyGive)) throw nobodys()
  return { all: those, meetingsSince }
}

/** A position with whoever held it before, and what tells this state of it from another. */
export interface SeenWhole {
  position: Seen
  history: Held[]
  version: string
  meetingsSince: Date | null
}
const seenWhole = async (position: Seen, meetingsSince: Date | null, tenant: string): Promise<SeenWhole> => {
  const database = await db()
  return { position, history: await historyOf(database, tenant, position.id), version: await versionOf(database, tenant, position.id), meetingsSince }
}

/** One of them. */
export const readPosition = async (context: RouteContext, actor: Actor, named: { id: string; title?: string }): Promise<SeenWhole> => {
  const keeper = await keeperOf(context, actor)
  const { position, isSeveral, meetingsSince } = await positionAt(context, named)
  if (!position) throw (await mayAny(keeper, (await positionsAt(context)).all, 'Read')) ? noSuch(isSeveral) : nobodys()
  const seen = await seenBy(keeper, position, meetingsSince, 'Read')
  // Whoever kept all of it until now may look at all of it still.
  if (!seen.mayKeep && (await keeper.onlyGives()).size === 0) throw nobodys()
  return seenWhole(seen, meetingsSince, context.site.tenant)
}

/** The same after something was done to it, for whoever did: what they did can be why they may not any more. */
export const positionAfter = async (context: RouteContext, actor: Actor, id: string): Promise<SeenWhole> => {
  const [keeper, { position, meetingsSince }] = [await keeperOf(context, actor), await positionAt(context, { id })]
  if (!position) throw noSuch()
  return seenWhole(await seenBy(keeper, position, meetingsSince, 'Show'), meetingsSince, context.site.tenant)
}

/** Letters as somebody who looks for a name types them: without capitals and marks. */
const folded = (text: string): string => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

export interface Found {
  account: string
  name: string
  username: string | null
}
/** How many are found at once, and how many are asked about for that. */
const FOUND = 20
const ASKED = 60

/** Members in good standing by the name others see, for whoever may keep a position. `more` where there are others. */
export const findMembers = async (context: RouteContext, actor: Actor, looked: string): Promise<{ people: Found[]; more: boolean }> => {
  const { all } = await positionsAt(context)
  if (!(await mayAny(await keeperOf(context, actor), all, 'Read'))) throw nobodys()
  const { tenant } = context.site
  const words = folded(looked).split(/\s+/).filter(Boolean)
  if (words.length === 0) return { people: [], more: false }
  const database = await db()
  const rows = await database
    .select({ id: accounts.id, legalName: accounts.legalName, preferredName: accounts.preferredName })
    .from(accounts)
    .where(and(eq(accounts.tenant, tenant), eq(accounts.emailVerified, true), isNotNull(sql`coalesce(${accounts.preferredName}, ${accounts.legalName})`)))
  const usernames = new Map((await everybodyNamed(database, tenant)).map((one) => [one.id, usernameOf(one).username]))
  const { compare } = new Intl.Collator(context.locale)
  const those = rows
    .flatMap(({ id, ...names }) => {
      const [name, username] = [displayNameOf(names), usernames.get(id) ?? null]
      return name !== null && words.every((word) => folded(`${name} ${username ?? ''}`).includes(word)) ? [{ account: id, name, username }] : []
    })
    .sort((one, other) => compare(one.name, other.name) || compare(one.username ?? '', other.username ?? ''))
  const people: Found[] = []
  const some = those.slice(0, ASKED)
  const memberships = await Promise.all(some.map(({ account }) => askMembership(context, account)))
  for (const [at, one] of some.entries()) {
    const membership = memberships[at]
    if (!membership) throw unknownMembership()
    if (isInStanding(membership.status) || (membership.status === 'organizer' && one.account === actor.account.id)) people.push(one)
  }
  return { people: people.slice(0, FOUND), more: people.length > FOUND || those.length > ASKED }
}

/** What to call everybody who has to do with these: holders, whoever wrote it down, and any others. */
export const namesIn = async (tenant: string, all: readonly Held[], others: readonly (string | undefined)[] = []): Promise<Map<string, string | null>> =>
  displayNamesOf(await db(), tenant, new Set([...others, ...all.flatMap(({ account, givenBy, left }) => [account, givenBy, left?.by])].filter((one): one is string => typeof one === 'string')))
