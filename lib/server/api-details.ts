import { API_GROUP, GROUP_VERSION } from '@fairgarden/id/lib/api/group'
import * as api from '@fairgarden/id/lib/api/schemas'
import { displayNameOf, nameFrom } from '@fairgarden/id/lib/display-name'
import { languageOf, type LanguageTag } from '@fairgarden/id/lib/languages'
import { faultIn } from '@fairgarden/id/lib/preferred-name'
import { usernameIn } from '@fairgarden/id/lib/username'
import { findAccountByUsername, formatAddress, normalizeEmail, type Account } from './accounts.ts'
import { authorized } from './api-account.ts'
import { FAULTS, fromApiDetail, list, success, toApiAddress, toApiDetail, toStoredAddress } from './api-resources.ts'
import { defineRoute, type Route, type RouteContext } from './api-route.ts'
import {
  askAbout,
  countWaiting,
  decide,
  eventsOf,
  findLock,
  findReview,
  lockAt,
  lockedAmong,
  lockedOf,
  lockForTag,
  lockVersion,
  noUsername,
  putRight,
  recordAt,
  requestsOf,
  takeBack,
  unlock,
  waitingFor,
  type Actor,
  type Decision,
  type DetailRequest,
  type Done,
  type How,
  type Locked,
  type Paged,
  type Place,
  type Recorded,
  type Review,
  type Reviewed,
  type Shown,
} from './checks.ts'
import { fetchRoles } from './claims.ts'
import { ACCOUNT_CLIENT_ID } from './config.ts'
import { db } from './db.ts'
import { detailEmail, sendEmail } from './email.ts'
import { ApiError, invalid } from './errors.ts'
import { logError } from './log.ts'
import { isStillTheirs } from './passing.ts'
import { mayDo, type DetailQuestion } from './policy.ts'
import { currentSigningKey } from './provider.ts'
import { localePath } from './remember.ts'
import { METHODS_OF, VERIFIED_DETAILS, type AskedDetail, type DetailAct, type RequestOutcome, type VerificationMethod, type VerifiedDetail } from './schema.ts'
import { siteIn } from './site.ts'
import type { DetailValue } from './verifications.ts'

/**
 * Checking people's details, over the API: what somebody asks for of their
 * own, and what whoever may does about it. See checks.ts for what that is.
 *
 * Who may is asked of the organization's documents for every act (`mayDo`),
 * with the roles that the service which keeps the membership has for whoever
 * is signed in, asked for once a request. Where it cannot say, nobody may.
 *
 * Whoever may not is told what they would be of something that is not there.
 * Somebody who has not proven that their own email address is theirs may
 * nothing of it, whatever their roles: they would be somebody nobody knows.
 */

const OUTCOMES: Record<RequestOutcome, Exclude<api.DetailRequest['status']['phase'], 'Waiting'>> = {
  verified: 'Verified',
  corrected: 'Corrected',
  accepted: 'Accepted',
  turned_down: 'TurnedDown',
  refused: 'Refused',
  given: 'Given',
}
const ACTS: Record<DetailAct, api.DetailEvent['spec']['act']> = { ...OUTCOMES, locked: 'Locked', unlocked: 'Unlocked' }
const METHODS: Record<api.DetailMethod, VerificationMethod> = {
  Letter: 'letter',
  OfficialMail: 'official_mail',
  IdentityDocument: 'identity_document',
  VoidedCheck: 'voided_check',
  Payment: 'payment',
  InUse: 'in_use',
  InPerson: 'in_person',
  Other: 'other',
}

const isName = (detail: AskedDetail) => detail === 'legal_name' || detail === 'preferred_name' || detail === 'username'
const toApiValue = (detail: AskedDetail, value: DetailValue | null): api.DetailValue => {
  if (value === null) return isName(detail) ? { name: null } : { address: null }
  return typeof value === 'string' ? { name: value } : { address: toApiAddress({ ...value, formatted: formatAddress(value) }) }
}

const toApiRequest = ({ id, detail, kind, askedAt, proposed, outcome, decidedAt }: DetailRequest): api.DetailRequest => ({
  apiVersion: GROUP_VERSION,
  kind: 'DetailRequest',
  metadata: { name: id, creationTimestamp: askedAt.toISOString() },
  spec: { detail: toApiDetail(detail), change: kind === 'change' && !outcome ? toApiValue(detail, proposed) : null },
  status: { phase: outcome ? OUTCOMES[outcome] : 'Waiting', decidedTimestamp: decidedAt?.toISOString() ?? null },
})

