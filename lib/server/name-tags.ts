import { and, asc, desc, eq, inArray, sql, type SQL } from 'drizzle-orm'
import { displayNameOf, nameFrom } from '@fairgarden/id/lib/display-name'
import { OWN_TRAY, type Move } from '@fairgarden/id/lib/tag/trays'
import { colorCalled, type Colored } from '@fairgarden/id/lib/tag/colors'
import { tellsLegalName } from '@fairgarden/id/lib/username'
import { displayNamesOf, everybodyNamed, findAccount, type Account } from './accounts.ts'
import type { Actor } from './checks.ts'
import type { Membership } from './claims.ts'
import type { Service } from './config.ts'
import type { Database, Executor } from './db.ts'
import { ApiError } from './errors.ts'
import { sameHolder } from './passing.ts'
import { accounts, nameTagBatches, nameTags, nameTagTrayCards, nameTagTrays, type StoredTagColor, type StoredTagSize, type TagMedium } from './schema.ts'
import { standing } from './standing.ts'
import { standingOf, type Named } from './usernames.ts'

/**
 * Name tags: whose were made, by whom, when, for what, and what they say.
 *
 * Whoever checks people's details makes them (api-name-tags.ts). A tag has the
 * name somebody goes by and the address of their page at the service that
 * keeps the membership, so it is only for somebody who has a username, and
 * who is a member as that service has it, asked each time. What a tag says is
 * kept as it was made, as it hangs around somebody's neck: when they go by
 * another name, or their address is another, or the color that the
 * organization's documents give it, it can be told from that that it wants
 * making again. Roles are asked for with the membership and kept nowhere, but
 * for the one that a tag says. The drawing is done in the browser (lib/tag/).
 */

/**
 * The name for somebody's tag, with their username; undefined for somebody
 * who can have none. Their legal name is only on one where they said yes to
 * it being in their username: without a preferred name it is what they go by,
 * and no reason to have it told to whoever reads a tag.
 */
export const taggable = (person: Named): { name: string; username: string } | undefined => {
  const { username } = standingOf(person)
  const name = displayNameOf(person)
  if (username === null || name === null) return undefined
  if (nameFrom(person.preferredName) !== null) return { name, username }
  return person.usernameAgreed && tellsLegalName(username, name) ? { name, username } : undefined
}

/** Where somebody's page is, at the service that keeps the membership: as that has it itself. Undefined where it has no address. */
export const addressOf = ({ url }: Pick<Service, 'url'>, username: string): string | undefined => url && `${url}/${encodeURIComponent(username)}`

/** What that service calls somebody who is a member, new or not: one on hold, or an advisor from outside, is none. */
const MEMBERS: readonly (string | null)[] = ['active', 'probationary']
export const isMember = ({ status }: Membership): boolean => MEMBERS.includes(status)

/** The last tag of somebody's, and whether it has another name or address than one would now. Its color is for whoever knows what they are now. */
export interface LastTag extends Colored {
  madeAt: Date
  outdated: boolean
}
export interface Candidate {
  id: string
  name: string
  username: string
  last: LastTag | null
}

type TagRow = typeof nameTags.$inferSelect
type AsNow = { name: string; username: string }
const isOutdated = (service: Service, { name, username, address }: Pick<TagRow, 'name' | 'username' | 'address'>, now: AsNow): boolean =>
  name !== now.name || username !== now.username || address !== addressOf(service, now.username)

export const coloredAs = ({ color, role }: Pick<TagRow, 'color' | 'role'>): Colored => ({ color: colorCalled(color), role })

/** Some of the tags on a site as they were made, the last batch first. Those of an account go as it passes on, so none is of whoever had one before. */
const tagsIn = async (database: Executor, tenant: string, which?: SQL): Promise<(TagRow & { madeAt: Date })[]> => {
  const rows = await database
    .select({ tag: nameTags, madeAt: nameTagBatches.madeAt, passedOnAt: accounts.passedOnAt })
    .from(nameTags)
    .innerJoin(nameTagBatches, and(eq(nameTagBatches.tenant, nameTags.tenant), eq(nameTagBatches.id, nameTags.batchId)))
    .innerJoin(accounts, and(eq(accounts.tenant, nameTags.tenant), eq(accounts.id, nameTags.accountId)))
    .where(and(eq(nameTags.tenant, tenant), which))
    .orderBy(desc(nameTagBatches.madeAt), asc(nameTags.batchId), asc(nameTags.place))
  return rows.filter(({ tag, passedOnAt }) => sameHolder(tenant, tag.accountId, passedOnAt)).map(({ tag, madeAt }) => ({ ...tag, madeAt }))
}

