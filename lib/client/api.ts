import { useCallback } from 'react'
import { resourcePath } from '@fairgarden/id/lib/api/group'
import type { Status } from '@fairgarden/id/lib/api/schemas'
import { useHref } from '@fairgarden/id/lib/link'

/** A request the API refused, with the `Status` it said why in. */
export class ApiFailure extends Error {
  readonly status: Status

  constructor(status: Status) {
    super(status.message ?? 'Something went wrong.')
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
  return useCallback(
    <T>(path: string, options?: CallOptions) => request<T>(toHref(resourcePath('', path)), options),
    [toHref]
  )
}

const request = async <T>(url: string, { method = 'GET', body, merge }: CallOptions = {}): Promise<T> => {
  let response: Response
  try {
    response = await fetch(url, {
      method,
      headers: {
        accept: 'application/json',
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
      message: 'Could not reach the server. Check your connection and try again.',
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
            message: 'Something went wrong. Try again.',
          }
    )
  }
  return json as T
}

/** A message fit to show, whatever was thrown. */
export const messageOf = (error: unknown): string =>
  error instanceof Error ? error.message : 'Something went wrong. Try again.'
