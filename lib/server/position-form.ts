import type { Position } from '@fairgarden/id/lib/api/schemas'
import { isToCome } from '@fairgarden/id/lib/day'
import { createPositionEnding, createPositionHolder, deleteWaitingPosition } from './api-position-keeping.ts'
import { askingFor, backTo, cookieFor, isFromHere, readCookie, type Answered } from './form.ts'
import { sealingSecrets } from './keys.ts'
import { nameOf } from './position-names.ts'
import { seal, unseal } from './sealing.ts'

/**
 * The forms on the pages for who holds which position, which do without
 * JavaScript: see `form.ts`.
 *
 * Giving somebody a position takes three steps on one page: a name to look
 * for, whom that finds, and from when to when. Where somebody is with that is
 * in a cookie for that position's page, sealed as it has a member's name.
 */

/** `-later` is of what begins on a day that has yet to come, and `withdrawn` of what never does. */
const TOLDS = ['given', 'given-later', 'handed', 'handed-later', 'ended', 'withdrawn', 'stopped'] as const
const WHYS = ['changed', 'elected', 'holds', 'seats', 'not-member', 'not-themselves', 'over', 'last', 'until', 'before', 'too-long', 'another', 'several', 'missing', 'refused', 'signed-out', 'unknown', 'documents', 'failed'] as const
/** What became of what somebody sent: that it was done, or why it was not. */
export type Told = { done: (typeof TOLDS)[number] } | { why: (typeof WHYS)[number] }

const TOLD = 'fg_id_position_told'
/** For the page they come back to, which is that position's, and for as long as that takes. */
const TOLD_SECONDS = 60
export const toldOf = (cookies: string | null): Told | undefined => {
  const said = readCookie(cookies, TOLD)
  const [done, why] = [TOLDS.find((one) => one === said), WHYS.find((one) => one === said)]
  return done ? { done } : why ? { why } : undefined
}
const tell = (told: Told): string => cookieFor(TOLD, 'done' in told ? told.done : told.why, TOLD_SECONDS)
/** They went on to something else. */
const saidIt = cookieFor(TOLD, '', 0)

/** Of a position that is given: that whoever holds it goes on doing so. */
export const AS_WELL = 'as-well'

/** How far somebody is with giving a position. */
export interface Giving {
  /** The name they look for. */
  looked: string
  /** Whom of those they chose. */
  account?: string
  from?: string
  until?: string
  /** In whose place, by what that one holds; or `AS_WELL`. */
  place?: string
}
const GIVING = 'fg_id_position_giving'
const GIVING_SECONDS = 10 * 60
/** For the page: how far they are, of what this service wrote itself. */
export const givingOf = async (tenant: string, cookies: string | null): Promise<Giving | undefined> => {
  const value = readCookie(cookies, GIVING)
  if (!value) return undefined
  try {
    const opened = await unseal(sealingSecrets(), 'giving', tenant, value)
    return opened === undefined ? undefined : (JSON.parse(opened) as Giving)
  } catch {
    // Not one of ours.
    return undefined
  }
}
const keep = async (tenant: string, giving: Giving): Promise<string> => cookieFor(GIVING, await seal(sealingSecrets(), 'giving', tenant, JSON.stringify(giving)), GIVING_SECONDS)
const letGo = cookieFor(GIVING, '', 0)

const BY_REASON: Partial<Record<string, (typeof WHYS)[number]>> = {
  PositionChanged: 'changed',
  ElectedInMeetings: 'elected',
  HoldsIt: 'holds',
  SeatsTaken: 'seats',
  NotMember: 'not-member',
  NotThemselves: 'not-themselves',
  BeforeTheirs: 'before',
  AnotherPosition: 'another',
  SeveralPositions: 'several',
  Ended: 'over',
  LastKeeper: 'last',
  MembershipUnknown: 'unknown',
  DocumentsUnknown: 'documents',
}
const whyOf = ({ code, causes }: Answered<unknown>): Told => {
  const known = causes.flatMap(({ reason }) => (reason && BY_REASON[reason]) || [])[0]
  if (known) return { why: known }
  if (code === 422) {
    const isOf = (name: string, why: string) => causes.some(({ field, reason }) => field === name && reason === why)
    return { why: isOf('spec.until', 'FieldValueInvalid') ? 'until' : isOf('spec.position.title', 'too_big') || isOf('spec.position.name', 'too_big') ? 'too-long' : 'missing' }
  }
  return { why: ({ 401: 'signed-out', 403: 'refused', 503: 'unknown' } as const)[code] ?? 'failed' }
}