/** Letters as somebody who looks for a name types them: without capitals and marks. */
const folded = (text: string): string => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

/**
 * Whom a tag can be made for, as far as is known here, which is not whether
 * they are members: everybody whose name or username has `looked` in it, and
 * with nothing to look for, everybody. Those who have no tag, or one with
 * another name or address than theirs, come first. Of the others nobody knows
 * here whether they want one: that is for whoever asks what they are now.
 */
export const candidates = async (database: Executor, tenant: string, service: Service, { looked, locale }: { looked: string | undefined; locale: string }): Promise<Candidate[]> => {
  const everybody = (await everybodyNamed(database, tenant)).flatMap((person) => {
    const now = taggable(person)
    return now ? [{ id: person.id, ...now }] : []
  })
  // The last of somebody's comes first, so it is put there last.
  const last = new Map((await tagsIn(database, tenant)).reverse().map((tag) => [tag.accountId, tag]))
  const words = folded(looked ?? '').split(/\s+/).filter(Boolean)
  const wants = ({ last: tag }: Candidate) => tag === null || tag.outdated
  const { compare } = new Intl.Collator(locale)
  return everybody
    .map(({ id, name, username }): Candidate => {
      const tag = last.get(id)
      return { id, name, username, last: tag ? { madeAt: tag.madeAt, outdated: isOutdated(service, tag, { name, username }), ...coloredAs(tag) } : null }
    })
    .filter((one) => words.every((word) => folded(`${one.name} ${one.username}`).includes(word)))
    .sort((one, other) => Number(wants(other)) - Number(wants(one)) || compare(one.name, other.name) || compare(one.username, other.username))
}

/** What a batch is made for. */
export interface MadeFor {
  medium: TagMedium
  tray: string | null
  size: StoredTagSize
  withSince: boolean
}

export interface ToMake extends Colored {
  id: string
  name: string
  username: string
  since: Date | null
}

const by = ({ sessionUid }: Actor) => ({ type: 'Session', uid: sessionUid }) as const
/** Why no tag was made of a name: it is another by now. */
export const CHANGED = { reason: 'DetailChanged', message: 'They go by another name now, or have another username.' }

/**
 * Keep that these tags were made, all of them or none: with their names as
 * they are now, which is as whoever makes them was shown them. False where
 * there are some under that name already, and nothing is changed.
 */
export const makeBatch = (database: Database, actor: Actor, service: Service, id: string, what: MadeFor, people: readonly ToMake[]): Promise<boolean> => {
  const { tenant, id: me } = actor.account
  return standing(
    database,
    actor.account,
    by(actor),
    async (tx) => {
      const [made] = await tx.insert(nameTagBatches).values({ tenant, id, madeBy: me, ...what }).onConflictDoNothing().returning({ id: nameTagBatches.id })
      if (!made) return false
      const causes = []
      for (const [place, { id: whose, name, username }] of people.entries()) {
        const account = await findAccount(tx, tenant, whose)
        const now = account && taggable(account)
        if (now?.name !== name || now.username !== username) causes.push({ field: `spec.people.${place}`, ...CHANGED })
      }
      if (causes.length > 0) throw new ApiError(409, 'Conflict', 'Some of them have changed since. Look at them again.', { causes })
      await tx.insert(nameTags).values(
        people.map(({ id: accountId, name, username, since, color, role }, place) => ({
          tenant,
          batchId: id,
          accountId,
          place,
          name,
          username,
          address: addressOf(service, username)!,
          memberSince: what.withSince ? since : null,
          color: color.toLowerCase() as StoredTagColor,
          role,
        }))
      )
      return true
    },
    people.map((one) => one.id)
  )
}

export interface Batch extends MadeFor {
  id: string
  madeAt: Date
  madeBy: string
  /** The name whoever made them goes by; null for somebody who has no account here any more. */
  by: string | null
}

