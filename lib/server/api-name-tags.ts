import { API_GROUP, GROUP_VERSION } from '@fairgarden/id/lib/api/group'
import * as api from '@fairgarden/id/lib/api/schemas'
import { nameFrom } from '@fairgarden/id/lib/display-name'
import { isColoredAs, type Colored } from '@fairgarden/id/lib/tag/colors'
import { MOST_AT_A_TIME, TAG_SIZES } from '@fairgarden/id/lib/tag/size'
import { OWN_TRAY, QUARTERS, TRAY_NAMES, trayOf } from '@fairgarden/id/lib/tag/trays'
import { usernameIn } from '@fairgarden/id/lib/username'
import { findAccount, findAccountByUsername, type Account } from './accounts.ts'
import { authorized, checker, stillHere, type May } from './api-access.ts'
import { list, success } from './api-resources.ts'
import { defineRoute, type Route, type RouteContext } from './api-route.ts'
import type { Actor } from './checks.ts'
import { fetchMembership, type Membership } from './claims.ts'
import { ACCOUNT_CLIENT_ID, type Service } from './config.ts'
import { db } from './db.ts'
import { ApiError, invalid } from './errors.ts'
import { batchesIn, candidates, CHANGED, coloredAs, findBatch, isMember, keepChip, madeFor, makeBatch, saveTray, taggable, traysOf, type KeptTray, type MadeFor, type OwnLayout, type Tagged, type ToMake, type Candidate } from './name-tags.ts'
import { membersServiceOf } from './organization.ts'
import { tagColorFor } from './policy.ts'
import { currentSigningKey } from './provider.ts'

/**
 * Making name tags, over the API: see name-tags.ts for what one is.
 *
 * It is for whoever may say that a preferred name was checked, by the
 * organization's documents: they know who is who, and what each goes by. Where
 * no service keeps the membership there is none of it, as a tag has no address
 * to lead to. Who is a member is asked of that service, by this one as itself,
 * of everybody before they are listed, as tags are made and again as they are
 * read: whoever makes them reads no name here that members don't read of each
 * other there. Of somebody who is none it says that there can be no tag, and
 * not why.
 *
 * What color a tag has is for the organization's documents to say, by the
 * roles that come with the membership. They are asked at the same moments, of
 * members alone, and of anybody's roles nothing is told but the one that is on
 * their tag.
 */

const nobodys = () => new ApiError(403, 'Forbidden', 'Making name tags is for somebody else here.')

/** Another reason than that nobody can say whether whoever asks may do this: the page says which. */
const UNKNOWN = 'Where who is a member can’t be found out now, a cause has the reason `MembershipUnknown`, and `ColorUnknown` where the organization’s documents can’t be asked what color a tag has; otherwise it is whether they may do this'
const membersUnknown = () => {
  const message = 'Who is a member can’t be checked right now. Try again shortly.'
  return new ApiError(503, 'ServiceUnavailable', message, { causes: [{ reason: 'MembershipUnknown', message }] })
}

const colorUnknown = () => {
  const message = 'What color name tags have can’t be found out right now. Try again shortly.'
  return new ApiError(503, 'ServiceUnavailable', message, { causes: [{ reason: 'ColorUnknown', message }] })
}

type Maker = Actor & { may: May; service: Service }
/** Whoever is signed in, where they may make name tags. */
const maker = async (context: RouteContext, verb: Parameters<typeof checker>[1], resource: string, purpose: 'Show' | 'Read' | 'Act', options?: { name?: string; subresource?: string }): Promise<Maker> => {
  const actor = await checker(context, verb, resource, options)
  const service = membersServiceOf(context.services)
  if (!service?.url || !(await actor.may('verifying', 'preferred_name', purpose))) throw nobodys()
  return { ...actor, service }
}

/** What each of these is to the service that keeps the membership, asked all at once. Refused where it does not say of any. */
const membershipsOf = async ({ site, services }: RouteContext, ids: readonly string[]): Promise<Map<string, Membership>> => {
  const signingJwk = await currentSigningKey(site)
  const client = { id: ACCOUNT_CLIENT_ID, name: site.name }
  const answers = await Promise.all(ids.map(async (id) => [id, await fetchMembership({ site, services, subject: id, client, signingJwk })] as const))
  return new Map(
    answers.map(([id, membership]) => {
      if (!membership) throw membersUnknown()
      return [id, membership]
    })
  )
}

