import { createHash, createHmac, timingSafeEqual } from 'node:crypto'
import { and, eq, isNull, sql } from 'drizzle-orm'
import { getConfig, isLocalHost, type Service } from './config.ts'
import type { Executor, Transaction } from './db.ts'
import { ApiError } from './errors.ts'
import { accounts, organizations } from './schema.ts'
import type { Site } from './site.ts'

/**
 * How far along a site is in being set up, as far as having an account there
 * goes.
 *
 * Nobody has one on a new site until somebody opens it, with a key that only
 * whoever runs the deployment has: whoever that is sets the organization up,
 * and nobody else can have an account meanwhile. They say who its members are
 * in the service that keeps the membership, which then asks this one to invite
 * them (`api-invitations.ts`). With the first invitation the site is set up,
 * and from then on anybody may have an account, and join as the organization's
 * documents say.
 *
 * Somebody who opened it with an address that is not theirs, by a slip of the
 * keyboard, and then lost their session, has no way back in, and nobody else
 * has one at all. So until they have proven their address the key opens the
 * site again, for another account.
 *
 * A site that had accounts before there was any of this is set up.
 */

/** `Unopened`: nobody has an account. `Opening`: whoever opened it is setting it up. */
export type SiteStage = 'Unopened' | 'Opening' | 'SetUp'

/** Shorter than this, it may have been typed rather than generated. */
const SHORTEST = 24

/** The service whose `membership` claim says who is a member. */
export const membersServiceOf = (services: readonly Service[]): Service | undefined => services.find(({ claims }) => Object.hasOwn(claims, 'membership'))

/**
 * What opens a site: `FG_SETUP_KEY`, for a deployment serving one tenant; or,
 * for each of many, one made from `FG_ID_SECRET`, which `pnpm tenants key`
 * prints. Any of the secrets in use will do, so rotating them undoes nobody's
 * invitation to open one.
 */
export const setupKeysOf = ({ tenant, single }: Pick<Site, 'tenant' | 'single'>): string[] => {
  const { setupKey, secrets } = getConfig()
  if (single) return setupKey ? [setupKey] : []
  return [secrets.current, ...secrets.retired].flatMap((secret) => secret ?? []).map((secret) => createHmac('sha256', secret).update(`fg-id setup ${tenant}`).digest('base64url'))
}

/**
 * Whether a key is asked for: always where somebody else could get there
 * first. On a computer it is being worked on it is only where there is one,
 * and without it a site needs no setting up.
 */
export type KeyAsked = 'Asked' | 'Missing' | 'NotAsked'
export const keyAsked = (site: Pick<Site, 'tenant' | 'single' | 'base'>): KeyAsked => {
  const local = isLocalHost(new URL(site.base).hostname)
  if (setupKeysOf(site).some((key) => key.length >= SHORTEST) && (site.single || !local)) return 'Asked'
  return local ? 'NotAsked' : 'Missing'
}

const digest = (value: string) => createHash('sha256').update(value).digest()
/** Digests, so how long it takes says nothing of how much of it was right. */
const opens = (site: Site, sent: string | undefined): boolean =>
  sent !== undefined && setupKeysOf(site).reduce((found, key) => (key.length >= SHORTEST && timingSafeEqual(digest(sent.trim()), digest(key))) || found, false)

export interface Standing {
  stage: SiteStage
  /** Who opened it, while they are setting it up. */
  openedBy?: string
}

export const standingOf = async (database: Executor, tenant: string): Promise<Standing> => {
  const [row] = await database.select().from(organizations).where(eq(organizations.tenant, tenant))
  if (row) return row.setUpAt ? { stage: 'SetUp' } : { stage: 'Opening', openedBy: row.openedBy }
  const [anyone] = await database.select({ id: accounts.id }).from(accounts).where(eq(accounts.tenant, tenant)).limit(1)
  return { stage: anyone ? 'SetUp' : 'Unopened' }
}