const toBatch = ({ id, madeAt, madeBy, medium, tray, size, withSince }: typeof nameTagBatches.$inferSelect, names: ReadonlyMap<string, string | null>): Batch => ({
  id,
  madeAt,
  madeBy,
  by: names.get(madeBy) ?? null,
  medium,
  tray,
  size,
  withSince,
})

/** How many of those made before are listed. */
const LISTED = 20
/** What everybody on a site goes by now, for whoever can have a tag as far as is known here. */
const namesNow = async (database: Executor, tenant: string): Promise<Map<string, string>> =>
  new Map((await everybodyNamed(database, tenant)).flatMap((person) => {
    const now = taggable(person)
    return now ? [[person.id, now.name]] : []
  }))

/**
 * The last that were made, each with whom for: by the names they go by now, as
 * one that somebody left behind is nobody's to read. One that is of nobody who
 * can have a tag now is not among them, as there is nothing to print of it.
 */
export const batchesIn = async (database: Executor, tenant: string): Promise<(Batch & { people: string[] })[]> => {
  const some = sql`exists (select 1 from ${nameTags} where ${nameTags.tenant} = ${nameTagBatches.tenant} and ${nameTags.batchId} = ${nameTagBatches.id})`
  const rows = await database.select().from(nameTagBatches).where(and(eq(nameTagBatches.tenant, tenant), some)).orderBy(desc(nameTagBatches.madeAt), asc(nameTagBatches.id)).limit(LISTED)
  if (rows.length === 0) return []
  const tags = await tagsIn(database, tenant, inArray(nameTags.batchId, rows.map(({ id }) => id)))
  const names = await displayNamesOf(database, tenant, new Set(rows.map(({ madeBy }) => madeBy)))
  const now = await namesNow(database, tenant)
  return rows
    .map((row) => ({ ...toBatch(row, names), people: tags.flatMap(({ batchId, accountId }) => (batchId === row.id ? (now.get(accountId) ?? []) : [])) }))
    .filter(({ people }) => people.length > 0)
}

export interface Tagged {
  account: Account
  tag: TagRow
  /** Whether it has another name or address than one would now. */
  outdated: boolean
}
/** One batch, with each tag as it was made and whose it is as they are now. */
export const findBatch = async (database: Executor, tenant: string, service: Service, id: string): Promise<(Batch & { tags: Tagged[] }) | undefined> => {
  const [row] = await database.select().from(nameTagBatches).where(and(eq(nameTagBatches.tenant, tenant), eq(nameTagBatches.id, id)))
  if (!row) return undefined
  const kept = await tagsIn(database, tenant, eq(nameTags.batchId, id))
  const names = await displayNamesOf(database, tenant, new Set([row.madeBy]))
  const tags = await Promise.all(
    kept.map(async (tag): Promise<Tagged[]> => {
      const account = await findAccount(database, tenant, tag.accountId)
      if (!account) return []
      const now = taggable(account)
      return [{ account, tag, outdated: !now || isOutdated(service, tag, now) }]
    })
  )
  return tags.flat().length > 0 ? { ...toBatch(row, names), tags: tags.flat() } : undefined
}

/** Keep that the address was written to the chip in somebody's tag, or that it was not after all. False where there is no such tag. */
export const keepChip = async (database: Executor, tenant: string, batchId: string, username: string, written: boolean): Promise<boolean> => {
  const kept = await database
    .update(nameTags)
    .set({ chipWrittenAt: written ? sql`now()` : null })
    .where(and(eq(nameTags.tenant, tenant), eq(nameTags.batchId, batchId), eq(nameTags.username, username)))
    .returning({ place: nameTags.place })
  return kept.length > 0
}

/** When tags were made for somebody, for them to see: the last first, and nothing else of them. */
export const madeFor = async (database: Executor, { tenant, id }: Pick<Account, 'tenant' | 'id'>): Promise<Date[]> =>
  (await tagsIn(database, tenant, eq(nameTags.accountId, id))).map(({ madeAt }) => madeAt)

/** A tray of an organization's own, in millimeters. */
export interface OwnLayout {
  paper: { width: number; height: number }
  upright: boolean
  inInches: boolean
  cards: { left: number; top: number }[]
}
export interface KeptTray {
  tray: string
  move: Move
  layout: OwnLayout | null
  /** Whether somebody has seen that the cards are printed where they lie, and saved how far everything is moved for that. */
  checked: boolean
  /** Of what is kept; null for a tray nothing is kept of. */
  version: string | null
}

