import { and, asc, eq, sql } from 'drizzle-orm'
import {
  ACCOUNT_CLIENT_ID,
  RESERVED_IDS,
  assertWebUrl,
  checkClaims,
  ConfigError,
  environmentOver,
  isWebUrl,
  mountedServiceDefaults,
  parseServices,
  validateServices,
  type Service,
} from './config.ts'
import { db, type Executor } from './db.ts'
// Relative, as the CLI loads this with Node, which resolves no alias.
// eslint-disable-next-line no-relative-import-paths/no-relative-import-paths
import { nameIn, type Names } from '../names.ts'
import { clientClaims, clientNames, clients, clientScopes, clientUris } from './schema.ts'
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
 *   is how a deployment serving many enrols anything of its own.
 *
 * None shares a secret with this service. Each signs in with a key it alone
 * has, and publishes the other half of at its `jwksUri`: for a service that
 * serves many tenants, at its URL for each, so it is somebody else on each.
 *
 * Loaded natively by the CLI as well, so it keeps to syntax Node can strip.
 */

/** The services enrolled in the database for a tenant. */
export const listClients = async (database: Executor, tenant: string): Promise<Service[]> => {
  const rows = await database.select().from(clients).where(eq(clients.tenant, tenant)).orderBy(asc(clients.id))
  if (rows.length === 0) return []
  const names = await database.select().from(clientNames).where(eq(clientNames.tenant, tenant))
  const uris = await database
    .select()
    .from(clientUris)
    .where(eq(clientUris.tenant, tenant))
    .orderBy(asc(clientUris.uri))
  const scopes = await database
    .select({ clientId: clientScopes.clientId, scope: clientScopes.scope, claim: clientClaims.claim })
    .from(clientScopes)
    .leftJoin(clientClaims, and(eq(clientClaims.tenant, clientScopes.tenant), eq(clientClaims.scope, clientScopes.scope)))
    .where(eq(clientScopes.tenant, tenant))
    .orderBy(asc(clientScopes.scope), asc(clientClaims.claim))

  return rows.flatMap(({ id, name, url, jwksUri, claimsEndpoint }) => {
    // Left out, so that it is nobody's trouble but its own.
    if (!jwksUri || !isWebUrl(jwksUri)) {
      const why = jwksUri ? `${JSON.stringify(jwksUri)}, for its keys, is not a whole URL` : 'it has no keys'
      console.warn(`[id] ${id} cannot sign in to ${tenant}: ${why}. Enrol it again: pnpm clients add ${id} --jwks-uri URL`)
      return []
    }
    const uriFor = (use: string) => uris.filter((row) => row.clientId === id && row.use === use).map(({ uri }) => uri)
    const claims: Record<string, string[]> = {}
    for (const { clientId, scope, claim } of scopes) {
      if (clientId === id) (claims[scope] ??= []).push(...(claim ? [claim] : []))
    }
    return [
      {
        id,
        name,
        names: Object.fromEntries(names.filter((row) => row.clientId === id).map((row) => [row.locale, row.name])),
        url: url ?? undefined,
        jwksUri,
        redirectUris: uriFor('sign-in'),
        postLogoutRedirectUris: uriFor('sign-out'),
        claims,
        claimsEndpoint: claimsEndpoint ?? undefined,
        // Only a deployment says this so far, of the services it enrols itself.
        requires: [],
      },
    ]
  })
}

/** Every service that signs in with `site`: what the deployment enrols, then the tenant's own. */
export const servicesFor = async (site: Site, database?: Executor): Promise<Service[]> => {
  const deployed = parseServices(
    environmentOver(
      mountedServiceDefaults((mount, tenantAware) => appUrl(site, mount, tenantAware)),
      { single: site.single }
    )
  )
  const own = await listClients(database ?? (await db()), site.tenant)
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
  /** Where it publishes the keys it signs in with. */
  jwksUri?: string
}