/** Whoever opened a site, whether or not they are done setting it up: nobody, where it had accounts before it was opened by anybody. */
export const openerOf = async (database: Executor, tenant: string): Promise<string | undefined> =>
  (await database.select({ openedBy: organizations.openedBy }).from(organizations).where(eq(organizations.tenant, tenant)))[0]?.openedBy

/** Whether whoever opened a site could have no way back to their account: the address they gave has never been proven theirs. */
export const isOpenedUnproven = async (database: Executor, tenant: string, { stage, openedBy }: Standing): Promise<boolean> => {
  if (stage !== 'Opening' || !openedBy) return false
  const [opener] = await database.select({ emailVerified: accounts.emailVerified }).from(accounts).where(and(eq(accounts.tenant, tenant), eq(accounts.id, openedBy)))
  return !opener?.emailVerified
}

/** What a site has to say of its key to somebody signing in: whether it takes one now. */
export const keyAskedAt = async (database: Executor, site: Site, standing: Standing): Promise<KeyAsked> => {
  if (standing.stage === 'Unopened') return keyAsked(site)
  return keyAsked(site) === 'Asked' && (await isOpenedUnproven(database, site.tenant, standing)) ? 'Asked' : 'NotAsked'
}

const refused = (field: string, message: string) => new ApiError(403, 'Forbidden', message, { causes: [{ field, reason: 'SiteNotSetUp', message }] })

/**
 * Before somebody without an account is given one: refused where the site is
 * not set up and this is not whoever opens it. Returns what is left to do once
 * there is an account, in the same transaction.
 */
export const admitAccount = async (
  tx: Transaction,
  site: Site,
  { key, services }: { key?: string; services: readonly Service[] }
): Promise<(accountId: string) => Promise<void>> => {
  const nothing = async () => undefined
  // Two at once: the second waits, and finds that the site is open.
  await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${`fg-id setup ${site.tenant}`}, 0))`)
  const standing = await standingOf(tx, site.tenant)
  const { stage } = standing
  if (stage === 'SetUp') return nothing
  const asked = keyAsked(site)
  if (stage === 'Opening') {
    if (!key || (await keyAskedAt(tx, site, standing)) !== 'Asked') throw refused('spec.email', 'This site is still being set up. You can have an account once it is.')
    if (!opens(site, key)) throw refused('spec.setupKey', 'That is not the key this site is opened with.')
    // The account it was opened with stays, and is no more than anybody's.
    return async (accountId) => {
      await tx.update(organizations).set({ openedBy: accountId }).where(and(eq(organizations.tenant, site.tenant), isNull(organizations.setUpAt)))
    }
  }
  if (asked === 'NotAsked') return nothing
  if (asked === 'Missing') throw refused('spec.setupKey', `This site has not been opened, and has no key to open it with: set FG_SETUP_KEY to a random value of ${SHORTEST} characters or more.`)
  if (!opens(site, key)) throw refused('spec.setupKey', 'That is not the key this site is opened with.')
  return async (accountId) => {
    // With no service to say who its members are, there is nothing more to set up here.
    await tx.insert(organizations).values({ tenant: site.tenant, openedBy: accountId, ...(membersServiceOf(services) ? {} : { setUpAt: new Date() }) })
  }
}

/**
 * `organizer`, for the service that keeps the membership and nobody else: that
 * this is who opened the site, while they are setting it up. It says so in the
 * ID token, and is gone from the next one once they are done.
 */
export const organizerClaim = async (
  database: Executor,
  tenant: string,
  services: readonly Service[],
  { client, sub }: { client?: string; sub: string }
): Promise<{ organizer?: true }> => {
  if (!client || membersServiceOf(services)?.id !== client) return {}
  const { openedBy } = await standingOf(database, tenant)
  return openedBy === sub ? { organizer: true } : {}
}

/** Whoever opened a site is done setting it up: anybody may have an account from here on. */
export const setUp = async (database: Executor, tenant: string): Promise<void> => {
  await database
    .update(organizations)
    .set({ setUpAt: sql`coalesce(${organizations.setUpAt}, now())` })
    .where(eq(organizations.tenant, tenant))
}