const versionOf = (updatedAt: Date): string => updatedAt.getTime().toString(36)
/** Thousandths of a millimeter, so that an inch is a whole number of them. */
const [toKept, fromKept] = [(millimeters: number) => Math.round(millimeters * 1000), (kept: number) => kept / 1000]

/**
 * A tray that is known has a row once its position is saved, also as it came.
 * One of their own has it from when it was measured, and so another one says
 * that its position was saved after that. It is no tray.
 */
const OWN_CHECKED = `${OWN_TRAY}-checked`

/** What is kept of the trays of a site: nothing of one that nobody has set up. */
export const traysOf = async (database: Executor, tenant: string): Promise<KeptTray[]> => {
  const all = await database.select().from(nameTagTrays).where(eq(nameTagTrays.tenant, tenant))
  const rows = all.filter(({ tray }) => tray !== OWN_CHECKED)
  const cards = await database.select().from(nameTagTrayCards).where(eq(nameTagTrayCards.tenant, tenant)).orderBy(asc(nameTagTrayCards.place))
  return rows.map(({ tray, moveRight, moveDown, paperWidth, paperHeight, upright, inInches, updatedAt }) => ({
    tray,
    move: { right: moveRight, down: moveDown },
    layout:
      paperWidth === null || paperHeight === null
        ? null
        : {
            paper: { width: fromKept(paperWidth), height: fromKept(paperHeight) },
            upright: upright === true,
            inInches: inInches === true,
            cards: cards.filter((card) => card.tray === tray).map(({ fromLeft, fromTop }) => ({ left: fromKept(fromLeft), top: fromKept(fromTop) })),
          },
    checked: tray !== OWN_TRAY || all.length > rows.length,
    version: versionOf(updatedAt),
  }))
}

/**
 * Keep how far a tray is moved, and how one of a site's own is laid out, which
 * wants checking again once it is another. `version` is of what whoever
 * changes it was shown, or null: two people who do it at once do not undo each
 * other.
 */
export const saveTray = (database: Database, actor: Actor, tray: string, version: string | null, { move, layout, checked }: Pick<KeptTray, 'move' | 'layout' | 'checked'>): Promise<void> => {
  const { tenant } = actor.account
  return standing(database, actor.account, by(actor), async (tx) => {
    const mine = and(eq(nameTagTrays.tenant, tenant), eq(nameTagTrays.tray, tray))
    await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${`fg-id name tag tray ${tenant} ${tray}`}, 0))`)
    const [now] = await tx.select({ updatedAt: nameTagTrays.updatedAt }).from(nameTagTrays).where(mine)
    if ((now ? versionOf(now.updatedAt) : null) !== version) throw new ApiError(409, 'Conflict', 'Somebody else has just changed this tray. Look at it again.', { causes: [{ reason: 'TrayChanged' }] })
    const own = layout ? { paperWidth: toKept(layout.paper.width), paperHeight: toKept(layout.paper.height), upright: layout.upright, inInches: layout.inInches } : {}
    // By the clock and not the transaction, so that a second change is another version than the first.
    const kept = { moveRight: move.right, moveDown: move.down, ...own, updatedAt: sql`clock_timestamp()` }
    await tx.insert(nameTagTrays).values({ tenant, tray, ...kept }).onConflictDoUpdate({ target: [nameTagTrays.tenant, nameTagTrays.tray], set: kept })
    if (!layout) return
    if (checked) await tx.insert(nameTagTrays).values({ tenant, tray: OWN_CHECKED }).onConflictDoNothing()
    else await tx.delete(nameTagTrays).where(and(eq(nameTagTrays.tenant, tenant), eq(nameTagTrays.tray, OWN_CHECKED)))
    await tx.delete(nameTagTrayCards).where(and(eq(nameTagTrayCards.tenant, tenant), eq(nameTagTrayCards.tray, tray)))
    await tx.insert(nameTagTrayCards).values(layout.cards.map(({ left, top }, place) => ({ tenant, tray, place, fromLeft: toKept(left), fromTop: toKept(top) })))
  })
}