/** A detail as somebody sent it, held to what an account would be. Undefined for one that is left out, null for one that is to go. */
const readValue = (detail: VerifiedDetail, sent: api.DetailValue, at: string, legalName: string | null): DetailValue | null => {
  if (!isName(detail)) {
    if (sent.address === undefined) throw invalid(`${at}.address`, 'Enter an address.')
    return toStoredAddress(sent.address)
  }
  if (sent.name === undefined) throw invalid(`${at}.name`, 'Enter a name.')
  const name = nameFrom(sent.name)
  const fault = detail === 'preferred_name' && name ? faultIn(name, legalName) : undefined
  if (fault) throw invalid(`${at}.name`, FAULTS[fault])
  if (detail === 'legal_name' && !name) throw invalid(`${at}.name`, 'Enter a legal name.')
  return name
}

/** What somebody puts right is something, whichever detail it is: taking it away is for whose it is. */
const readCorrection = (detail: VerifiedDetail, sent: api.DetailValue): DetailValue => {
  if (detail === 'preferred_name') throw invalid('spec.outcome', 'A preferred name is for whose it is to choose. Say why they need another instead.')
  const value = readValue(detail, sent, 'spec.correction', null)
  if (value === null) throw invalid('spec.correction.address', 'Enter an address.')
  return value
}

/** How something was checked, for what it can be of: which other way, in words. */
const readHow = (detail: VerifiedDetail, sent: { method: api.DetailMethod; otherMethod?: string }): How => {
  const method = METHODS[sent.method]
  if (!METHODS_OF[detail].includes(method)) throw invalid('spec.method', 'That is no way to check this.')
  if (method === 'other' && !sent.otherMethod) throw invalid('spec.otherMethod', 'Say how you checked it.')
  if (method !== 'other' && sent.otherMethod) throw invalid('spec.otherMethod', 'That is for another way than the ones here: send Other.')
  return { method, said: sent.otherMethod }
}

const asked = new WeakMap<Request, Promise<string[] | undefined>>()
/** The roles of whoever is signed in, fetched once for a request, by this service as itself. */
const rolesIn = ({ request, site, services }: RouteContext, { account }: Actor): Promise<string[] | undefined> => {
  const known = asked.get(request)
  if (known) return known
  const fetching = (async () =>
    fetchRoles({ site, services, subject: account.id, client: { id: ACCOUNT_CLIENT_ID, name: site.name }, signingJwk: await currentSigningKey(site) }))()
  asked.set(request, fetching)
  return fetching
}

type May = (act: Parameters<typeof mayDo>[1], detail: VerifiedDetail, purpose: DetailQuestion['purpose'], personAsked?: boolean) => Promise<boolean>

/** Whoever is signed in and what they may do: nothing before their own address is verified. Refused where nobody can say who has which role. */
const checker = async (context: RouteContext, verb: Parameters<typeof authorized>[1], resource: string, options?: { name?: string; subresource?: string }): Promise<Actor & { may: May }> => {
  const actor = await authorized(context, verb, resource, options)
  if (!actor.account.emailVerified) return { ...actor, may: async () => false }
  const roles = await rolesIn(context, actor)
  if (!roles) throw new ApiError(503, 'ServiceUnavailable', 'Whether you may do this can’t be checked right now. Try again shortly.')
  return { ...actor, may: (act, detail, purpose, personAsked) => mayDo(context.site, act, { user: actor.account.id, roles, detail, purpose, personAsked }) }
}

/** Those of the details for which something is so, asked one after another. */
const those = async (details: readonly VerifiedDetail[], so: (detail: VerifiedDetail) => Promise<boolean>): Promise<VerifiedDetail[]> => {
  const found: VerifiedDetail[] = []
  for (const detail of details) if (await so(detail)) found.push(detail)
  return found
}

/** Whose part it is to do something about each: a username is made of the preferred name, so it is for whoever checks that. */
const ruleOf = (detail: AskedDetail): VerifiedDetail => (detail === 'username' ? 'preferred_name' : detail)
/** What may be asked of whoever may check these. */
const askedOf = (details: readonly VerifiedDetail[]): AskedDetail[] => (details.includes('preferred_name') ? [...details, 'username'] : [...details])

/** A preferred name is never put right by anybody else, whatever the documents say. */
const CORRECTABLE: readonly VerifiedDetail[] = VERIFIED_DETAILS.filter((detail) => detail !== 'preferred_name')