/** What color the tag of each of these who is a member has now, and for which role. Refused where the documents can't be asked. */
const colorsOf = async ({ site }: RouteContext, memberships: ReadonlyMap<string, Membership>): Promise<Map<string, Colored>> => {
  // Many have the same roles, and most have none: each is asked once.
  const answers = new Map<string, Promise<Colored | undefined>>()
  const colors = new Map<string, Colored>()
  for (const [id, membership] of memberships) {
    if (!isMember(membership)) continue
    const { roles } = membership
    const key = JSON.stringify(roles)
    const asking = answers.get(key) ?? tagColorFor(site, roles)
    answers.set(key, asking)
    const color = await asking
    if (!color) throw colorUnknown()
    colors.set(id, color)
  }
  return colors
}

const isChecked = ({ verified, preferredName }: Account): boolean => (nameFrom(preferredName) === null ? verified.legal_name : verified.preferred_name)
const isLocked = ({ locks }: Account): boolean => locks.preferred_name !== undefined

/** How many are found at a time. */
const FOUND = 25
/** How many times that service is asked for them, about as many each time. After that it is for whoever looks to go on. */
const TIMES = 4
/** While there is nobody yet it goes on by itself, for as long as somebody waits for a page: in milliseconds. */
const WAITED = 5_000
/** Whether the tag that somebody has is as it would be now. Nobody has to be asked to make that one again. */
const isRight = ({ last }: Candidate, now: Colored): boolean => last !== null && !last.outdated && isColoredAs(last, now)

export const createNameTagSearch = defineRoute({
  method: 'POST',
  path: 'nametagsearches',
  verb: 'create',
  operationId: 'createNameTagSearch',
  summary: 'Find whom a name tag can be made for',
  description:
    'Members in good standing with a username: by the name they go by or that username, or without one, whoever has no tag, or one that is not as it would be now. The service that keeps the membership is asked of each before they are listed. Nobody is who goes by their legal name and has not said that it may be in their username, as a tag would tell it. Nothing is made by it: it is sent in the body so that the name is in no log.',
  security: 'session',
  body: api.NameTagSearchCreate,
  responses: {
    200: { description: `Those without a tag, or with another name or address on it than theirs, first; ${FOUND} at most`, schema: api.NameTagSearch },
    403: { description: 'Making name tags is for somebody else', schema: api.Status },
    503: { description: `Nobody is listed. ${UNKNOWN}`, schema: api.Status },
  },
  async handle(context, { spec }) {
    const making = await maker(context, 'create', 'nametagsearches', 'Show')
    const { tenant, id: me } = making.account
    const database = await db()
    const looked = spec.name?.trim() || undefined
    const all = await candidates(database, tenant, making.service, { looked, locale: context.locale })
    const members: (Candidate & { now: Colored })[] = []
    let at = spec.from ?? 0
    const began = performance.now()
    const goesOn = (time: number) => time < TIMES || (members.length === 0 && performance.now() - began < WAITED)
    for (let time = 0; goesOn(time) && members.length < FOUND && at < all.length; time += 1) {
      const some = all.slice(at, at + FOUND)
      const colors = await colorsOf(context, await membershipsOf(context, some.map(({ id }) => id)))
      for (const one of some) {
        if (members.length === FOUND) break
        at += 1
        const now = colors.get(one.id)
        // Everybody was asked about, as roles change without a word to anybody here. Those whose tag is right are only for whoever looks for them.
        if (now && (looked || !isRight(one, now))) members.push({ ...one, now })
      }
    }
    // Read after that, which can take a while.
    const people = await Promise.all(
      members.map(async (one) => {
        const { id, name, username, last } = one
        const account = await findAccount(database, tenant, id)
        const now = account && taggable(account)
        // Gone by now, or somebody else's, or they go by another name.
        if (now?.name !== name || now.username !== username) return []
        return [{ username, person: name, checked: isChecked(account!), locked: isLocked(account!), own: id === me, ...one.now, last: last && { madeTimestamp: last.madeAt.toISOString(), outdated: !isRight(one, one.now) } }]
      })
    )
    await stillHere(making)
    const body: api.NameTagSearch = { apiVersion: GROUP_VERSION, kind: 'NameTagSearch', status: { people: people.flat(), next: at < all.length ? at : null } }
    return { status: 200, body }
  },
})

