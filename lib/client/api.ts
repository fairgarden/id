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

  constructor(status: Status) {
    super(status.message ?? status.reason ?? `HTTP ${status.code}`)
    this.name = 'ApiFailure'
    this.status = status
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

const request = async <T>(url: string, locale: string, { method = 'GET', body, merge }: CallOptions = {}): Promise<T> => {
  let response: Response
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
    })
  } catch {
    throw new ApiFailure({
      apiVersion: 'v1',
      kind: 'Status',
      metadata: {},
      status: 'Failure',
      code: 0,
      reason: 'ServiceUnavailable',
    })
  }
  const json = await response.json().catch(() => undefined)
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
  const unknown = useText(Locale.ErrorUnknown)
  const tooMany = useText(Locale.ErrorTooMany)
  const expired = useText(Locale.ErrorExpired)
  const invalid = useText(Locale.ErrorInvalid)
  const refused = useText(Locale.ErrorRefused)
  const conflict = useText(Locale.ErrorConflict)
  return useCallback(
    (error) => {
      if (error instanceof ApiFailure) {
        if (error.code === 0) return unreachable
        if (locale === DEFAULT_LANGUAGE) return error.status.message ?? unknown
        const kind = error.status.reason && REASONS[error.status.reason]
        const said = { TooMany: tooMany, Expired: expired, Invalid: invalid, Refused: refused, Conflict: conflict }
        return kind ? said[kind] : unknown
      }
      return error instanceof Error && locale === DEFAULT_LANGUAGE ? error.message : unknown
    },
    [locale, unreachable, unknown, tooMany, expired, invalid, refused, conflict]
  )
}
