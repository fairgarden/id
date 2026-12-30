import { returnPageOf, type ReturnPage } from '@fairgarden/id/lib/pages'

/**
 * Signing in to the account, as the browser has it on the way: what it is
 * sent out with, what it comes back with, and who is sent out at all. See
 * `account-client.ts`.
 */

/** As long as the sign-in it is for may take. */
export const FLOW_SECONDS = 60 * 60
/** The longest page that is come back to, in letters: a browser keeps only so much in one cookie. */
const LONGEST_PAGE = 500
/** In a `state`: when it was made, in as many letters each time, so that of two the earlier comes first. */
const WHEN = 8

/**
 * What the provider gives back with the code: when the sign-in began, what
 * nobody can guess, and the page it is for, which is known by it even where
 * the cookie is gone.
 */
export const stateFor = (page: ReturnPage, random: string, now = Date.now()): string => `${now.toString(36).padStart(WHEN, '0')}${random}.${page.length > LONGEST_PAGE ? '' : Buffer.from(page).toString('base64url')}`

/** The page a sign-in is for: one of the account's, or its first where it does not say. */
export const pageIn = (state: string): ReturnPage => returnPageOf(Buffer.from(state.split('.')[1] ?? '', 'base64url').toString()) ?? '/'

/** Whether a sign-in began so lately that its cookie would be here still, if the browser kept any. */
export const beganJustNow = (state: string, now = Date.now()): boolean => {
  const began = Number.parseInt(state.slice(0, WHEN), 36)
  return began <= now && now - began < FLOW_SECONDS * 1000
}

/** Each tab that signs in has a cookie of its own, by the start of the `state` it is sent out with. */
const FLOW_COOKIE = 'fg_id_account_flow_'
/** How many can be signing in at once. A browser keeps only so much for a site, and opens all of its tabs again in the morning. */
const MOST_FLOWS = 5
/** The cookie for a `state` that is one: undefined for anything else, which is in no cookie's name. */
export const flowCookieFor = (state: string): string | undefined => (/^[\w-]{16,}\.[\w-]*$/.test(state) ? `${FLOW_COOKIE}${state.slice(0, WHEN + 4)}` : undefined)
/** Those to let go of before there is another: the oldest, by their names. */
export const flowsTooMany = (cookies: string | null): string[] => {
  const all = [...new Set((cookies ?? '').split(';').map((one) => one.split('=')[0].trim()))].filter((name) => name.startsWith(FLOW_COOKIE)).sort()
  return all.slice(0, Math.max(0, all.length + 1 - MOST_FLOWS))
}

/**
 * Whether somebody opened a page, which is all that a sign-in begins with: not
 * a script that fetches one, nor a browser that has one ready in case. A
 * browser says so itself, and one that says nothing of it is taken at its
 * request.
 */
export const isOpened = ({ method, headers }: Request): boolean => {
  const isOr = (name: string, value: string) => (headers.get(name) ?? value) === value
  const isAhead = /prefetch|prerender/.test(`${headers.get('sec-purpose')} ${headers.get('purpose')}`)
  return method === 'GET' && isOr('sec-fetch-mode', 'navigate') && isOr('sec-fetch-dest', 'document') && !headers.has('rsc') && !isAhead
}

/** Why somebody is on the page that is there in place of a sign-in, as its address has it. */
export const NOT_SIGNED_IN = ['access_denied', 'expired', 'not_kept', 'sign_in_failed'] as const
export type NotSignedInWhy = (typeof NOT_SIGNED_IN)[number]
/** What is not one of those comes from the provider, and says that it did not work. */
export const whyIn = (error: string): NotSignedInWhy => NOT_SIGNED_IN.find((one) => one === error) ?? 'sign_in_failed'

/** The page that they were after, for them to try again. */
export const AGAIN_COOKIE = 'fg_id_account_again'
