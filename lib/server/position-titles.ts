import { eq } from 'drizzle-orm'
import { db, type Executor } from './db.ts'
import { ApiError } from './errors.ts'
import { isWithoutNewer } from './policy-deliveries.ts'
import { mayKeepPosition, positionsSaid, type SaidPosition } from './policy.ts'
import { isElectedByName, isOfNoName, nameOf, plainOf, sameIn } from './position-names.ts'
import { changing, electedTo, goByName, holdsNow, keepWhat, positionsKept, termsIn, waitingAt, positionSiteOf, type HeldBy, type Position } from './positions.ts'
import { positionNames, type Keeps } from './schema.ts'
import type { Site } from './site.ts'

/**
 * Which positions there are, by the organization's documents and by who holds
 * what here, and which of them somebody has as every service is told of it.
 *
 * A position is kept by the name it goes by in the documents, and they can
 * have another for it later. So every name they ever had is kept as well, and
 * there is one rule: a position that they had until now and have no more is the
 * one that they never had before with the same title, where exactly one is gone
 * and one has come that are called so, and nobody holds or held that one here.
 * In every other case the two stay two.
 */

/** A position there is here. */
export interface PositionHere extends Position {
  elected: boolean
  /** As the documents have it, where they do. */
  said?: SaidPosition
  /** Whether they had it before, and have it no more. */
  isGone: boolean
}
export interface PositionsHere {
  /** Those that the documents have. */
  said: SaidPosition[]
  /** The same in their order, and then any other that somebody holds or held, or is to. */
  all: PositionHere[]
  /** What a position goes by here that somebody says something of. */
  called: (position: Position) => string
  /** Whether that is all the documents have. Not where they seem to have none and can't be asked yet: see `isWithoutNewer`. */
  isKnown: boolean
}

/**
 * Refuse to write anything down of a position while nobody can say which ones
 * the documents have. It would be kept by whatever name it was sent with,
 * beside the documents' own, and who may write it down is theirs to say, too.
 */
export const refuseUntilKnown = ({ isKnown }: PositionsHere): void => {
  if (isKnown) return
  const message = 'What the organization’s documents say of its positions can’t be found out right now. Try again shortly.'
  throw new ApiError(503, 'ServiceUnavailable', message, { causes: [{ reason: 'DocumentsUnknown', message }] })
}

type Name = Omit<typeof positionNames.$inferSelect, 'tenant'>

/** What is new in these documents: what to keep of each name, and which goes by another from here on. `there` is what somebody holds or held, or is to. */
const learned = (said: readonly Position[], known: readonly Name[], there: readonly Position[]): { names: Name[]; renamed: Map<string, string> } => {
  const isSaid = (id: string) => said.some((one) => one.id === id)
  const gone = known.filter((one) => one.isSaid && !isSaid(one.id))
  const come = said.filter(({ id }) => !known.some((one) => one.id === id && one.goesBy === null))
  const renamed = new Map<string, string>()
  for (const was of gone) {
    const [those, others] = [come, gone].map((some) => some.filter(({ title }) => plainOf(title) === plainOf(was.title)))
    // A name that was this one's own before is that again.
    const isAnothers = ({ id }: Position) => there.some((one) => one.id === id) || known.some((one) => one.id === id && one.goesBy !== was.id)
    if (those.length === 1 && others.length === 1 && !isAnothers(those[0])) renamed.set(was.id, those[0].id)
  }
  const now = [
    ...known.filter(({ id }) => !isSaid(id)).map((one) => ({ ...one, isSaid: false, goesBy: renamed.get(one.goesBy ?? one.id) ?? one.goesBy })),
    ...said.map(({ id, title }) => ({ id, title, isSaid: true, goesBy: null })),
  ]
  const isKnown = (name: Name) => known.some((one) => one.id === name.id && one.title === name.title && one.isSaid === name.isSaid && one.goesBy === name.goesBy)
  return { names: now.filter((name) => !isKnown(name)), renamed }
}

