import { GROUP_VERSION } from '@fairgarden/id/lib/api/group'
import * as api from '@fairgarden/id/lib/api/schemas'
import { authorized, stillHere } from './api-access.ts'
import { list, success } from './api-resources.ts'
import { defineRoute, type Route, type RouteContext } from './api-route.ts'
import { db } from './db.ts'
import { invalid } from './errors.ts'
import { canEnd, endByHand, findMembers, forgetWaiting, giveByHand, isMeetings, namesIn, positionAfter, positionsAt, readPosition, readPositions, type Seen, type SeenWhole } from './position-keeping.ts'
import { nameOf } from './position-names.ts'
import { holdersToCome, untilOf, type Held } from './positions.ts'
import type { LeftOffice, TookOffice } from './schema.ts'

/**
 * Who holds which position, for whoever writes that down by hand, and for
 * whoever holds one: see position-keeping.ts for who may, and what they may.
 *
 * Whoever may not is told so, and nothing of what there is. What somebody
 * holds themselves is theirs to read, and nobody's to change that way.
 */

const HOW: Record<TookOffice, api.Position['status']['holders'][number]['how']> = { elected: 'Elected', filled: 'Filled', given: 'Given', founding: 'Founding' }
export const LEFT: Record<LeftOffice, (typeof api.LEAVES_OFFICE)[number]> = { term_over: 'TermOver', resigned: 'Resigned', removed: 'Removed' }
const FROM_LEFT = { TermOver: 'term_over', Resigned: 'resigned', Removed: 'removed' } as const satisfies Record<(typeof api.LEAVES_OFFICE)[number], LeftOffice>

type Names = ReadonlyMap<string, string | null>
const nameIn = (names: Names, account: string | null) => (account === null ? null : (names.get(account) ?? null))
const toHeld = (names: Names, me: string, { account, from, until, how, meeting, givenBy, givenAt }: Held) => ({
  person: nameIn(names, account),
  own: account === me,
  from,
  until,
  how: HOW[how],
  meeting,
  givenBy: nameIn(names, givenBy),
  givenTimestamp: givenAt.toISOString(),
})
const toApi = (names: Names, me: string, position: Seen, meetingsSince: Date | null, more: { version?: string; history?: readonly Held[] } = {}): api.Position => ({
  apiVersion: GROUP_VERSION,
  kind: 'Position',
  metadata: { name: position.id, ...(more.version ? { resourceVersion: more.version } : {}) },
  spec: { title: position.title, elected: position.elected, inDocuments: position.isSaid, noLongerInDocuments: position.isGone, body: position.body, termYears: position.term, seats: position.seats },
  status: {
    changedIn: isMeetings(position, meetingsSince) ? 'Meetings' : 'Here',
    mayChange: position.mayChange,
    mayOnlyGive: position.mayOnlyGive,
    mayChangeUntil: position.mayChangeUntil && { on: position.mayChangeUntil.on, person: nameIn(names, position.mayChangeUntil.account) },
    holders: position.holders.map((held) => ({
      name: held.id,
      ...toHeld(names, me, held),
      until: untilOf(held),
      leaves: held.left !== null,
      mayEnd: position.mayKeep && canEnd(position, held, meetingsSince),
      decidedSince: held.decidedSince,
    })),
    waiting: position.waiting.map(({ id, email, from, until }) => ({ name: id, email, from, until, mayEnd: position.mayKeep })),
    ...(more.history
      ? {
          history: more.history.map((held) => ({
            name: held.id,
            ...toHeld(names, me, held),
            left: held.left && { on: held.left.on, how: LEFT[held.left.how], meeting: held.left.meeting, by: nameIn(names, held.left.by), timestamp: held.left.at.toISOString() },
            takenBackTimestamp: held.takenBackAt?.toISOString() ?? null,
          })),
        }
      : {}),
  },
})

/** What is asked for: a position by its name, or for one that nobody has here yet, by what it is to be called. */
const namedIn = (name: string): { id: string; title?: string } => {
  const title = name.replace(/\s+/g, ' ').trim()
  return title === nameOf(title) ? { id: title, title: title.replaceAll('-', ' ').replace(/^\p{L}/u, (letter) => letter.toUpperCase()) } : { id: nameOf(title), title }
}

/** One with its history, for whoever that account is. */
const wholeOf = async ({ position, history, version, meetingsSince }: SeenWhole, { tenant, id: me }: { tenant: string; id: string }): Promise<api.Position> =>
  toApi(await namesIn(tenant, [...position.holders, ...history], [position.mayChangeUntil?.account]), me, position, meetingsSince, { version, history })