const KINDS = { tray: 'Tray', pictures: 'Pictures', fold: 'Fold', sheets: 'Sheets' } as const
const toApiOn = ({ medium, tray, size }: MadeFor): api.TagOn => {
  if (medium === 'tray') return { kind: 'Tray', tray: tray! }
  return medium === 'pictures' ? { kind: 'Pictures' } : { kind: KINDS[medium], size: size === 'neck' ? 'Neck' : 'Card' }
}
const fromApiOn = (on: api.TagOn): Omit<MadeFor, 'withSince'> => {
  if (on.kind === 'Tray') return { medium: 'tray', tray: on.tray, size: 'card' }
  if (on.kind === 'Pictures') return { medium: 'pictures', tray: null, size: 'card' }
  return { medium: on.kind === 'Fold' ? 'fold' : 'sheets', tray: null, size: on.size === 'Neck' ? 'neck' : 'card' }
}

/** Whether there is such a tray: one of those there are, or their own where they measured one. */
const hasTray = async (tenant: string, name: string): Promise<boolean> => trayOf(name) !== undefined || (name === OWN_TRAY && (await traysOf(await db(), tenant)).some(({ layout }) => layout !== null))

type TagsNow = Pick<api.NameTagBatch['status'], 'tags' | 'outdated' | 'impossible'>
/** The tags of a batch by how each stands now. A name that somebody has left behind is on none of them, and is not told with it. */
const toApiTags = (colors: ReadonlyMap<string, Colored>, me: string, tagged: readonly Tagged[]): TagsNow => {
  const sorted: TagsNow = { tags: [], outdated: [], impossible: [] }
  for (const { account, tag, outdated } of tagged) {
    const now = taggable(account)
    // Only a member has one.
    const color = colors.get(account.id)
    if (!now || !color) sorted.impossible.push({ person: now?.name === tag.name ? tag.name : null })
    else if (outdated || !isColoredAs(coloredAs(tag), color)) sorted.outdated.push({ username: now.username, person: now.name, reason: outdated ? 'DetailChanged' : 'ColorChanged' })
    else {
      sorted.tags.push({
        username: tag.username,
        person: tag.name,
        address: tag.address,
        memberSince: tag.memberSince?.toISOString() ?? null,
        checked: isChecked(account),
        locked: isLocked(account),
        own: account.id === me,
        chipTimestamp: tag.chipWrittenAt?.toISOString() ?? null,
        ...color,
      })
    }
  }
  return sorted
}

const noSuch = () => new ApiError(404, 'NotFound', 'There are no such name tags.')

/** A batch as it is now: it is asked again who of them is still a member, and what color their tag has. */
const readBatch = async (context: RouteContext, making: Maker, id: string): Promise<api.NameTagBatch> => {
  const { tenant, id: me } = making.account
  const read = async () => {
    const batch = await findBatch(await db(), tenant, making.service, id)
    if (!batch) throw noSuch()
    return batch
  }
  const colors = await colorsOf(context, await membershipsOf(context, (await read()).tags.map(({ account }) => account.id)))
  // Read after that, which can take a while: an account may be gone by then, or somebody else's.
  const batch = await read()
  return {
    apiVersion: GROUP_VERSION,
    kind: 'NameTagBatch',
    metadata: { name: batch.id, creationTimestamp: batch.madeAt.toISOString() },
    spec: { on: toApiOn(batch), memberSince: batch.withSince },
    status: { by: batch.by, ...toApiTags(colors, me, batch.tags), may: { lock: await making.may('locking', 'preferred_name', 'Show') } },
  }
}