/** Just before somebody is told of somebody else's: another service was asked meanwhile, and they may be out of their account by now. */
const stillHere = async ({ account }: Actor): Promise<void> => {
  if (!(await isStillTheirs(await db(), account.tenant, account.id))) throw new ApiError(410, 'Gone', 'You were signed out. Sign in again.')
}

/** Tell somebody what was done to their detail. It is done whether or not the email goes. */
const tell = async ({ site }: RouteContext, { owner, detail, acts }: Done): Promise<void> => {
  if (acts.length === 0) return
  const locale = languageOf(owner.locale)?.locale as LanguageTag | undefined
  const named = siteIn(site, locale)
  const link = `${site.issuer}${localePath(locale, '/account/checks')}`
  await detailEmail(named, { to: owner.email, link, detail, acts, locale })
    .then((message) => sendEmail(named, message))
    .catch((error: unknown) => logError('[id] could not tell somebody what was done to a detail of theirs', error))
}

export const listDetailRequests = defineRoute({
  method: 'GET',
  path: 'detailrequests',
  verb: 'list',
  operationId: 'listDetailRequests',
  summary: 'List what the signed-in person asked of their details',
  security: 'session',
  responses: { 200: { description: 'Their requests, one for each detail at most', schema: api.DetailRequestList } },
  async handle(context) {
    const { account } = await authorized(context, 'list', 'detailrequests', { owner: (me) => me.id })
    return { status: 200, body: list('DetailRequestList', (await requestsOf(await db(), account)).map(toApiRequest)) }
  },
})

export const createDetailRequest = defineRoute({
  method: 'POST',
  path: 'detailrequests',
  verb: 'create',
  operationId: 'createDetailRequest',
  summary: 'Ask for a detail to be checked, or a locked one to be changed, or for a username',
  description: 'Whoever checks details here is shown that one detail, as it is when they look, and the name the person goes by. Another change to the same detail takes the place of the one that waits.',
  security: 'session',
  body: api.DetailRequestCreate,
  responses: {
    201: { description: 'What they asked', schema: api.DetailRequest },
    409: { description: 'It is verified already; or it is not locked, so they can change it themselves; or they have a username, or only have to say something for one', schema: api.Status },
  },
  async handle(context, { spec }) {
    const actor = await authorized(context, 'create', 'detailrequests', { owner: (me) => me.id })
    const detail = fromApiDetail(spec.detail)
    const change = spec.change && { to: detail === 'username' ? null : readValue(detail, spec.change, 'spec.change', nameFrom(actor.account.legalName)) }
    return { status: 201, body: toApiRequest(await askAbout(await db(), actor, detail, change)) }
  },
})

export const deleteDetailRequest = defineRoute({
  method: 'DELETE',
  path: 'detailrequests/{name}',
  verb: 'delete',
  operationId: 'deleteDetailRequest',
  summary: 'Take a request back',
  description: 'While it waits. The detail stays as it is.',
  security: 'session',
  responses: { 200: { description: 'Taken back', schema: api.Status } },
  async handle(context) {
    const { name } = context.params
    const actor = await authorized(context, 'delete', 'detailrequests', { name, owner: (me) => me.id })
    if (!(await takeBack(await db(), actor, name))) throw new ApiError(404, 'NotFound', 'No such request is waiting.')
    return { status: 200, body: success('Took the request back.', { group: API_GROUP, kind: 'detailrequests', name }) }
  },
})

export const listDetailEvents = defineRoute({
  method: 'GET',
  path: 'detailevents',
  verb: 'list',
  operationId: 'listDetailEvents',
  summary: 'List what others did to the signed-in person’s details',
  description: 'Kept for as long as the account is there.',
  security: 'session',
  responses: { 200: { description: 'The last first', schema: api.DetailEventList } },
  async handle(context) {
    const { account } = await authorized(context, 'list', 'detailevents', { owner: (me) => me.id })
    const items = (await eventsOf(await db(), account)).map(
      ({ id, detail, act, at, by, reason, said }): api.DetailEvent => ({
        apiVersion: GROUP_VERSION,
        kind: 'DetailEvent',
        metadata: { name: id, creationTimestamp: at.toISOString() },
        spec: { detail: toApiDetail(detail), act: ACTS[act], by, reason, otherMethod: said },
      })
    )
    return { status: 200, body: list('DetailEventList', items) }
  },
})

