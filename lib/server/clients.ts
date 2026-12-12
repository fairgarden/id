import { createHash, randomBytes } from 'node:crypto'
import { and, asc, eq, sql } from 'drizzle-orm'
import {
  ACCOUNT_CLIENT_ID,
  checkClaims,
  ConfigError,
  environmentOver,
  mountedServiceDefaults,
  parseServices,
  validateServices,
  type Service,
} from './config.ts'
import { db, type Executor } from './db.ts'
// Relative, as the CLI loads this with Node, which resolves no alias.
// eslint-disable-next-line no-relative-import-paths/no-relative-import-paths
import { nameIn, type Names } from '../names.ts'
import { clients } from './schema.ts'
import { appUrl, type Site } from './site.ts'

/**
 * The services that sign in with a site.
 *
 * Three places enrol one, all for a tenant:
 *
 * - a monolith enrols the apps it mounts beside this one that say they sign
 *   in with it (`fairgarden.idClient`), at their mounts on the site the
 *   request came to, for every tenant;
 * - a deployment for one tenant (`FG_TENANT`) enrols more through
 *   `FG_ID_SERVICE_*`, as it always could;
 * - and `pnpm clients add` enrols one in the database for one tenant, which
 *   is how a deployment serving many enrols anything of its own. Only a
 *   digest of its secret is kept.
 *
 * Loaded natively by the CLI as well, so it keeps to syntax Node can strip.
 */

export type ClientRow = typeof clients.$inferSelect

/** How a secret is kept, and compared: SHA-256, base64url. */
export const hashSecret = (secret: string): string => createHash('sha256').update(secret).digest('base64url')

/** A new client secret, for `pnpm clients add` and `pnpm clients secret`. */
export const generateClientSecret = (): string => randomBytes(32).toString('base64url')

const toService = (row: ClientRow): Service => ({
  id: row.id,
  name: row.name,
  names: row.names,
  url: row.url ?? undefined,
  secret: undefined,
  previousSecrets: [],
  secretHashes: row.secretHashes,
  redirectUris: row.redirectUris,
  postLogoutRedirectUris: row.postLogoutRedirectUris,
  claims: row.claims,
  claimsEndpoint: row.claimsEndpoint ?? undefined,
  metadata: row.metadata,
})

export const listClients = (database: Executor, tenant: string): Promise<ClientRow[]> =>
  database.select().from(clients).where(eq(clients.tenant, tenant)).orderBy(asc(clients.id))

/** Every service that signs in with `site`: what the deployment enrols, then the tenant's own. */
export const servicesFor = async (site: Site, database?: Executor): Promise<Service[]> => {
  const deployed = parseServices(
    environmentOver(
      mountedServiceDefaults((mount, tenantAware) => appUrl(site, mount, tenantAware)),
      { single: site.single }
    )
  )
  const own = (await listClients(database ?? (await db()), site.tenant)).map(toService)
  // The environment, and the monolith, have the last word on a client ID.
  const taken = new Set(deployed.map((service) => service.id))
  return validateServices([...deployed, ...own.filter((service) => !taken.has(service.id))])
}

/**
 * What a client is called to someone reading a language. The account is the
 * site's own client, so it goes by the site's name.
 */
export const clientNameIn = (
  { site, services, locale }: { site: Site; services: Service[]; locale: string | undefined },
  id: string
): string => {
  if (id === ACCOUNT_CLIENT_ID) return nameIn(site, locale)
  const service = services.find((candidate) => candidate.id === id)
  return service ? nameIn(service, locale) : id
}

export interface ClientInput {
  id: string
  name?: string
  /** What it is called in other languages, where that is something else. */
  names?: Names
  url?: string
  redirectUris?: string[]
  postLogoutRedirectUris?: string[]
  /** `scope:claim,claim` groups, as `FG_ID_SERVICE_<NAME>_CLAIMS` takes them. */
  claims?: Record<string, string[]>
  claimsEndpoint?: string
  metadata?: Record<string, unknown>
  /** Without one, a public client, which has to use PKCE. */
  secret?: string
}

const ID = /^[a-z0-9][a-z0-9._-]*$/

const titleCase = (value: string): string =>
  value
    .split(/[_.-]+/)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')

/** Enrol a service for one tenant, or change one, with the defaults `FG_ID_SERVICE_*` would have. */
export const saveClient = async (database: Executor, tenant: string, input: ClientInput): Promise<ClientRow> => {
  if (!ID.test(input.id) || input.id === ACCOUNT_CLIENT_ID) {
    throw new ConfigError(`${JSON.stringify(input.id)} cannot be a client ID here`)
  }
  const url = input.url?.replace(/\/+$/, '')
  const redirectUris = input.redirectUris?.length ? input.redirectUris : url ? [`${url}/auth/callback`] : []
  if (redirectUris.length === 0) throw new ConfigError(`${input.id} needs a URL or redirect URIs`)
  const claims = input.claims ?? {}
  checkClaims(input.id, claims)
  const claimsEndpoint =
    input.claimsEndpoint ?? (Object.keys(claims).length > 0 && url ? `${url}/api/v1alpha1/claimsreviews` : undefined)
  if (Object.keys(claims).length > 0 && !claimsEndpoint) {
    throw new ConfigError(`${input.id} supplies claims, so it needs a URL or a claims endpoint to ask`)
  }
  // No two of the tenant's services may supply one scope.
  const others = (await listClients(database, tenant)).filter((row) => row.id !== input.id)
  validateServices([...others.map(toService), { ...toService({} as ClientRow), id: input.id, claims }])

  const values = {
    name: input.name ?? titleCase(input.id),
    names: input.names ?? {},
    url: url ?? null,
    redirectUris,
    postLogoutRedirectUris: input.postLogoutRedirectUris ?? (url ? [url] : []),
    claims,
    claimsEndpoint: claimsEndpoint ?? null,
    metadata: input.metadata ?? {},
    ...(input.secret !== undefined ? { secretHashes: [hashSecret(input.secret)] } : {}),
    updatedAt: sql`now()`,
  }
  const [row] = await database
    .insert(clients)
    .values({ tenant, id: input.id, ...values })
    .onConflictDoUpdate({ target: [clients.tenant, clients.id], set: values })
    .returning()
  return row
}

/**
 * Give a service a new secret, keeping the one before it working until the
 * next time, so the service can switch whenever it redeploys.
 */
export const rotateClientSecret = async (
  database: Executor,
  tenant: string,
  id: string,
  secret = generateClientSecret()
): Promise<string | undefined> => {
  const [row] = await database
    .update(clients)
    .set({
      secretHashes: sql`jsonb_build_array(${hashSecret(secret)}::text) || coalesce(${clients.secretHashes} -> 0, '[]'::jsonb)`,
      updatedAt: sql`now()`,
    })
    .where(and(eq(clients.tenant, tenant), eq(clients.id, id)))
    .returning({ id: clients.id })
  return row ? secret : undefined
}

export const removeClient = async (database: Executor, tenant: string, id: string): Promise<boolean> =>
  (
    await database
      .delete(clients)
      .where(and(eq(clients.tenant, tenant), eq(clients.id, id)))
      .returning({ id: clients.id })
  ).length > 0
