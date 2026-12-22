/** How long what somebody does here lasts, in days: for the provider, which goes by it, and for the page that tells them. */
export const LIFETIME_DAYS = {
  /** Being signed in, in one browser. */
  session: 14,
  /** What they let a service have. */
  grant: 365,
} as const

export const seconds = (days: number): number => days * 24 * 60 * 60