export const readDetailAccess = defineRoute({
  method: 'GET',
  path: 'detailaccess/{name}',
  verb: 'get',
  operationId: 'readDetailAccess',
  summary: 'Find out which details of other people the signed-in person may do something about',
  description: '`current` is the only one. Asks the service that keeps the roles, and may take as long as it does.',
  security: 'session',
  responses: { 200: { description: 'What they may do', schema: api.DetailAccess } },
  async handle(context) {
    if (context.params.name !== 'current') throw new ApiError(404, 'NotFound', 'The only one is `current`.')
    const { account, sessionUid } = await authorized(context, 'get', 'detailaccess', { name: 'current', owner: (me) => me.id })
    const answer = (status: Partial<api.DetailAccess['status']>) => ({
      status: 200,
      body: {
        apiVersion: GROUP_VERSION,
        kind: 'DetailAccess',
        metadata: { name: 'current' },
        status: { known: true, verify: [], correct: [], unlock: [], waiting: 0, unproven: false, ...status },
      } satisfies api.DetailAccess,
    })
    const actor = { account, sessionUid }
    const roles = await rolesIn(context, actor)
    if (!roles) return answer({ known: false })
    const ask = { user: account.id, roles, purpose: 'Show' } as const
    const verify = await those(VERIFIED_DETAILS, (detail) => mayDo(context.site, 'verifying', { ...ask, detail }))
    const correct = await those(CORRECTABLE, (detail) => mayDo(context.site, 'correcting', { ...ask, detail, personAsked: false }))
    const lock = await those(VERIFIED_DETAILS, (detail) => mayDo(context.site, 'locking', { ...ask, detail }))
    if (!account.emailVerified) return answer({ unproven: [verify, correct, lock].some(({ length }) => length > 0) })
    const locked = await lockedAmong(await db(), account, verify)
    const waiting = await countWaiting(await db(), account, askedOf(verify))
    await stillHere(actor)
    return answer({
      verify: verify.map(toApiDetail),
      correct: correct.map(toApiDetail),
      unlock: VERIFIED_DETAILS.filter((detail) => lock.includes(detail) || locked.has(detail)).map(toApiDetail),
      waiting,
    })
  },
})

const toApiLocked = ({ lock }: Shown) => ({ lockedTimestamp: lock?.since.toISOString() ?? null, lockName: lock?.id ?? null, lockVersion: lock && lockVersion(lock.since) })

const toApiReview = async (review: Review, may: May): Promise<api.DetailReview> => {
  const { request, person, value, verified, lock, version, detail, decision } = review
  const waits = request.outcome === null
  const isUsername = detail === 'username'
  return {
    apiVersion: GROUP_VERSION,
    kind: 'DetailReview',
    metadata: { name: request.id, creationTimestamp: request.askedAt.toISOString(), resourceVersion: version },
    spec: {
      detail: toApiDetail(detail),
      person,
      asks: request.kind === 'change' ? 'Change' : 'Check',
      value: waits ? toApiValue(detail, value) : null,
      change: waits && request.kind === 'change' ? toApiValue(detail, request.proposed) : null,
    },
    status: {
      phase: request.outcome ? OUTCOMES[request.outcome] : 'Waiting',
      decision: decision && { outcome: OUTCOMES[decision.outcome], by: decision.by, timestamp: decision.at.toISOString(), reason: decision.reason },
      verified,
      ...toApiLocked(review),
      may: {
        correct: waits && !isUsername && CORRECTABLE.includes(detail) && (await may('correcting', detail, 'Show', true)),
        // While it waits, with deciding it: then it is verified. After that, for as long as it is.
        lock: !isUsername && !lock && (waits || verified) && (await may('locking', detail, 'Show')),
        unlock: lock !== null,
      },
    },
  }
}

const noSuch = () => new ApiError(404, 'NotFound', 'There is no such request. It may have been taken back.')

/** The request a path names, for whoever may check that detail of somebody else's: to anybody else it is not there. */
const reviewFor = async ({ params }: RouteContext, { account, may }: Actor & { may: May }, purpose: 'Read' | 'Act'): Promise<Review> => {
  const review = await findReview(await db(), account.tenant, params.name)
  if (review?.owner.id === account.id) throw new ApiError(403, 'Forbidden', 'This is your own. Somebody else has to do it.')
  if (!review || !(await may('verifying', ruleOf(review.detail), purpose))) throw noSuch()
  return review
}