const ID = /^[a-z0-9][a-z0-9._-]*$/

const titleCase = (value: string): string =>
  value
    .split(/[_.-]+/)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')

/** Enrol a service for one tenant, or change one, with the defaults `FG_ID_SERVICE_*` would have. */
export const saveClient = async (database: Executor, tenant: string, input: ClientInput): Promise<void> => {
  const { id } = input
  if (!ID.test(id) || RESERVED_IDS.includes(id)) {
    throw new ConfigError(`${JSON.stringify(id)} cannot be a client ID here`)
  }
  const url = input.url?.replace(/\/+$/, '')
  const redirectUris = input.redirectUris?.length ? input.redirectUris : url ? [`${url}/auth/callback`] : []
  if (redirectUris.length === 0) throw new ConfigError(`${id} needs a URL or redirect URIs`)
  const jwksUri = input.jwksUri ?? (url ? `${url}/auth/jwks` : undefined)
  if (!jwksUri) throw new ConfigError(`${id} needs a URL or a JWKS URI, for the keys it signs in with`)
  assertWebUrl(`The URL of ${id}`, url)
  assertWebUrl(`The JWKS URI of ${id}`, jwksUri)
  const postLogoutRedirectUris = input.postLogoutRedirectUris ?? (url ? [url] : [])
  const claims = input.claims ?? {}
  checkClaims(id, claims)
  const claimsEndpoint =
    input.claimsEndpoint ?? (Object.keys(claims).length > 0 && url ? `${url}/api/v1alpha1/claimsreviews` : undefined)
  if (Object.keys(claims).length > 0 && !claimsEndpoint) {
    throw new ConfigError(`${id} supplies claims, so it needs a URL or a claims endpoint to ask`)
  }

  await database.transaction(async (tx) => {
    const name = input.name ?? titleCase(id)
    const values = { name, url: url ?? null, jwksUri, claimsEndpoint: claimsEndpoint ?? null, updatedAt: sql`now()` }
    await tx
      .insert(clients)
      .values({ tenant, id, ...values })
      .onConflictDoUpdate({ target: [clients.tenant, clients.id], set: values })
    // What it was enrolled with before, all of it, is replaced.
    for (const table of [clientNames, clientUris, clientScopes]) {
      await tx.delete(table).where(and(eq(table.tenant, tenant), eq(table.clientId, id)))
    }
    // The database refuses two services supplying one scope; say which.
    const taken = await tx.select().from(clientScopes).where(eq(clientScopes.tenant, tenant))
    for (const { scope, clientId } of taken) {
      if (scope in claims) throw new ConfigError(`More than one service supplies the "${scope}" scope: ${clientId} does`)
    }

    const names = Object.entries(input.names ?? {}).flatMap(([locale, called]) =>
      called ? [{ tenant, clientId: id, locale, name: called }] : []
    )
    if (names.length) await tx.insert(clientNames).values(names)
    await tx.insert(clientUris).values([
      ...[...new Set(redirectUris)].map((uri) => ({ tenant, clientId: id, use: 'sign-in' as const, uri })),
      ...[...new Set(postLogoutRedirectUris)].map((uri) => ({ tenant, clientId: id, use: 'sign-out' as const, uri })),
    ])
    const scopes = Object.entries(claims)
    if (scopes.length) await tx.insert(clientScopes).values(scopes.map(([scope]) => ({ tenant, clientId: id, scope })))
    const named = scopes.flatMap(([scope, list]) => [...new Set(list)].map((claim) => ({ tenant, scope, claim })))
    if (named.length) await tx.insert(clientClaims).values(named)
  })
}

export const removeClient = async (database: Executor, tenant: string, id: string): Promise<boolean> =>
  (
    await database
      .delete(clients)
      .where(and(eq(clients.tenant, tenant), eq(clients.id, id)))
      .returning({ id: clients.id })
  ).length > 0
