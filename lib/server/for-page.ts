import { headers } from 'next/headers'
import type { Status } from '@fairgarden/id/lib/api/schemas'
import type { Route } from './api-route.ts'
import { serve } from './api-serve.ts'

/**
 * What the API answers a page that is made here, for whoever asked for the
 * page: as it would answer their browser, with their session and in the
 * page's language, so that no page shows what the API would not. For the few
 * that have to do without JavaScript. Of a refusal it is told the code, and
 * the reason of each cause.
 */
export const askForPage = async <T>(route: Route, { locale, ...params }: { tenant: string; name: string; locale: string }): Promise<{ code: number; body?: T; reasons?: (string | undefined)[] }> => {
  const asked = new Headers(await headers())
  asked.set('accept-language', locale)
  // Its own path is of no matter to a route that only reads. Whose site it is comes from the params and the host.
  const answer = await serve(route)(new Request('https://localhost/', { headers: asked }), { params: Promise.resolve(params) })
  if (answer.ok) return { code: answer.status, body: (await answer.json()) as T }
  const { details } = (await answer.json()) as Status
  return { code: answer.status, reasons: details?.causes?.map(({ reason }) => reason) }
}
