import { useCallback } from 'react'
import { resourcePath } from '@fairgarden/id/lib/api/group'
import type { Status } from '@fairgarden/id/lib/api/schemas'
import { DEFAULT_LANGUAGE } from '@fairgarden/id/lib/languages'
import { useHref, useLocale } from '@fairgarden/id/lib/link'
import { useText } from '@fairgarden/localization/locale'
import { Locale } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/_locales'

/** A request the API refused, with the `Status` it said why in. */
export class ApiFailure extends Error {
  readonly status: Status
  /** Whether it may have been sent, and was not answered, so that nobody here knows what became of it. */
  readonly unanswered: boolean

  constructor(status: Status, { unanswered = false } = {}) {
    super(status.message ?? status.reason ?? `HTTP ${status.code}`)
    this.name = 'ApiFailure'
    this.status = status
    this.unanswered = unanswered
  }

  get code() {
    return this.status.code
  }

  /** The message for one field, when the API blamed it. */
  field(name: string): string | undefined {
    return this.status.details?.causes?.find((cause) => cause.field === name)?.message
  }
}

interface CallOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE'
  body?: unknown
  /** Send the body as a JSON merge patch. */
  merge?: boolean
  /** How long to wait for it, where that is less than usual. */
  patience?: number
}

export type Call = <T>(path: string, options?: CallOptions) => Promise<T>

/**
 * A function calling the REST API, by path below `/api/<version>/`, for the
 * site the page is on: the API's path is built the way a link's is, so it
 * carries the mount in a monolith and, on a preview, the tenant.
 */
export const useApi = (): Call => {
  const toHref = useHref()
  const locale = useLocale()
  return useCallback(
    <T>(path: string, options?: CallOptions) => request<T>(toHref(resourcePath('', path)), locale, options),
    [toHref, locale]
  )
}

/** How long to wait for all of an answer. Whoever waits may be held by a dialog that does not close on what is being sent. */
const PATIENCE = 30_000
/** And for what is asked after that, of somebody who has waited so long already. */
export const LESS_PATIENCE = 10_000

/** Whether nobody here knows what became of it: no answer came, for whatever reason, or not one of the API's own. */
export const isUnsettled = (failure: unknown): failure is ApiFailure =>
  failure instanceof ApiFailure && (failure.code === 0 || failure.code >= 500)

/**
 * Send something, and where no answer comes, look whether it was done all the
 * same. Only the answer may have been lost, and then the same again is
 * refused, or done twice: to tell somebody to try again would be no help.
 * `look` gives what they would have had, or nothing where it is not done.
 */
export const sendAndLook = async <T>(send: () => Promise<T>, look: () => Promise<T | undefined>): Promise<T> => {
  try {
    return await send()
  } catch (failure) {
    const found = isUnsettled(failure) ? await look().catch(() => undefined) : undefined
    if (found === undefined) throw failure
    return found
  }
}

/** For taking something away: what is gone already, by this as well and nobody heard, needs nothing more. */
export const unlessGone = (failure: unknown): void => {
  if (!(failure instanceof ApiFailure && failure.code === 404)) throw failure
}

const request = async <T>(url: string, locale: string, { method = 'GET', body, merge, patience = PATIENCE }: CallOptions = {}): Promise<T> => {
  const signal = AbortSignal.timeout(patience)
  let response: Response
  let json
  try {
    response = await fetch(url, {
      method,
      headers: {
        accept: 'application/json',
        // Sites and services are named in the page's language, where they have a name in it.
        'accept-language': locale,
        ...(body !== undefined
          ? { 'content-type': merge ? 'application/merge-patch+json' : 'application/json' }
          : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
      credentials: 'same-origin',
      signal,
    })
    json = await response.json().catch((error: unknown) => {
      // Cut short, it is no answer; what refuses may be from something in between, which has no words for it.
      if (signal.aborted || response.ok) throw error
    })
  } catch {
    throw new ApiFailure(
      {
        apiVersion: 'v1',
        kind: 'Status',
        metadata: {},
        status: 'Failure',
        code: 0,
        reason: 'ServiceUnavailable',
      },
      // Waited for in vain, or the connection broke: a browser does not say whether it was sent before that.
      // What only reads can be asked again, whatever became of it.
      { unanswered: method !== 'GET' }
    )
  }
  if (!response.ok) {
    throw new ApiFailure(
      json?.kind === 'Status'
        ? json
        : {
            apiVersion: 'v1',
            kind: 'Status',
            metadata: {},
            status: 'Failure',
            code: response.status,
          }
    )
  }
  return json as T
}

/** What each reason the API refuses with comes to, where its own words are in another language. */
const REASONS: Partial<Record<NonNullable<Status['reason']>, 'TooMany' | 'Expired' | 'Invalid' | 'Refused' | 'Conflict'>> = {
  TooManyRequests: 'TooMany',
  Expired: 'Expired',
  Gone: 'Expired',
  Invalid: 'Invalid',
  BadRequest: 'Invalid',
  Unauthorized: 'Refused',
  Forbidden: 'Refused',
  NotFound: 'Refused',
  Conflict: 'Conflict',
  AlreadyExists: 'Conflict',
}

/**
 * A function giving a message fit to show, whatever was thrown: the API's
 * own, which is in English, or the page's in another language, and where the
 * API never answered or gave no reason.
 */
export const useMessageOf = (): ((error: unknown) => string) => {
  const locale = useLocale()
  const unreachable = useText(Locale.ErrorUnreachable)
  const unanswered = useText(Locale.ErrorUnanswered)
  const unknown = useText(Locale.ErrorUnknown)
  const tooMany = useText(Locale.ErrorTooMany)
  const expired = useText(Locale.ErrorExpired)
  const invalid = useText(Locale.ErrorInvalid)
  const refused = useText(Locale.ErrorRefused)
  const conflict = useText(Locale.ErrorConflict)
  const signedOut = useText(Locale.ErrorSignedOut)
  return useCallback(
    (error) => {
      if (error instanceof ApiFailure) {
        if (error.code === 0) return error.unanswered ? unanswered : unreachable
        // Nobody is signed in any more, which this page has yet to hear. `Failure` has the way back in beside it.
        if (error.code === 401 && error.status.details?.kind === 'Session') return signedOut
        if (locale === DEFAULT_LANGUAGE) return error.status.message ?? unknown
        const kind = error.status.reason && REASONS[error.status.reason]
        const said = { TooMany: tooMany, Expired: expired, Invalid: invalid, Refused: refused, Conflict: conflict }
        return kind ? said[kind] : unknown
      }
      return error instanceof Error && locale === DEFAULT_LANGUAGE ? error.message : unknown
    },
    [locale, unreachable, unanswered, unknown, tooMany, expired, invalid, refused, conflict, signedOut]
  )
}