export const createNameTagBatch = defineRoute({
  method: 'POST',
  path: 'nametagbatches',
  verb: 'create',
  operationId: 'createNameTagBatch',
  summary: 'Make name tags',
  description: `For ${MOST_AT_A_TIME} people at most, or fewer, and for all of them or none. Each has the name that they go by and the address of their page at the service that keeps the membership, which is asked whether they are a member, since when, and with which roles: the organization’s documents say what color a tag has for those. It is kept what each says, by whom it was made, when and for what. The sides are drawn by the page.`,
  security: 'session',
  body: api.NameTagBatchCreate,
  responses: {
    201: { description: 'The tags, to be printed', schema: api.NameTagBatch },
    403: { description: 'Making name tags is for somebody else', schema: api.Status },
    409: { description: 'Nothing was made. A cause for each of `spec.people` that stands in the way: `NotPossible`, where they can’t have a tag now, or `DetailChanged`, where they go by another name than the one sent', schema: api.Status },
    503: { description: UNKNOWN, schema: api.Status },
  },
  async handle(context, { metadata, spec }) {
    const making = await maker(context, 'create', 'nametagbatches', 'Act')
    const { service, account } = making
    const { on, people, memberSince } = spec
    const database = await db()
    if (on.kind === 'Tray' && !(await hasTray(account.tenant, on.tray))) throw invalid('spec.on.tray', 'Choose one of the trays there are.')
    /** Whether these were made already, as when only the answer was lost: whatever has changed since. */
    const isMade = async (): Promise<boolean> => {
      const before = await findBatch(database, account.tenant, service, metadata.name)
      if (!before) return false
      const asked = new Set(people.map(({ username }) => usernameIn(username)))
      if (before.madeBy !== account.id || !before.tags.every(({ tag }) => asked.has(tag.username))) throw new ApiError(409, 'AlreadyExists', 'Other name tags were made under that name.')
      return true
    }
    const answer = async () => {
      const body = await readBatch(context, making, metadata.name)
      await stillHere(making)
      return { status: 201, body }
    }
    if (await isMade()) return answer()
    const found = await Promise.all(
      people.map(async ({ username, person }) => {
        const typed = usernameIn(username)
        const owner = typed && (await findAccountByUsername(database, account.tenant, typed))
        const now = owner ? taggable(owner) : undefined
        return owner && now && now.name === nameFrom(person) ? { id: owner.id, ...now } : undefined
      })
    )
    const memberships = await membershipsOf(context, found.flatMap((one) => (one ? [one.id] : [])))
    const colors = await colorsOf(context, memberships)
    const causes: { field: string; reason: string; message: string }[] = []
    const toMake = new Map<string, ToMake>()
    found.forEach((one, place) => {
      const field = `spec.people.${place}`
      const color = one && colors.get(one.id)
      if (!one) causes.push({ field, ...CHANGED })
      else if (!color) causes.push({ field, reason: 'NotPossible', message: 'They can’t have a name tag now.' })
      else toMake.set(one.id, { ...one, since: memberships.get(one.id)!.since, ...color })
    })
    // The page has it that no tag was made.
    if (causes.length > 0) throw new ApiError(409, 'Conflict', people.length === 1 ? 'They can’t have a name tag as it is.' : 'Some of them can’t have a name tag as it is.', { causes })
    if (!(await makeBatch(database, making, service, metadata.name, { ...fromApiOn(on), withSince: memberSince }, [...toMake.values()]))) await isMade()
    return answer()
  },
})

export const listNameTagBatches = defineRoute({
  method: 'GET',
  path: 'nametagbatches',
  verb: 'list',
  operationId: 'listNameTagBatches',
  summary: 'List the name tags that were made last',
  description: 'By whom they were made for, as each is called now. Those that are of nobody who can have a tag now are left out.',
  security: 'session',
  responses: { 200: { description: 'The last 20 times, the newest first', schema: api.NameTagBatchList } },
  async handle(context) {
    const making = await maker(context, 'list', 'nametagbatches', 'Show')
    const batches = await batchesIn(await db(), making.account.tenant)
    await stillHere(making)
    const items = batches.map((batch) => ({
      apiVersion: GROUP_VERSION,
      kind: 'NameTagBatch' as const,
      metadata: { name: batch.id, creationTimestamp: batch.madeAt.toISOString() },
      spec: { on: toApiOn(batch), memberSince: batch.withSince },
      status: { by: batch.by, own: batch.madeBy === making.account.id, people: batch.people },
    }))
    return { status: 200, body: list('NameTagBatchList', items) satisfies api.NameTagBatchList }
  },
})