/** What the documents of a small organization would have, where there are none: whoever presides, whoever stands in for them, whoever writes and whoever keeps the money, as Robert's Rules have it. */
const USUAL: readonly Position[] = [
  { id: 'president', title: 'President' },
  { id: 'vice-president', title: 'Vice President' },
  { id: 'secretary', title: 'Secretary' },
  { id: 'treasurer', title: 'Treasurer' },
]

/**
 * The positions there are, for whoever reads or changes who holds what: from
 * here on, everything there is of one of the documents' goes by the name they
 * have for it. Documents that have none say nothing of any.
 */
export const positionsHere = async (site: Site): Promise<PositionsHere> => {
  const { tenant } = site
  // First, as what they say can come in between: then it is asked for once more, rather than taken for nothing.
  const isWithout = await isWithoutNewer(site)
  // Two documents can each have one by the same name: the first says what it is.
  const said = (await positionsSaid(site)).filter(({ id }, at, all) => all.findIndex((one) => one.id === id) === at)
  const database = await db()
  const look = async (from: Executor) => {
    const kept = [...(await positionsKept(from, tenant)), ...(await waitingAt(from, tenant)).map(({ position }) => position)]
    const known = (await from.select().from(positionNames).where(eq(positionNames.tenant, tenant))).map(({ id, title, isSaid, goesBy }) => ({ id, title, isSaid, goesBy }))
    return { kept, known, ...(said.length > 0 ? learned(said, known, kept) : { names: [], renamed: new Map<string, string>() }) }
  }
  let now = await look(database)
  if (now.names.length > 0)
    now = await database.transaction(async (tx) => {
      await changing(tx, tenant)
      // Somebody else may have done it meanwhile.
      const { names, renamed } = await look(tx)
      for (const [before, name] of renamed) await goByName(tx, tenant, before, name)
      for (const { id, ...name } of names) await tx.insert(positionNames).values({ tenant, id, ...name }).onConflictDoUpdate({ target: [positionNames.tenant, positionNames.id], set: name })
      return look(tx)
    })
  const { kept, known } = now
  const isSaid = (id: string) => said.some((one) => one.id === id)
  const gone = said.length > 0 ? known.filter(({ id, goesBy }) => goesBy === null && !isSaid(id)) : []
  const others = new Map([...(said.length === 0 ? USUAL : []), ...kept].filter(({ id }) => !isSaid(id)).map((one) => [one.id, one]))
  const elected = await electedTo(database, tenant)
  // One beside the documents' own that is called as one of theirs is given as that one is.
  const isElected = ({ id, title }: Position) => elected.has(id) || isElectedByName(title) || said.some((one) => one.elected && plainOf(one.title) === plainOf(title))
  return {
    said,
    isKnown: said.length > 0 || !isWithout,
    all: [
      ...said.map((one) => ({ id: one.id, title: one.title, elected: one.elected, said: one, isGone: false })),
      ...[...others.values()].map((one) => ({ ...one, elected: isElected(one), isGone: gone.some(({ id }) => id === one.id) })),
    ],
    called: (position) => {
      const { id } = position
      if (isSaid(id) || others.has(id)) return id
      const before = known.find((one) => one.id === id)
      if (before) return before.goesBy ?? id
      const same = sameIn([...said, ...others.values(), ...gone.filter((one) => !others.has(one.id))], position)?.id
      return same !== undefined && isSaid(same) ? same : id
    },
  }
}

/** What the service that keeps the membership calls somebody who is a member, new or not. */
const MEMBERS: readonly (string | null)[] = ['active', 'probationary']
export const isInStanding = (status: string | null): boolean => MEMBERS.includes(status)
/** Whoever sets the organization up, and is not a member yet: an officer until they are done. */
const SETS_UP = 'organizer'

/** What a position is called now. */
export const titleIn = (said: readonly Position[], position: Position): string => said.find(({ id }) => id === position.id)?.title ?? position.title

