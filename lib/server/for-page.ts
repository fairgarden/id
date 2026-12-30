import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import type { Status } from '@fairgarden/id/lib/api/schemas'
import type { LanguageTag } from '@fairgarden/id/lib/languages'
import { nameIn } from '@fairgarden/id/lib/names'
import { accountSignInUrl, type ReturnPage } from '@fairgarden/id/lib/pages'
import { signedInAs } from './account-client.ts'
import type { Route } from './api-route.ts'
import { serve } from './api-serve.ts'
import { siteProvider } from './provider.ts'
import { localePath } from './remember.ts'
import { requireSite } from './site.ts'

/** How a page comes to somebody, and not what it asks: a page that somebody was led to from elsewhere may still look something up. */
const OF_THE_PAGE = ['origin', 'sec-fetch-site', 'sec-fetch-mode', 'sec-fetch-dest', 'sec-fetch-user', 'content-type', 'content-length']

/**
 * What the API answers a page that is made here, for whoever asked for the
 * page: as it would answer their browser, with their session and in the
 * page's language, so that no page shows what the API would not. For the few
 * that have to do without JavaScript. Of a refusal it is told the code, and
 * the reason of each cause. A `body` is for what is looked up by more than a
 * name, and never for what changes something: a page is only looked at.
 */
export const askForPage = async <T>(route: Route, { locale, ...params }: { tenant: string; name?: string; locale: string }, body?: unknown): Promise<{ code: number; body?: T; reasons?: (string | undefined)[] }> => {
  const asked = new Headers(await headers())
  for (const one of OF_THE_PAGE) asked.delete(one)
  asked.set('accept-language', locale)
  if (body !== undefined) asked.set('content-type', 'application/json')
  // Its own path is of no matter to a route that only reads. Whose site it is comes from the params and the host.
  const answer = await serve(route)(new Request('https://localhost/', { method: route.method, headers: asked, body: body === undefined ? undefined : JSON.stringify(body) }), { params: Promise.resolve(params) })
  if (answer.ok) return { code: answer.status, body: (await answer.json()) as T }
  const { details } = (await answer.json()) as Status
  return { code: answer.status, reasons: details?.causes?.map(({ reason }) => reason) }
}

/** Whoever asked for a page, where they have yet to prove that their own address is theirs: that keeps them from much, and the API says of a refusal only that it is one. */
export const unprovenHere = async (segment: string): Promise<{ account: string; address: string } | undefined> => {
  const asked = await headers()
  const account = await signedInAs(await requireSite(segment, asked), new Request('https://localhost/', { headers: asked }))
  return account && !account.emailVerified ? { account: account.id, address: account.email } : undefined
}

/** A service of the site by its client ID, for a page to name it and lead there: nothing where it has none by that. */
export const serviceOf = async (segment: string, locale: string, id: unknown): Promise<{ name: string; url?: string } | undefined> => {
  const { services } = await siteProvider(await requireSite(segment, await headers()))
  const service = services.find((one) => one.id === id)
  return service && { name: nameIn(service, locale), url: service.url }
}

/** For a page that somebody who is not signed in has opened: off to sign in, before anything of it is drawn, and back to it. */
export const signInFirst = async (segment: string, page: ReturnPage): Promise<never> => redirect(await signInAddress(segment, page))

/** Where a browser goes to sign in to the account, to come back to a page of it. */
export const signInAddress = async (segment: string, page: ReturnPage): Promise<string> =>
  `${accountSignInUrl((await requireSite(segment, await headers())).issuer)}?${new URLSearchParams({ page })}`

/** The address of a page here in its language, for another to send somebody on to. */
export const addressOf = async (segment: string, locale: string, path: string): Promise<string> => `${(await requireSite(segment, await headers())).issuer}${localePath(locale as LanguageTag, path).replace(/\/$/, '')}`