export const readNameTagBatch = defineRoute({
  method: 'GET',
  path: 'nametagbatches/{name}',
  verb: 'get',
  operationId: 'readNameTagBatch',
  summary: 'Read name tags that were made at once',
  description: 'Those that are still right, as they were made. The others are listed apart from them, by the name that each goes by now: that is looked up, and whether each is still a member asked.',
  security: 'session',
  responses: { 200: { description: 'The tags', schema: api.NameTagBatch }, 404: { description: 'There are none by that name', schema: api.Status }, 503: { description: UNKNOWN, schema: api.Status } },
  async handle(context) {
    const { name } = context.params
    const making = await maker(context, 'get', 'nametagbatches', 'Read', { name })
    const body = await readBatch(context, making, name)
    await stillHere(making)
    return { status: 200, body }
  },
})

export const createNameTagChip = defineRoute({
  method: 'POST',
  path: 'nametagbatches/{name}/chip',
  verb: 'create',
  operationId: 'createNameTagChip',
  summary: 'Say that the address of a tag was written to the chip in it',
  description: 'So that whoever goes on with the next one sees which are done, on another device as well.',
  security: 'session',
  body: api.NameTagChipCreate,
  responses: { 200: { description: 'Kept', schema: api.Status }, 404: { description: 'There is no such tag among them', schema: api.Status } },
  async handle(context, { spec }) {
    const { name } = context.params
    const making = await maker(context, 'create', 'nametagbatches', 'Act', { name, subresource: 'chip' })
    await stillHere(making)
    if (!(await keepChip(await db(), making.account.tenant, name, spec.username, spec.written))) throw noSuch()
    return { status: 200, body: success('Kept what became of the chip.', { group: API_GROUP, kind: 'nametagbatches', name }) }
  },
})

const toApiTray = (name: string, kept: KeptTray | undefined): api.NameTagTray => ({
  apiVersion: GROUP_VERSION,
  kind: 'NameTagTray',
  metadata: { name, ...(kept?.version ? { resourceVersion: kept.version } : {}) },
  spec: {
    move: { right: (kept?.move.right ?? 0) / QUARTERS, down: (kept?.move.down ?? 0) / QUARTERS },
    layout: kept?.layout ? { paper: kept.layout.paper, lies: kept.layout.upright ? 'Upright' : 'Flat', unit: kept.layout.inInches ? 'Inches' : 'Millimeters', cards: kept.layout.cards } : null,
  },
  status: { checked: kept?.checked ?? false },
})

/** All of them, for whoever may make tags: those there are, and their own. */
const readTrays = async (tenant: string): Promise<api.NameTagTray[]> => {
  const kept = await traysOf(await db(), tenant)
  const own = kept.find(({ tray }) => tray === OWN_TRAY)
  return [...TRAY_NAMES.map((name) => toApiTray(name, kept.find(({ tray }) => tray === name))), ...(own ? [toApiTray(OWN_TRAY, own)] : [])]
}

export const listNameTagTrays = defineRoute({
  method: 'GET',
  path: 'nametagtrays',
  verb: 'list',
  operationId: 'listNameTagTrays',
  summary: 'List the trays that name tags can be printed in',
  description: 'With how far everything is moved on each here. Where the cards lie in each is in lib/tag/trays.ts, but for `own`, which this organization measured.',
  security: 'session',
  responses: { 200: { description: 'The trays', schema: api.NameTagTrayList } },
  async handle(context) {
    const making = await maker(context, 'list', 'nametagtrays', 'Show')
    return { status: 200, body: list('NameTagTrayList', await readTrays(making.account.tenant)) satisfies api.NameTagTrayList }
  },
})

/** What a card measures in it, across and down. */
const cardIn = (lies: 'Flat' | 'Upright') => (lies === 'Flat' ? { width: TAG_SIZES.Card.width, height: TAG_SIZES.Card.height } : { width: TAG_SIZES.Card.height, height: TAG_SIZES.Card.width })