/** Which of these somebody may say who holds by a position of this title, and not by what they are besides. */
const keepsBy = async (site: Site, user: string, besides: readonly string[], title: string, all: readonly PositionHere[]): Promise<Keeps | null> => {
  const lets = async (roles: string[], position: PositionHere) => (await mayKeepPosition(site, { user, roles, position, elected: position.elected, purpose: 'Show' })).allowed
  let some = 0
  for (const position of all) if ((await lets([...besides, title], position)) && !(await lets([...besides], position))) some += 1
  return some === 0 ? null : some === all.length ? 'all' : 'some'
}

/**
 * Keep what somebody is let do by what they hold, as they are seen to hold it
 * in good standing. Documents can leave it to somebody else tomorrow, and
 * position-keeping.ts goes by what is kept. Whoever was let do all of it by
 * other documents before is no longer the last one who was.
 */
const see = async (site: Site, account: string, besides: readonly string[], holds: readonly HeldBy[]): Promise<void> => {
  const [{ said, all, isKnown }, database] = [await positionsHere(site), await db()]
  // By their rule, and not by this service's own: it is for good.
  if (!isKnown) return
  const seen: Record<'all' | 'some', string[]> = { all: [], some: [] }
  for (const { id, position, keeps: known } of holds) {
    const keeps = known === 'all' ? null : await keepsBy(site, account, besides, titleIn(said, position), all)
    if (keeps === 'all' || (keeps === 'some' && known === null)) seen[keeps].push(id)
  }
  const [begun, before] = [[...seen.all, ...seen.some], [] as string[]]
  if (begun.length === 0) return
  for (const { id, position, keeps } of await termsIn(database, site.tenant)) if (keeps === 'all' && (await keepsBy(site, account, [], titleIn(said, position), all)) !== 'all') before.push(id!)
  await keepWhat(database, site.tenant, 'before', before)
  await keepWhat(database, site.tenant, 'all', seen.all)
  await keepWhat(database, site.tenant, 'some', seen.some)
}

/** What the documents say, or nothing where they can't be asked: a position is then called as it was when somebody was given it. */
const orElse = async <T>(asked: Promise<T>, none: T): Promise<T> => {
  try {
    return await asked
  } catch (error) {
    if (!(error instanceof ApiError)) throw error
    return none
  }
}

/**
 * Somebody's roles, as every service is told of them in their `membership`:
 * what the service that keeps the membership says they are, and the positions
 * they hold here by their titles, each once.
 *
 * Only of somebody whose membership is one, and not on hold: whoever is no
 * member any more has nothing by a position either, whatever is written down
 * here. And where nobody can say whether they are one, nothing is said of it.
 *
 * Once the service that keeps the membership has handed over who held what
 * (`takeFounding`), it is asked for committees alone, and what it still says of
 * a position is left out: nobody would ever end it there. `supposed` is what
 * they are to hold for that, in place of what they do.
 */
export const rolesWith = async (site: Site, account: string, { status, roles }: { status: string | null; roles: string[] }, supposed?: readonly Position[]): Promise<string[]> => {
  const [database, { tenant }] = [await db(), site]
  const [{ foundedAt }, said] = [await positionSiteOf(database, tenant), await orElse(positionsSaid(site), [])]
  const ours = new Set([...said, ...(await positionsKept(database, tenant))].flatMap(({ id, title }) => [plainOf(id), plainOf(title)]))
  const besides = roles.filter((role) => !ours.has(plainOf(role)) && !isOfNoName(role))
  const held = supposed || !isInStanding(status) ? [] : await holdsNow(database, tenant, account)
  if (held.some(({ keeps }) => keeps !== 'all')) await orElse(see(site, account, besides, held), undefined)
  const holds = isInStanding(status) ? (supposed ?? held.map(({ position }) => position)) : []
  const all = [...holds.map((position) => titleIn(said, position)), ...(foundedAt !== null && status !== SETS_UP ? besides : roles)]
  return all.filter((role, at) => all.findIndex((other) => nameOf(other) === nameOf(role)) === at)
}