/** Which page of a list is asked for. */
const pageIn = ({ request }: RouteContext): { limit: number; from?: Place } => {
  const query = new URL(request.url).searchParams
  const limit = Math.min(Math.max(Math.trunc(Number(query.get('limit') ?? 50)) || 50, 1), 200)
  const sent = query.get('continue')
  if (!sent) return { limit }
  const place = /^(\d{1,16})\.([\w-]{1,100})$/.exec(Buffer.from(sent, 'base64url').toString())
  if (!place) throw invalid('continue', 'That is no place in this list. Send what the page before had in `metadata.continue`.')
  return { limit, from: [place[1], place[2]] }
}
const toListMeta = ({ next, remaining }: Paged<unknown>) => (next ? { continue: Buffer.from(next.join('.')).toString('base64url'), remainingItemCount: remaining } : {})
const PAGES = 'In pages: `?limit=` is how many (default 50, at most 200), and `?continue=` the `metadata.continue` of the page before.'

export const listDetailReviews = defineRoute({
  method: 'GET',
  path: 'detailreviews',
  verb: 'list',
  operationId: 'listDetailReviews',
  summary: 'List what waits for the signed-in person to check',
  description: `Of the details they may check, and not of their own. Whose each is and which detail, and not what it reads. ${PAGES}`,
  security: 'session',
  responses: { 200: { description: 'The oldest first', schema: api.DetailReviewList } },
  async handle(context) {
    const checking = await checker(context, 'list', 'detailreviews')
    const details = await those(VERIFIED_DETAILS, (detail) => checking.may('verifying', detail, 'Show'))
    if (details.length === 0) throw new ApiError(403, 'Forbidden', 'Checking details is for somebody else here.')
    const waiting = await waitingFor(await db(), checking.account, askedOf(details), pageIn(context))
    await stillHere(checking)
    const items = waiting.items.map(({ id, detail, kind, askedAt, person }) => ({
      apiVersion: GROUP_VERSION,
      kind: 'DetailReview' as const,
      metadata: { name: id, creationTimestamp: askedAt.toISOString() },
      spec: { detail: toApiDetail(detail), person, asks: kind === 'change' ? ('Change' as const) : ('Check' as const) },
    }))
    return { status: 200, body: list('DetailReviewList', items, toListMeta(waiting)) satisfies api.DetailReviewList }
  },
})

export const readDetailReview = defineRoute({
  method: 'GET',
  path: 'detailreviews/{name}',
  verb: 'get',
  operationId: 'readDetailReview',
  summary: 'Read one detail that somebody asked to have checked',
  description: 'Once it is decided it says how that went and who decided it, for the detail to be locked or unlocked after all, and no longer what it reads.',
  security: 'session',
  responses: { 200: { description: 'The detail, as it is now', schema: api.DetailReview }, 404: { description: 'There is no such request, or it is not theirs to check', schema: api.Status } },
  async handle(context) {
    const checking = await checker(context, 'get', 'detailreviews', { name: context.params.name })
    const review = await toApiReview(await reviewFor(context, checking, 'Read'), checking.may)
    await stillHere(checking)
    return { status: 200, body: review }
  },
})

/** The review as it was once something was done, which its owner is told of first. */
const afterwards = async (context: RouteContext, checking: Actor & { may: May }, done: Reviewed) => {
  await tell(context, done)
  await stillHere(checking)
  return { status: 200, body: await toApiReview(done.review, checking.may) }
}

/** For whoever may lock it or check it: a group that locks nothing any more has to leave nothing locked for good. */
const mayUnlock = async (may: May, detail: VerifiedDetail, purpose: DetailQuestion['purpose']): Promise<boolean> =>
  (await may('verifying', detail, purpose)) || (await may('locking', detail, purpose))

/** Whether whoever is deciding may lock the detail with that, or have it unlocked. */
const mayLock = async (may: May, detail: VerifiedDetail, lock: boolean | undefined, locked: boolean): Promise<void> => {
  if (lock === true && !locked && !(await may('locking', detail, 'Act'))) throw new ApiError(403, 'Forbidden', 'Locking this is for somebody else here.')
  if (lock === false && locked && !(await mayUnlock(may, detail, 'Act'))) throw new ApiError(403, 'Forbidden', 'Unlocking this is for somebody else here.')
}