const MAY = { 403: { description: 'Who holds which position is written down by somebody else', schema: api.Status }, 503: { description: 'Nobody can say right now who is a member, or which positions the documents have, so nobody may. A cause has the reason `MembershipUnknown` or `DocumentsUnknown`', schema: api.Status } }

export const listPositions = defineRoute({
  method: 'GET',
  path: 'positions',
  verb: 'list',
  operationId: 'listPositions',
  summary: 'List the positions there are, and who holds them',
  description:
    'For whoever the organization’s documents leave it to, by `authorities.fairgarden.org/policies/position-keeping`; an officer, where they say nothing; and whoever set the organization up, until the day that somebody holds a position that lets them. Where the documents leave it to other positions than before, also for whoever could say who holds every one until then, until somebody holds one of those: they may only give those (`status.mayOnlyGive`). Those in the documents come first, in their order, and then any other that somebody holds or held.',
  security: 'session',
  responses: { 200: { description: 'The positions', schema: api.PositionList }, ...MAY },
  async handle(context) {
    const actor = await authorized(context, 'list', 'positions')
    const { tenant, id: me } = actor.account
    const { all, meetingsSince } = await readPositions(context, actor)
    const names = await namesIn(tenant, all.flatMap(({ holders }) => holders), all.map(({ mayChangeUntil }) => mayChangeUntil?.account))
    await stillHere(actor)
    return { status: 200, body: list('PositionList', all.map((position) => toApi(names, me, position, meetingsSince))) }
  },
})

export const readOnePosition = defineRoute({
  method: 'GET',
  path: 'positions/{name}',
  verb: 'get',
  operationId: 'readPosition',
  summary: 'Read a position, with whoever held it before',
  description: 'By its name, `secretary`. By what it is called, `Chair of the Board`, however that is written, it is the one that is called so, where that is one alone: `metadata.name` says which. By what it is to be called, `Tool shed keeper`, it is as it would be, for one that nobody has here yet.',
  security: 'session',
  responses: { 200: { description: 'The position', schema: api.Position }, ...MAY, 404: { description: 'There is none that could be called that. Or several are: a cause has the reason `SeveralPositions`, and each is read by its name', schema: api.Status } },
  async handle(context) {
    const actor = await authorized(context, 'get', 'positions', { name: context.params.name })
    const body = await wholeOf(await readPosition(context, actor, namedIn(context.params.name)), actor.account)
    await stillHere(actor)
    return { status: 200, body }
  },
})

export const listHeldPositions = defineRoute({
  method: 'GET',
  path: 'heldpositions',
  verb: 'list',
  operationId: 'listHeldPositions',
  summary: 'List the positions the signed-in person holds',
  security: 'session',
  responses: { 200: { description: 'Theirs', schema: api.HeldPositionList }, 503: { description: 'What the organization’s documents say of its positions can’t be found out right now', schema: api.Status } },
  async handle(context) {
    const actor = await authorized(context, 'list', 'heldpositions', { owner: ({ id }) => id })
    const { tenant, id: me } = actor.account
    const { all, meetingsSince } = await positionsAt(context)
    const mine = (await holdersToCome(await db(), tenant)).filter(({ account }) => account === me)
    const names = await namesIn(tenant, mine)
    await stillHere(actor)
    const items = mine.map((held): api.HeldPosition => {
      const position = all.find(({ id }) => id === held.position.id)
      return {
        apiVersion: GROUP_VERSION,
        kind: 'HeldPosition',
        metadata: { name: held.id },
        spec: { title: position?.title ?? held.position.title, ...toHeld(names, me, held), until: untilOf(held) },
        status: { changedIn: position && isMeetings(position, meetingsSince) ? 'Meetings' : 'Here' },
      }
    })
    return { status: 200, body: list('HeldPositionList', items) }
  },
})

export const createPositionSearch = defineRoute({
  method: 'POST',
  path: 'positionsearches',
  verb: 'create',
  operationId: 'createPositionSearch',
  summary: 'Look for a member to give a position to',
  description: 'By the name others see of them. The service that keeps the membership is asked of each before they are listed. Nothing is made by it: it is sent in the body so that the name is in no log.',
  security: 'session',
  body: api.PositionSearchCreate,
  responses: { 200: { description: 'Whoever that could be', schema: api.PositionSearch }, ...MAY },
  async handle(context, { spec }) {
    const actor = await authorized(context, 'create', 'positionsearches')
    const { people, more } = await findMembers(context, actor, spec.name)
    await stillHere(actor)
    const body: api.PositionSearch = { apiVersion: GROUP_VERSION, kind: 'PositionSearch', status: { people: people.map(({ account, name, username }) => ({ account, person: name, username })), more } }
    return { status: 200, body }
  },
})

