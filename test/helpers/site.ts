import { siteFor } from '@fairgarden/id/lib/server/site'

/**
 * Two sites the tests act on, both served from localhost so email goes to the
 * mock mailbox and passkeys are made for localhost. What one keeps, the other
 * must never find. Named here rather than from the config, which must not be
 * read before a test's database is set up.
 */
export const SITE = siteFor('one.test', { base: 'http://localhost:3010', name: 'Fair Garden' })
export const OTHER_SITE = siteFor('other.test', { base: 'http://localhost:3010', name: 'Fair Garden' })