export const createDetailDecision = defineRoute({
  method: 'POST',
  path: 'detailreviews/{name}/decision',
  verb: 'create',
  operationId: 'createDetailDecision',
  summary: 'Say what came of checking a detail',
  description: 'Of what they were shown, by its `resourceVersion`. The person is told by email which detail it was and what was done, and finds who did it in their account.',
  security: 'session',
  body: api.DetailDecisionCreate,
  responses: {
    200: { description: 'The request, decided', schema: api.DetailReview },
    403: { description: 'It is their own; or putting it right, or locking it, is for somebody else', schema: api.Status },
    409: { description: 'It is another by now, whose cause has the reason `DetailChanged`; or it was answered already, and not with the same in every part: `RequestDecided`; or the username they gave is taken: `UsernameTaken`', schema: api.Status },
  },
  async handle(context, { metadata, spec }) {
    const checking = await checker(context, 'create', 'detailreviews', { name: context.params.name, subresource: 'decision' })
    const review = await reviewFor(context, checking, 'Act')
    const { detail } = review
    let decision: Decision
    if (spec.outcome === 'TurnedDown') decision = { outcome: 'unsettled', reason: spec.reason }
    else if (spec.outcome === 'Given') {
      const username = usernameIn(spec.username)
      if (!username) throw invalid('spec.username', 'Use letters of one alphabet, with a hyphen between words, and no numbers.')
      decision = { outcome: 'given', username }
    } else if (detail === 'username') throw invalid('spec.outcome', 'Give them a username, or say why not.')
    else {
      const how = readHow(detail, spec)
      if (spec.outcome === 'Right') decision = { outcome: 'right', how }
      else {
        const correction = readCorrection(detail, spec.correction)
        if (!(await checking.may('correcting', detail, 'Act', true))) throw new ApiError(403, 'Forbidden', 'Putting this right is for somebody else here.')
        decision = { outcome: 'wrong', how, correction }
      }
      await mayLock(checking.may, detail, spec.lock, review.lock !== null)
    }
    const lock = spec.outcome === 'Right' || spec.outcome === 'Wrong' ? spec.lock : undefined
    return afterwards(context, checking, await decide(await db(), checking, review, { version: metadata.resourceVersion, decision, lock }))
  },
})

export const createDetailLock = defineRoute({
  method: 'POST',
  path: 'detailreviews/{name}/lock',
  verb: 'create',
  operationId: 'createDetailLock',
  summary: 'Lock a detail that was checked',
  description: 'From then on its owner asks for a change to it, and what is there stays until somebody accepts the other.',
  security: 'session',
  body: api.DetailLockCreate,
  responses: { 200: { description: 'The request, with the detail locked', schema: api.DetailReview }, 409: { description: 'It is not verified, or is another by now', schema: api.Status } },
  async handle(context, { metadata }) {
    const checking = await checker(context, 'create', 'detailreviews', { name: context.params.name, subresource: 'lock' })
    const review = await reviewFor(context, checking, 'Act')
    await mayLock(checking.may, ruleOf(review.detail), true, false)
    return afterwards(context, checking, await lockAt(await db(), checking, review, metadata.resourceVersion))
  },
})

const toApiLock = ({ id, detail, lockedAt, person, onNameTag }: Locked): api.DetailLock => ({
  apiVersion: GROUP_VERSION,
  kind: 'DetailLock',
  metadata: { name: id, creationTimestamp: lockedAt.toISOString(), resourceVersion: lockVersion(lockedAt) },
  spec: { detail: toApiDetail(detail), person, onNameTag },
})

export const createNameTagLock = defineRoute({
  method: 'POST',
  path: 'detaillocks',
  verb: 'create',
  operationId: 'createNameTagLock',
  summary: 'Lock the name that is on somebody’s name tag',
  description:
    'For whoever may lock a preferred name, as they make the name tags: nobody has to have asked for a check, and it does not count as one. Of the name somebody goes by, which with no preferred name is their legal one, and so of the username it makes. The person is sent nothing: their account says that it is locked, and that it is on their name tag. One name at a time; sent again it is the same lock.',
  security: 'session',
  body: api.NameTagLockCreate,
  responses: {
    201: { description: 'The lock', schema: api.DetailLock },
    403: { description: 'Locking a preferred name is for somebody else, or it is their own', schema: api.Status },
    404: { description: 'Nobody has that username now, whoever had it before', schema: api.Status },
    409: { description: 'They go by another name than the one sent, whose cause has the reason `DetailChanged`', schema: api.Status },
  },
  async handle(context, { spec }) {
    const checking = await checker(context, 'create', 'detaillocks')
    await mayLock(checking.may, 'preferred_name', true, false)
    const username = usernameIn(spec.username)
    const database = await db()
    const owner = username && (await findAccountByUsername(database, checking.account.tenant, username))
    if (!username || !owner) throw noUsername()
    return { status: 201, body: toApiLock(await lockForTag(database, checking, owner, { username, goesBy: nameFrom(spec.person) })) }
  },
})

