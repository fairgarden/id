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
] as const

export type AccountPage = (typeof ACCOUNT_PAGES)[number]

/** A page's public URL at an issuer: the first is the issuer itself. */
export const pageUrl = (issuer: string, page: AccountPage): string => (page === '/' ? issuer : `${issuer}${page}`)

/** Where to go to sign in to the account; `?page=` says which page to come back to. */
export const accountSignInUrl = (issuer: string): string => `${issuer}/auth/signin`

/** Where the provider sends someone back to, signed in to the account. */
export const accountCallbackUrl = (issuer: string): string => `${issuer}/auth/callback`