const CONFLICTS =
  'A cause says which: `PositionChanged`, it is another than was read; `ElectedInMeetings`, an elected position is not changed by hand once meetings say who is elected; `LastKeeper`, on some day after that nobody could say who holds what; or `Ended`, it was over already'

export const createPositionHolder = defineRoute({
  method: 'POST',
  path: 'positionholders',
  verb: 'create',
  operationId: 'createPositionHolder',
  summary: 'Give a member a position',
  description:
    'As well as whoever holds it already, or in place of one of them: with `inPlaceOf` their term is over on the day the new one begins, both are written down, and either both are done or neither. Whoever is the last who may say who holds what can hand that on this way, to somebody who may from then on. Nothing is given that would leave nobody who may, on any day.',
  security: 'session',
  body: api.PositionHolderCreate,
  responses: {
    201: { description: 'Given, and the position as it is now', schema: api.Position },
    ...MAY,
    409: { description: `Nothing was changed. ${CONFLICTS}; \`HoldsIt\`, they have it already; or \`SeatsTaken\`, as many hold it as the documents have seats`, schema: api.Status },
    422: { description: 'They are no member in good standing: a cause has the reason `NotMember`. Or it is whoever gives it, who may only give it to somebody else: `NotThemselves`. Or the first day is before that of whoever they follow: `BeforeTheirs`. Or another position is called that already, or several are: `AnotherPosition`', schema: api.Status },
  },
  async handle(context, { spec }) {
    const actor = await authorized(context, 'create', 'positionholders')
    const { position, account, from = null, until = null, inPlaceOf } = spec
    if (until !== null && until < (from ?? new Date().toISOString().slice(0, 10))) throw invalid('spec.until', 'A term is over after it begins.')
    if (position.title !== undefined && nameOf(position.title) !== position.name) throw invalid('spec.position.title', 'That is what another position is called.')
    await giveByHand(context, actor, { position: { id: position.name, title: position.title }, version: position.resourceVersion, account, from, until, inPlaceOf })
    return { status: 201, body: await wholeOf(await positionAfter(context, actor, position.name), actor.account) }
  },
})

export const createPositionEnding = defineRoute({
  method: 'POST',
  path: 'positionholders/{name}/ending',
  verb: 'create',
  operationId: 'createPositionEnding',
  summary: 'End what somebody holds',
  description: 'From today on, and it is kept that they held it. What was given by hand and has yet to begin is taken back, also where meetings say who is elected; and what somebody holds of a position that the organization’s documents have no more is ended here as well. Nothing is ended that would leave nobody who may say who holds what, on any day from then on.',
  security: 'session',
  body: api.PositionEndingCreate,
  responses: {
    200: { description: 'Ended', schema: api.Status },
    ...MAY,
    409: { description: `Nothing was changed. ${CONFLICTS}`, schema: api.Status },
  },
  async handle(context, { spec }) {
    const actor = await authorized(context, 'create', 'positionholders', { name: context.params.name, subresource: 'ending' })
    await endByHand(context, actor, { id: context.params.name, how: FROM_LEFT[spec.how] })
    return { status: 200, body: success('They hold it no more.') }
  },
})

export const deleteWaitingPosition = defineRoute({
  method: 'DELETE',
  path: 'waitingpositions/{name}',
  verb: 'delete',
  operationId: 'deleteWaitingPosition',
  summary: 'Have a position wait for an address no longer',
  description: 'Whoever proves that address from then on has nothing by it. Also where meetings say who is elected: they can’t name somebody who has no account.',
  security: 'session',
  responses: { 200: { description: 'Done', schema: api.Status }, ...MAY, 409: { description: 'Somebody proved the address meanwhile, or somebody else did this', schema: api.Status } },
  async handle(context) {
    const actor = await authorized(context, 'delete', 'waitingpositions', { name: context.params.name })
    await forgetWaiting(context, actor, context.params.name)
    return { status: 200, body: success('It waits for nobody any more.') }
  },
})

export const positionKeepingRoutes: Route[] = [listPositions, readOnePosition, listHeldPositions, createPositionSearch, createPositionHolder, createPositionEnding, deleteWaitingPosition]