export const listDetailLocks = defineRoute({
  method: 'GET',
  path: 'detaillocks',
  verb: 'list',
  operationId: 'listDetailLocks',
  summary: 'List the locked details that the signed-in person may unlock',
  description: `Of those they may lock or check, and not of their own. Whose each is and which detail, and not what it reads. A detail stays in it for as long as it is locked, whatever becomes of the request it was locked with. ${PAGES}`,
  security: 'session',
  responses: { 200: { description: 'The longest locked first', schema: api.DetailLockList } },
  async handle(context) {
    const checking = await checker(context, 'list', 'detaillocks')
    const details = await those(VERIFIED_DETAILS, (detail) => mayUnlock(checking.may, detail, 'Show'))
    if (details.length === 0) throw new ApiError(403, 'Forbidden', 'Unlocking details is for somebody else here.')
    const locked = await lockedOf(await db(), checking.account, details, pageIn(context))
    await stillHere(checking)
    return { status: 200, body: list('DetailLockList', locked.items.map(toApiLock), toListMeta(locked)) satisfies api.DetailLockList }
  },
})

const noSuchLock = () => new ApiError(404, 'NotFound', 'There is no such lock. It may have been lifted already.')
/** The lock a path names, for whoever may lift it from somebody else's detail: to anybody else it is not there. */
const lockFor = async ({ params }: RouteContext, { account, may }: Actor & { may: May }, purpose: 'Show' | 'Act') => {
  const found = await findLock(await db(), account.tenant, params.name)
  if (found?.owner.id === account.id) throw new ApiError(403, 'Forbidden', 'This is your own. Somebody else has to do it.')
  if (!found || !(await mayUnlock(may, found.detail, purpose))) throw noSuchLock()
  return found
}

export const readDetailLock = defineRoute({
  method: 'GET',
  path: 'detaillocks/{name}',
  verb: 'get',
  operationId: 'readDetailLock',
  summary: 'Read one lock that the signed-in person may lift',
  description: 'Its name is of the detail it is on, and stays the same however often that is unlocked and locked again. Its `resourceVersion` is another each time.',
  security: 'session',
  responses: { 200: { description: 'The lock, as it is now', schema: api.DetailLock }, 404: { description: 'There is no such lock, or no longer, or it is not theirs to lift', schema: api.Status } },
  async handle(context) {
    const checking = await checker(context, 'get', 'detaillocks', { name: context.params.name })
    const { owner, detail, since, onNameTag } = await lockFor(context, checking, 'Show')
    await stillHere(checking)
    return { status: 200, body: toApiLock({ id: context.params.name, detail, lockedAt: since, person: displayNameOf(owner), onNameTag }) }
  },
})

export const deleteDetailLock = defineRoute({
  method: 'DELETE',
  path: 'detaillocks/{name}',
  verb: 'delete',
  operationId: 'deleteDetailLock',
  summary: 'Unlock a detail, and say why',
  description: 'For whoever may lock it or check it, whether or not anybody may lock it any more. Of the lock they were shown, by its `resourceVersion`. What waits to be accepted still does. The person is told by email, and reads why in their account.',
  security: 'session',
  body: api.DetailLockDelete,
  responses: {
    200: { description: 'Unlocked', schema: api.Status },
    403: { description: 'It is their own', schema: api.Status },
    404: { description: 'There is no such lock, or no longer, or it is not theirs to lift', schema: api.Status },
    409: { description: 'It was lifted since, and the detail locked again', schema: api.Status },
  },
  async handle(context, { metadata, spec }) {
    const { name } = context.params
    const checking = await checker(context, 'delete', 'detaillocks', { name })
    const { owner } = await lockFor(context, checking, 'Act')
    const done = await unlock(await db(), checking, name, owner, { version: metadata.resourceVersion, reason: spec.reason })
    if (!done) throw noSuchLock()
    await tell(context, done)
    return { status: 200, body: success('Unlocked it.', { group: API_GROUP, kind: 'detaillocks', name }) }
  },
})

