/**
 * The pages of someone's account, in the sidebar's order, below the locale; and
 * after them those of whoever checks other people's details.
 * Signing in comes back to whichever of them was asked for, and to nowhere
 * else.
 */
export const ACCOUNT_PAGES = [
  '/',
  '/account',
  '/account/passkeys',
  '/account/checks',
  '/account/sharing',
  '/account/decisions',
  '/checks',
  '/checks/person',
  '/checks/locked',
  '/tags',
] as const

export type AccountPage = (typeof ACCOUNT_PAGES)[number]

/** What can be in a path as `encodeURIComponent` writes it, and not one of those that lead a level up or nowhere: `.`, `..`, or either of them written another way. */
const WRITTEN = "(?!(?:\\.|%2[eE]){1,2}$)(?:[\\w.!~*'()-]|%[\\dA-F]{2}){1,600}"
/** What name tags that were made at once are called. */
const MADE = '[\\da-f]{8}(?:-[\\da-f]{4}){3}-[\\da-f]{12}'
const IS_MADE = new RegExp(`^${MADE}$`)
/**
 * Some that signing in comes back to have a name in their path: name tags that
 * were made, whose page is opened on a phone to write their chips, and a tray;
 * each with a page to print from.
 * And those for who holds which position, which the server makes for whoever
 * asks: all of them, and one, as an address has it.
 */
const NAMED = new RegExp(`^/(?:tags/(?:${MADE}|trays/[a-z\\d-]{1,40}(?:/for/${MADE})?)(?:/print)?|positions(?:/${WRITTEN})?)$`)

/** A tray's page. For name tags that somebody is about to print in it, those are in its path, so that it leads back to them. */
export const trayPage = (tray: string, tags?: string): `/tags/${string}` => `/tags/trays/${tray}${tags === undefined ? '' : `/for/${tags}`}`
/** The name tags that such a path has in it, which anybody can have written. */
export const tagsIn = (name: string): string | undefined => (IS_MADE.test(name) ? name : undefined)
export type ReturnPage = AccountPage | `/tags/${string}` | '/positions' | `/positions/${string}`
/** The page that was asked for, where signing in comes back to it. */
export const returnPageOf = (asked: string | null): ReturnPage | undefined =>
  asked !== null && ((ACCOUNT_PAGES as readonly string[]).includes(asked) || NAMED.test(asked)) ? (asked as ReturnPage) : undefined

/** A page's public URL at an issuer: the first is the issuer itself. */
export const pageUrl = (issuer: string, page: AccountPage): string => (page === '/' ? issuer : `${issuer}${page}`)

/** Where to go to sign in to the account; `?page=` says which page to come back to. */
export const accountSignInUrl = (issuer: string): string => `${issuer}/auth/signin`

/** Where the provider sends someone back to, signed in to the account. */
export const accountCallbackUrl = (issuer: string): string => `${issuer}/auth/callback`