type Params<More = unknown> = { params: Promise<{ tenant: string; locale: string; position: string } & More> }

const DAY = /^\d{4}-\d{2}-\d{2}$/
const textIn = (form: FormData, name: string): string => {
  const value = form.get(name)
  return typeof value === 'string' ? value.trim() : ''
}
const paramIn = (text: string): string => {
  try {
    return decodeURIComponent(text)
  } catch {
    return text
  }
}
/** The page of a position, from the forms beside it. A path of its own would end with a slash, which it has none of. */
const pageOf = (position: string) => `../${encodeURIComponent(paramIn(position))}`

/** From the page of them all, on to one that is not listed: by what it is to be called. */
export const openAnother = async (request: Request): Promise<Response> => {
  const title = isFromHere(request) ? textIn(await request.formData(), 'title').replace(/\s+/g, ' ').slice(0, 200) : ''
  return backTo(nameOf(title) === '' ? '../../positions' : `../${encodeURIComponent(title)}`)
}

/** Look for a member by name, choose one of those that were found, or begin again. Nothing is changed by it. */
export const findMember = async (request: Request, { params }: Params): Promise<Response> => {
  const { tenant, position } = await params
  const back = (cookies: string[]) => backTo(`${pageOf(position)}#give`, cookies)
  if (!isFromHere(request)) return back([])
  const form = await request.formData()
  const [looked, account] = [textIn(form, 'looked').slice(0, 200), textIn(form, 'account').slice(0, 200)]
  if (looked === '') return back([letGo, saidIt])
  return back([saidIt, await keep(tenant, { looked, ...(account ? { account } : {}) })])
}

/** Give it to whom they chose, in place of somebody or as well as whoever holds it: which of these is asked wherever somebody does. */
export const giveIt = async (request: Request, { params }: Params): Promise<Response> => {
  const { tenant, locale, position } = await params
  const back = (cookies: string[], at = '') => backTo(`${pageOf(position)}${at}`, cookies)
  if (!isFromHere(request)) return back([])
  const form = await request.formData()
  const [looked, account, from, until, place] = ['looked', 'account', 'from', 'until', 'place'].map((name) => textIn(form, name).slice(0, 200))
  const inPlaceOf = place === AS_WELL ? undefined : place
  const again = await keep(tenant, { looked, account, ...(DAY.test(from) ? { from } : {}), ...(DAY.test(until) ? { until } : {}), ...(place ? { place } : {}) })
  if (account === '' || place === '' || [from, until].some((day) => day !== '' && !DAY.test(day))) return back([tell({ why: 'missing' }), again])
  const title = textIn(form, 'title')
  const answer = await askingFor(request, tenant, locale)<Position>(createPositionHolder, {
    body: { spec: { position: { name: nameOf(paramIn(position)), ...(title ? { title } : {}), resourceVersion: textIn(form, 'version') }, account, ...(from ? { from } : {}), until: until || null, ...(inPlaceOf ? { inPlaceOf } : {}) } },
  })
  if (answer.code !== 201) return back([tell(whyOf(answer)), again])
  const isLater = from !== '' && isToCome(from)
  return back([tell({ done: inPlaceOf ? (isLater ? 'handed-later' : 'handed') : isLater ? 'given-later' : 'given' }), letGo])
}

const HOW = ['TermOver', 'Resigned', 'Removed']

/** End what somebody holds, by how it ended; take it back before it begins; or have it wait for an address no longer. */
export const endIt = async (request: Request, { params }: Params): Promise<Response> => {
  const { tenant, locale, position } = await params
  const back = (told?: Told) => backTo(pageOf(position), told ? [tell(told)] : [])
  if (!isFromHere(request)) return back()
  const form = await request.formData()
  const [held, waiting, how, from] = ['held', 'waiting', 'how', 'from'].map((name) => textIn(form, name))
  const ask = askingFor(request, tenant, locale)
  if (waiting) {
    const answer = await ask(deleteWaitingPosition, { name: waiting })
    return back(answer.code === 200 ? { done: 'stopped' } : whyOf(answer))
  }
  if (!held || !HOW.includes(how)) return back({ why: 'missing' })
  const answer = await ask(createPositionEnding, { name: held, body: { spec: { how } } })
  return back(answer.code === 200 ? { done: DAY.test(from) && isToCome(from) ? 'withdrawn' : 'ended' } : whyOf(answer))
}