/** A tray as somebody measured it: every card has to be on its paper, all of it, and none over another. */
const readLayout = ({ paper, lies, unit, cards }: NonNullable<api.NameTagTray['spec']['layout']>): OwnLayout => {
  const card = cardIn(lies)
  // Somebody who measures with a ruler is off by a little.
  const SLACK = 1
  const causes = cards.flatMap(({ left, top }, place) => [
    ...(left + card.width > paper.width + SLACK ? [{ field: `spec.layout.cards.${place}.left`, reason: 'OffThePaper', message: 'That is further than there is room for on this paper.' }] : []),
    ...(top + card.height > paper.height + SLACK ? [{ field: `spec.layout.cards.${place}.top`, reason: 'OffThePaper', message: 'That is further than there is room for on this paper.' }] : []),
  ])
  if (causes.length > 0) throw new ApiError(422, 'Invalid', 'A card is not all on the paper.', { causes })
  const over = cards.flatMap(({ left, top }, place) => {
    const under = cards.slice(0, place).find((other) => Math.abs(other.left - left) < card.width - SLACK && Math.abs(other.top - top) < card.height - SLACK)
    if (!under) return []
    // Of the two lengths, the one that is nearer to being the same is right: it is the other that has them on top of each other.
    const which = Math.abs(under.left - left) <= Math.abs(under.top - top) ? 'top' : 'left'
    return [{ field: `spec.layout.cards.${place}.${which}`, reason: 'OverAnother', message: 'This card lies over another one.' }]
  })
  if (over.length > 0) throw new ApiError(422, 'Invalid', 'A card lies over another one.', { causes: over })
  return { paper, upright: lies === 'Upright', inInches: unit === 'Inches', cards }
}

export const patchNameTagTray = defineRoute({
  method: 'PATCH',
  path: 'nametagtrays/{name}',
  verb: 'patch',
  operationId: 'patchNameTagTray',
  summary: 'Set up a tray: how far everything is moved on it, and where the cards lie in one of their own',
  description: 'For everybody here who makes name tags. Saving how far everything is moved, also as it is, says that somebody has checked the position; another layout wants checking again.',
  security: 'session',
  body: api.NameTagTrayPatch,
  contentTypes: ['application/merge-patch+json', 'application/json'],
  responses: { 200: { description: 'The tray', schema: api.NameTagTray }, 404: { description: 'There is no such tray', schema: api.Status }, 409: { description: 'Somebody has changed it since, whose cause has the reason `TrayChanged`', schema: api.Status } },
  async handle(context, { metadata, spec }) {
    const { name } = context.params
    const making = await maker(context, 'patch', 'nametagtrays', 'Act', { name })
    const { tenant } = making.account
    const isOwn = name === OWN_TRAY
    if (!isOwn && !trayOf(name)) throw new ApiError(404, 'NotFound', 'There is no such tray.')
    if (!isOwn && spec.layout) throw invalid('spec.layout', 'Where the cards lie in this one is known. Measure one of your own as `own`.')
    const database = await db()
    const before = (await traysOf(database, tenant)).find(({ tray }) => tray === name)
    const layout = spec.layout ? readLayout(spec.layout) : (before?.layout ?? null)
    if (isOwn && !layout) throw invalid('spec.layout', 'Say where the cards lie in it.')
    const move = spec.move ? { right: Math.round(spec.move.right * QUARTERS), down: Math.round(spec.move.down * QUARTERS) } : (before?.move ?? { right: 0, down: 0 })
    await saveTray(database, making, name, metadata.resourceVersion, { move, layout, checked: spec.move !== undefined })
    return { status: 200, body: (await readTrays(tenant)).find((one) => one.metadata.name === name)! }
  },
})

export const listNameTags = defineRoute({
  method: 'GET',
  path: 'nametags',
  verb: 'list',
  operationId: 'listNameTags',
  summary: 'List when name tags were made for the signed-in person',
  security: 'session',
  responses: { 200: { description: 'The last first', schema: api.NameTagList } },
  async handle(context) {
    const { account } = await authorized(context, 'list', 'nametags', { owner: (me) => me.id })
    const items = (await madeFor(await db(), account)).map((madeAt) => ({ apiVersion: GROUP_VERSION, kind: 'NameTag' as const, metadata: { name: madeAt.getTime().toString(36), creationTimestamp: madeAt.toISOString() } }))
    return { status: 200, body: list('NameTagList', items) satisfies api.NameTagList }
  },
})

export const nameTagRoutes: Route[] = [
  createNameTagSearch,
  createNameTagBatch,
  listNameTagBatches,
  readNameTagBatch,
  createNameTagChip,
  listNameTagTrays,
  patchNameTagTray,
  listNameTags,
]