const nobody = () => new ApiError(404, 'NotFound', 'There is no account with that address, or nothing in it for you to put right.')

/** The record of the person with that address, for whoever may put something in it right without being asked: who may not is told nothing of the address, and it is not looked up. */
const recordFor = async (checking: Actor & { may: May }, sent: string, among: readonly VerifiedDetail[], purpose: 'Read' | 'Act') => {
  const email = normalizeEmail(sent)
  if (!email) throw invalid('spec.email', 'Enter an email address, like name@example.com.')
  const details = await those(among, (detail) => checking.may('correcting', detail, purpose, false))
  if (details.length === 0) throw nobody()
  if (email === checking.account.email.toLowerCase()) throw new ApiError(403, 'Forbidden', 'This is your own. Somebody else has to do it.')
  const record = await recordAt(await db(), checking.account.tenant, email, details)
  if (!record) throw nobody()
  return { email, ...record }
}

const toApiRecord = async (email: string, owner: Account, shown: readonly Recorded[], may: May): Promise<api.DetailRecord> => {
  const details = []
  for (const one of shown) {
    const { detail, value, version, verified, lock, decision } = one
    details.push({
      detail: toApiDetail(detail),
      value: toApiValue(detail, value),
      resourceVersion: version,
      verified,
      decision: decision && { outcome: OUTCOMES[decision.outcome], by: decision.by, timestamp: decision.at.toISOString() },
      ...toApiLocked(one),
      may: { lock: !lock && (await may('locking', detail, 'Show')), unlock: lock !== null && (await mayUnlock(may, detail, 'Show')) },
    })
  }
  return { apiVersion: GROUP_VERSION, kind: 'DetailRecord', metadata: {}, spec: { email }, status: { person: displayNameOf(owner), details } }
}

export const createDetailRecord = defineRoute({
  method: 'POST',
  path: 'detailrecords',
  verb: 'create',
  operationId: 'createDetailRecord',
  summary: 'Open one person’s record, by their whole email address',
  description:
    'For putting something right that nobody asked about, where the organization’s documents let the signed-in person: for people who do not use a computer. Sent in the body, so the address is in no log. Nothing is made by it. The answer is the same whether there is no such account or they may not.',
  security: 'session',
  body: api.DetailRecordCreate,
  responses: { 200: { description: 'The details they may put right', schema: api.DetailRecord }, 404: { description: 'No such account, or nothing in it for them', schema: api.Status } },
  async handle(context, { spec }) {
    const checking = await checker(context, 'create', 'detailrecords')
    const { email, owner, shown } = await recordFor(checking, spec.email, CORRECTABLE, 'Read')
    const record = await toApiRecord(email, owner, shown, checking.may)
    await stillHere(checking)
    return { status: 200, body: record }
  },
})

export const createDetailCorrection = defineRoute({
  method: 'POST',
  path: 'detailcorrections',
  verb: 'create',
  operationId: 'createDetailCorrection',
  summary: 'Put a detail right that nobody asked about',
  description: 'Correcting it is checking it. Of what they were shown, by its `resourceVersion`. The person is told by email.',
  security: 'session',
  body: api.DetailCorrectionCreate,
  responses: { 200: { description: 'That detail as it is now, and no other', schema: api.DetailRecord }, 409: { description: 'It is another by now', schema: api.Status } },
  async handle(context, { metadata, spec }) {
    const checking = await checker(context, 'create', 'detailcorrections')
    const detail = fromApiDetail(spec.detail)
    const value = readCorrection(detail, spec.correction)
    const how = readHow(detail, spec)
    const { email, owner, shown } = await recordFor(checking, spec.email, [detail], 'Act')
    await mayLock(checking.may, detail, spec.lock, shown[0].lock !== null)
    const done = await putRight(await db(), checking, owner, { detail, version: metadata.resourceVersion, value, how, lock: spec.lock })
    await tell(context, done)
    await stillHere(checking)
    return { status: 200, body: await toApiRecord(email, done.owner, done.shown, checking.may) }
  },
})

export const detailRoutes: Route[] = [
  listDetailRequests,
  createDetailRequest,
  deleteDetailRequest,
  listDetailEvents,
  readDetailAccess,
  listDetailReviews,
  readDetailReview,
  createDetailDecision,
  createDetailLock,
  createNameTagLock,
  listDetailLocks,
  readDetailLock,
  deleteDetailLock,
  createDetailRecord,
  createDetailCorrection,
]
