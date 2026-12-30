import { and, eq } from 'drizzle-orm'
import { GROUP_VERSION } from '@fairgarden/id/lib/api/group'
import * as api from '@fairgarden/id/lib/api/schemas'
import { normalizeEmail } from './accounts.ts'
import { defineRoute, type Route } from './api-route.ts'
import { db } from './db.ts'
import { ApiError, invalid } from './errors.ts'
import { positionsHere, refuseUntilKnown, titleIn } from './position-titles.ts'
import { holdersNow, takeFounding, tellResult, untilOf, type Founded, type Founding, type HeldBy } from './positions.ts'
import { electionResults } from './schema.ts'
import { isIts, signedByMeetings, signedByMembers, signedByWhoeverGoesByPositions } from './service-token.ts'

/**
 * Who holds which position, between this service and the others of a site: see
 * `positions.ts`. Each signs what it asks, as `service-token.ts` has it.
 *
 * The one that keeps the meetings says what a meeting decided, and nobody else
 * can: `electionresults`. Those that go by who holds what may ask:
 * `positionreviews`. And the one that keeps the membership hands over who held
 * what before that was kept here, once: `foundingpositions`.
 */

export const ELECTION_JWT_TYPE = 'fg-election+jwt'
export const POSITION_JWT_TYPE = 'fg-position+jwt'
export const FOUNDING_JWT_TYPE = 'fg-founding+jwt'

const holding = (held: HeldBy) => ({ account: held.account, from: held.from, until: untilOf(held) })

/** Refuse whoever is named twice in one list: what was meant is anybody's guess. */
const eachOnce = (accounts: readonly (string | undefined)[], field: string): void => {
  const twice = accounts.findIndex((one, at) => one !== undefined && accounts.indexOf(one) !== at)
  if (twice >= 0) throw invalid(`${field}.${twice}.account`, 'Somebody is named twice.')
}
const inOrder = (all: readonly { from?: string | null; until?: string | null }[], field: string): void => {
  const wrong = all.findIndex(({ from, until }) => from != null && until != null && until < from)
  if (wrong >= 0) throw invalid(`${field}.${wrong}.until`, 'A term is over after it begins.')
}

/** Where the documents have to be asked first. */
const UNSAID = { description: 'What the organization’s documents say of its positions can’t be found out right now. Send it again', schema: api.Status }

const HOW = { Elected: 'elected', Filled: 'filled', TermOver: 'term_over', Resigned: 'resigned', Removed: 'removed' } as const

export const createElectionResult = defineRoute({
  method: 'POST',
  path: 'electionresults',
  verb: 'create',
  operationId: 'createElectionResult',
  summary: 'Say who was elected to a position, or left it',
  description:
    `For the service that signs in as \`meetings\`, once a meeting’s decision holds. Send a bearer JWT typed \`${ELECTION_JWT_TYPE}\`, signed with the key it signs in with: \`iss\` its client ID, \`aud\` this issuer, \`sub\` the \`spec.uid\`, and a \`jti\`, within two minutes. ` +
    'The same `uid` with a higher `revision` takes the place of what it said last, also where somebody else was elected; with one that is not higher, nothing is changed and the answer says what is true. ' +
    'Everybody named has to have an account here, or nothing of it is taken. From the first of these on, the positions somebody is elected to are not changed by hand here any more.',
  security: 'service',
  body: api.ElectionResultCreate,
  responses: {
    201: { description: 'Taken', schema: api.ElectionResult },
    200: { description: 'Known already, and nothing was changed', schema: api.ElectionResult },
    401: { description: 'Not signed by that service, or sent before', schema: api.Status },
    403: { description: 'Another decision than its token says', schema: api.Status },
    422: { description: 'Somebody has no account here: each is named in `details.causes`, with `AccountNotHere`', schema: api.Status },
    503: UNSAID,
  },
  async handle(context, { spec }) {
    const { site } = context
    const {
      service,
      payload: { sub },
    } = await signedByMeetings(context, {
      type: ELECTION_JWT_TYPE,
      prefix: 'election',
      refusal: 'Only the service that keeps the meetings says who was elected, with a token signed by its own key.',
    })
    // The body says nothing the signed token does not.
    if (sub !== spec.uid) throw new ApiError(403, 'Forbidden', 'The result is not the one its token says.')
    if (!isIts(service, spec.meeting.url)) throw invalid('spec.meeting.url', 'The minutes are at the service that sends this.')
    eachOnce(spec.takesOffice.map(({ account }) => account), 'spec.takesOffice')
    eachOnce(spec.leavesOffice.map(({ account }) => account), 'spec.leavesOffice')
    inOrder(spec.takesOffice, 'spec.takesOffice')
    const { tenant } = site
    const here = await positionsHere(site)
    refuseUntilKnown(here)
    const { said, called } = here
    const position = { ...spec.position, id: called(spec.position) }
    const { isTaken, revision, holders } = await (await db()).transaction(async (tx) => ({
      isTaken: await tellResult(tx, tenant, {
        uid: spec.uid,
        revision: spec.revision,
        position,
        oneSeat: said.find(({ id }) => id === position.id)?.seats === 1,
        meeting: spec.meeting,
        takes: spec.takesOffice.map(({ account, how, from, until }) => ({ account, how: HOW[how], from, until: until ?? null })),
        leaves: spec.leavesOffice.map(({ account, how }) => ({ account, how: HOW[how] })),
      }),
      revision: (await tx.select({ revision: electionResults.revision }).from(electionResults).where(and(eq(electionResults.tenant, tenant), eq(electionResults.uid, spec.uid))))[0].revision,
      holders: await holdersNow(tx, tenant, { position: position.id }),
    }))
    const body: api.ElectionResult = { apiVersion: GROUP_VERSION, kind: 'ElectionResult', spec, status: { revision, holders: holders.map(holding) } }
    return { status: isTaken ? 201 : 200, body }
  },
})

