import type { Status } from '@fairgarden/id/lib/api/schemas'
import type { Route } from './api-route.ts'
import { serve } from './api-serve.ts'

/**
 * What the forms go by that a browser sends by itself, on pages that do
 * without JavaScript. Each is done through the API, as the same thing would be
 * with JavaScript, and with all that this refuses. The browser goes back to
 * the page then, and a cookie says what became of it.
 */

/** Whether it is from a page of this service. These pages tell nobody where somebody came from, and so a browser says `Origin: null` of a form on them. This it says of every request. */
export const isFromHere = (request: Request): boolean => request.headers.get('sec-fetch-site') === 'same-origin'

export interface Answered<T> {
  code: number
  body: T
  /** Of a refusal, why, by each of its causes; and which field each is about. */
  causes: { reason?: string; field?: string }[]
}

/** Ask the API as whoever sent the form, in the language of the page it was on. */
export const askingFor =
  (request: Request, tenant: string, locale: string) =>
  async <T>(route: Route, { name, body }: { name?: string; body?: unknown } = {}): Promise<Answered<T>> => {
    const headers = new Headers(request.headers)
    for (const one of ['origin', 'content-length', 'content-type']) headers.delete(one)
    headers.set('accept-language', locale)
    if (body !== undefined) headers.set('content-type', 'application/json')
    const answer = await serve(route)(new Request('https://localhost/', { method: route.method, headers, body: body === undefined ? undefined : JSON.stringify(body) }), {
      params: Promise.resolve({ tenant, ...(name === undefined ? {} : { name }) }),
    })
    const said = (await answer.json()) as T
    return { code: answer.status, body: said, causes: answer.ok ? [] : ((said as Status).details?.causes ?? []) }
  }

/** Back to a page beside where the form was sent, which it is in every language, on every site and wherever the app is mounted. */
export const backTo = (location: string, cookies: readonly string[] = []): Response => {
  const headers = new Headers({ location, 'cache-control': 'no-store' })
  for (const cookie of cookies) headers.append('set-cookie', cookie)
  return new Response(null, { status: 303, headers })
}
/** With no path of its own, it is for the pages beside where the form was sent alone. */
export const cookieFor = (name: string, value: string, seconds: number): string => `${name}=${value}; Max-Age=${seconds}; HttpOnly; SameSite=Lax`

/** What a cookie of that name reads. */
export const readCookie = (cookies: string | null, name: string): string | undefined => new RegExp(`(?:^|;\\s*)${name}=([^;]+)`).exec(cookies ?? '')?.[1]
