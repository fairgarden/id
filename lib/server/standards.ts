/**
 * What this service asks of the organization's documents, each question by the
 * standard that a policy there answers. Everything goes by this list: what is
 * asked, what a delivered policy has to have in it, and what a policy that is
 * shown says it is for. Another question is added here, and nowhere else.
 */
export const STANDARDS = {
  sharing: 'accounts.fairgarden.org/policies/sharing',
  verifying: 'accounts.fairgarden.org/policies/verifying',
  correcting: 'accounts.fairgarden.org/policies/correcting',
  locking: 'accounts.fairgarden.org/policies/locking',
  'name-tag': 'accounts.fairgarden.org/policies/name-tag',
  writing: 'accounts.fairgarden.org/policies/writing',
  retention: 'accounts.fairgarden.org/policies/retention',
  positions: 'authorities.fairgarden.org/policies/positions',
  bodies: 'authorities.fairgarden.org/policies/bodies',
  'position-keeping': 'authorities.fairgarden.org/policies/position-keeping',
} as const

/** Each as the package that answers it, by its path: `org/fairgarden/accounts/policies/sharing`. */
export const PACKAGES: readonly string[] = Object.values(STANDARDS).map((standard) => `org/fairgarden/${standard.split('.')[0]}/policies/${standard.split('/').pop()}`)