export const createPositionReview = defineRoute({
  method: 'POST',
  path: 'positionreviews',
  verb: 'create',
  operationId: 'createPositionReview',
  summary: 'Ask who holds which position',
  description:
    `For the service that keeps the membership, and those that sign in as \`meetings\` and \`procedure\`. Send a bearer JWT typed \`${POSITION_JWT_TYPE}\`, signed with the key it signs in with: \`iss\` its client ID, \`aud\` this issuer, \`sub\` its client ID as well, and a \`jti\`, within two minutes. ` +
    'Whoever holds something today is named by their account, whether or not they are a member still: that is for the service that keeps the membership to say. ' +
    'A service that may know somebody’s `membership` finds the titles among its `roles`, and need not ask. When it changes, those have their sessions of that person ended, so that they sign in again with what is true; and the service that keeps the membership is sent a `token-claims-change` for them, whose one claim, `positions`, is how many they hold.',
  security: 'service',
  body: api.PositionReviewCreate,
  responses: {
    200: { description: 'Who holds what', schema: api.PositionReview },
    401: { description: 'Not signed by one of those services, or sent before', schema: api.Status },
    503: UNSAID,
  },
  async handle(context, { spec: { accounts } }) {
    await signedByWhoeverGoesByPositions(context, {
      type: POSITION_JWT_TYPE,
      prefix: 'position',
      refusal: 'Only a service that goes by who holds which position asks, with a token signed by its own key.',
    })
    const { site } = context
    const { said } = await positionsHere(site)
    const holders = await holdersNow(await db(), site.tenant, { accounts })
    const body: api.PositionReview = {
      apiVersion: GROUP_VERSION,
      kind: 'PositionReview',
      spec: accounts ? { accounts } : {},
      status: {
        holders: holders.map((held) => ({
          ...holding(held),
          position: { id: held.position.id, title: titleIn(said, held.position) },
          knownSince: held.givenAt.toISOString(),
          meeting: held.meeting,
        })),
      },
    }
    return { status: 200, body }
  },
})

const BECAME = { given: 'Given', waiting: 'Waiting', kept: 'Kept' } as const satisfies Record<Founded, string>

export const createFoundingPositions = defineRoute({
  method: 'POST',
  path: 'foundingpositions',
  verb: 'create',
  operationId: 'createFoundingPositions',
  summary: 'Hand over who held which position before',
  description:
    `For the service whose \`membership\` claim says who is a member: before it invites anybody to a new site, or once for one where it kept who holds what itself. Send a bearer JWT typed \`${FOUNDING_JWT_TYPE}\`, signed with the key it signs in with: \`iss\` its client ID, \`aud\` this issuer, \`sub\` its client ID as well, and a \`jti\`, within two minutes. ` +
    'It is taken once for a site, all of it or nothing, and never again. From then on that service says which committees somebody is on, and what it still says of a position is passed on to nobody.',
  security: 'service',
  body: api.FoundingPositionsCreate,
  responses: {
    201: { description: 'Taken over', schema: api.FoundingPositions },
    401: { description: 'Not signed by that service, or sent before', schema: api.Status },
    409: { description: 'It was handed over before', schema: api.Status },
    422: { description: 'Somebody has no account here: each is named in `details.causes`, with `AccountNotHere`', schema: api.Status },
    503: UNSAID,
  },
  async handle(context, { spec }) {
    await signedByMembers(context, {
      type: FOUNDING_JWT_TYPE,
      prefix: 'founding',
      refusal: 'Only the service that keeps the membership hands this over, with a token signed by its own key.',
    })
    inOrder(spec.positions, 'spec.positions')
    const here = await positionsHere(context.site)
    // Once for a site, ever: not by what the documents only seem to say.
    refuseUntilKnown(here)
    const { said, called } = here
    const all = spec.positions.map(({ account, email: written, position, from = null, until = null }, at): Founding => {
      const email = written === undefined ? undefined : normalizeEmail(written)
      if (written !== undefined && !email) throw invalid(`spec.positions.${at}.email`, 'That is not an email address.')
      const id = called(position)
      return { account, email, position: { ...position, id }, seats: said.find((one) => one.id === id)?.seats, from, until }
    })
    const became = await (await db()).transaction((tx) => takeFounding(tx, context.site.tenant, all))
    if (!became) throw new ApiError(409, 'AlreadyExists', 'Who held which position was handed over before, which is done once.')
    const body: api.FoundingPositions = {
      apiVersion: GROUP_VERSION,
      kind: 'FoundingPositions',
      metadata: { creationTimestamp: new Date().toISOString() },
      status: { positions: became.map((one) => BECAME[one]) },
    }
    return { status: 201, body }
  },
})

export const positionRoutes: Route[] = [createElectionResult, createPositionReview, createFoundingPositions]
