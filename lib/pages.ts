/**
 * The pages of someone's account, in the sidebar's order, below the locale.
 * Signing in comes back to whichever of them was asked for, so the provider
 * has to know each one.
 */
export const ACCOUNT_PAGES = [
  '/',
  '/account',
  '/account/passkeys',
  '/account/appearance',
  '/account/sharing',
  '/account/decisions',
] as const

export type AccountPage = (typeof ACCOUNT_PAGES)[number]

/** A page's public URL at an issuer, as it is registered: the first is the issuer itself. */
export const pageUrl = (issuer: string, page: AccountPage): string => (page === '/' ? issuer : `${issuer}${page}`)
