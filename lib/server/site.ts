import type { IncomingHttpHeaders } from 'node:http'
import { decodeTenant } from '@fairgarden/indicators'
import { eq } from 'drizzle-orm'
// Relative, as the CLI loads this with Node, which resolves no alias.
/* eslint-disable no-relative-import-paths/no-relative-import-paths */
import type { Logo, Logos } from '../brand.ts'
import { indicators } from '../indicators.ts'
import { nameIn, type Name, type Names } from '../names.ts'
/* eslint-enable no-relative-import-paths/no-relative-import-paths */
import { DELIVERY_PACKAGE, env, getConfig, isLocalHost, isOwnHost, isPreviewHost, mountedApps, mountPath, originAt, PROCEDURE_PACKAGE, publicUrl, trimSlash } from './config.ts'
import { db, type Executor } from './db.ts'
import { logos, tenantNames, tenants } from './schema.ts'

/**
 * The site a request is for: which tenant, and where this service is for it.
 *
 * Every route is under the tenant segment `@fairgarden/indicators` writes —
 * `host~acme.org` on a tenant's own domain, `path~acme.org` on a preview,
 * where the tenant is the first segment of the public path. So the tenant is
 * the hostname, and the issuer follows from how the request reached it:
 *
 *     https://acme.org/id/...                  issuer https://acme.org/id
 *     https://x.vercel.app/id/acme.org/...     issuer https://x.vercel.app/id/acme.org
 *
 * A deployment for one tenant (`FG_TENANT`) serves it on every host with
 * nothing in the path, and its issuer is what it always was: `FG_ID_URL`, or
 * the Vercel deployment's domain, at the mount.
 *
 * Loaded natively by the CLI as well, so it keeps to syntax Node can strip.
 */

export interface Site {
  /** The tenant's hostname, lowercase: every row this service keeps is keyed by it. */
  tenant: string
  /** Whether the deployment serves this tenant alone, configured by its environment. */
  single: boolean
  /** Whether the tenant is the first segment of the public path, as on a preview. */
  inPath: boolean
  /**
   * Scheme, host and port the request came to, before any mount: the
   * tenant's own domain, a preview's, or the one tenant's public URL.
   */
  base: string
  /** The OIDC issuer: this service, for this tenant. */
  issuer: string
  /** Scheme, host and port of the issuer. */
  origin: string
  /**
   * The issuer's path, which this service's own public paths go under and
   * its cookies are scoped to: the mount, and the tenant on a preview.
   * `''` at the root.
   */
  basePath: string
  /** What people see this site called, and what else it is called in other languages. */
  name: string
  names: Names
}

/** A site as someone reading a language knows it. */
export const siteIn = <T extends Name>(site: T, locale: string | undefined): T => ({ ...site, name: nameIn(site, locale) })

type Headers = { get(name: string): string | null } | IncomingHttpHeaders

const header = (headers: Headers, name: string): string | undefined => {
  const value =
    typeof (headers as { get?: unknown }).get === 'function'
      ? (headers as { get(name: string): string | null }).get(name)
      : (headers as IncomingHttpHeaders)[name]
  const first = Array.isArray(value) ? value[0] : value
  return first?.split(',')[0]?.trim() || undefined
}

/** `acme.org:3000` -> `acme.org`, as Next hands a host to a rewrite. */
const hostnameOf = (host: string): string => host.replace(/:\d+$/, '').replace(/\.$/, '').toLowerCase()

/**
 * Where an app mounted at `mount` is for this site. On a preview an app with
 * a tenant segment has the tenant after its mount, as this one does, and one
 * without serves every tenant at its mount alone.
 */
export const appUrl = (site: Pick<Site, 'base' | 'inPath' | 'tenant'>, mount: string, tenantAware = true): string =>
  `${site.base}${mount}${site.inPath && tenantAware ? `/${site.tenant}` : ''}`

/**
 * Another of the deployment's services, for a site. A variable says where it
 * is, with `{tenant}` standing for the tenant's hostname where each has its
 * own; or it is mounted beside this one in a monolith, where it is as it works
 * that out itself. Undefined where there is none.
 */
const neighborUrl = (site: Site, variable: string, pkg: string, itsOwn: string): string | undefined => {
  const configured = env(variable)
  if (configured) return trimSlash(configured.replaceAll('{tenant}', site.tenant))
  const mounted = mountedApps()[pkg]
  if (!mounted) return undefined
  return site.single ? `${trimSlash(env(itsOwn) ?? publicUrl())}${mounted.mount}` : appUrl(site, mounted.mount, mounted.tenant === true)
}

/** Where the organization's documents are, and what is in force is said from. */
export const procedureUrl = (site: Site): string | undefined => neighborUrl(site, 'FG_ID_PROCEDURE_URL', PROCEDURE_PACKAGE, 'FG_PROCEDURE_URL')

/** Where email and letters are sent from. It is told how to reach somebody, which no other service is: see `api-contacts.ts`. */
export const deliveryUrl = (site: Site): string | undefined => neighborUrl(site, 'FG_ID_DELIVERY_URL', DELIVERY_PACKAGE, 'FG_DELIVERY_URL')

/**
 * The site a route's tenant segment and the request's headers name, or
 * undefined for a segment the rewrites did not write. Says nothing about
 * whether this deployment serves that tenant: see `requireSite`.
 */
export const resolveSite = (segment: unknown, headers: Headers): Site | undefined => {
  const decoded = decodeTenant(segment)
  if (!decoded) return undefined
  const configured = indicators.config.tenant?.single
  if (configured !== undefined && decoded.host !== configured) return undefined

  const host = header(headers, 'host')
  const scheme = header(headers, 'x-forwarded-proto') ?? 'https'
  const mount = mountPath()

  // On a tenant's own domain the rewrite copied the host into the segment,
  // so the two agree. When they do not, the build put one tenant on every
  // host — FG_TENANT — whether or not this process was told so too.
  const single = !decoded.inPath && (configured !== undefined || !host || hostnameOf(host) !== decoded.host)
  if (decoded.inPath && !(host && URL.canParse(`http://${host}`) && isOwnHost(host))) return undefined
  const base = single ? publicUrl() : originAt(host!, scheme)

  const issuer = appUrl({ base, inPath: decoded.inPath, tenant: decoded.host }, mount)
  const url = new URL(issuer)
  return {
    tenant: decoded.host,
    single,
    inPath: decoded.inPath,
    base,
    issuer,
    origin: url.origin,
    basePath: url.pathname === '/' ? '' : url.pathname,
    ...getConfig().brand,
  }
}

/** A site with no tenant in the path, for the CLI and tests: the tenant's own domain. */
export const siteFor = (
  tenant: string,
  { single = false, base = `https://${tenant}`, name }: { single?: boolean; base?: string; name?: string } = {}
): Site => {
  const issuer = `${base}${mountPath()}`
  const url = new URL(issuer)
  return {
    tenant,
    single,
    inPath: false,
    base,
    issuer,
    origin: url.origin,
    basePath: url.pathname === '/' ? '' : url.pathname,
    ...(name ? { name, names: {} } : getConfig().brand),
  }
}

export class TenantNotFound extends Error {
  constructor(tenant?: string) {
    super(tenant ? `${tenant} is not served here` : 'No such site')
    this.name = 'TenantNotFound'
  }
}

/** What a deployment serving many keeps about a tenant. */
export interface Tenant {
  name: string | null
  names: Names
  logos: Logos
}

/** Tenants looked up recently: known for a minute, unknown for a few seconds. */
const known = new Map<string, Tenant | undefined>()
const checkedAt = new Map<string, number>()
const KNOWN_MS = 60_000
const UNKNOWN_MS = 5_000

/**
 * A tenant this deployment serves, with its name and logos, or undefined. Serving many,
 * a tenant has to be added first (`pnpm tenants add`), so nobody can make it
 * keep keys and rows for a hostname of their choosing — a preview takes any
 * in its path. Serving one, it is always that one.
 */
export const findTenant = async (tenant: string): Promise<Tenant | undefined> => {
  const at = checkedAt.get(tenant)
  const cached = known.get(tenant)
  if (at !== undefined && Date.now() - at < (cached ? KNOWN_MS : UNKNOWN_MS)) return cached
  const found = await readTenant(await db(), tenant)
  // Kept small: a preview can be asked for any number of hostnames.
  if (known.size > 1000) {
    known.clear()
    checkedAt.clear()
  }
  known.set(tenant, found)
  checkedAt.set(tenant, Date.now())
  return found
}

const toLogo = (row: typeof logos.$inferSelect): Logo => ({
  light: { file: row.lightFile, width: row.lightWidth, height: row.lightHeight },
  ...(row.darkFile ? { dark: { file: row.darkFile, width: row.darkWidth!, height: row.darkHeight! } } : {}),
})

const readTenant = async (database: Executor, tenant: string): Promise<Tenant | undefined> => {
  const [row] = await database.select({ name: tenants.name }).from(tenants).where(eq(tenants.tenant, tenant))
  if (!row) return undefined
  const names = await database.select().from(tenantNames).where(eq(tenantNames.tenant, tenant))
  const own = await database.select().from(logos).where(eq(logos.tenant, tenant))
  const site = own.find(({ service }) => service === null)
  const services = own.flatMap((logo) => (logo.service === null ? [] : [[logo.service, toLogo(logo)] as const]))
  return {
    name: row.name,
    names: Object.fromEntries(names.map(({ locale, name }) => [locale, name])),
    logos: {
      ...(site ? { site: toLogo(site) } : {}),
      ...(services.length ? { services: Object.fromEntries(services) } : {}),
    },
  }
}

/** Serve a tenant, under a name of its own if it has one: `pnpm tenants add`. */
export const saveTenant = (database: Executor, tenant: string, called?: Name): Promise<void> =>
  database.transaction(async (tx) => {
    const name = called?.name ?? null
    await tx.insert(tenants).values({ tenant, name }).onConflictDoUpdate({ target: tenants.tenant, set: { name } })
    await tx.delete(tenantNames).where(eq(tenantNames.tenant, tenant))
    const names = Object.entries(called?.names ?? {}).flatMap(([locale, other]) =>
      other ? [{ tenant, locale, name: other }] : []
    )
    if (names.length) await tx.insert(tenantNames).values(names)
  })

/** Forget what `findTenant` remembers, for tests and the CLI. */
export const forgetTenants = (): void => {
  known.clear()
  checkedAt.clear()
}

/**
 * Whether a page's tenant segment may be served without reading the request:
 * false only for a preview's tenant that a deployment serving many was never
 * told of. A tenant's own domain reaches the deployment only once pointed at
 * it; its API still refuses one nobody added.
 */
export const previewTenantServed = async (segment: unknown): Promise<boolean> => {
  const decoded = decodeTenant(segment)
  if (!decoded?.inPath || indicators.config.tenant?.single !== undefined) return true
  return (await findTenant(decoded.host)) !== undefined
}

/**
 * The site a request is for, once it is one this deployment serves; throws
 * `TenantNotFound` otherwise.
 */
export const requireSite = async (segment: unknown, headers: Headers): Promise<Site> => {
  const site = resolveSite(segment, headers)
  if (!site) throw new TenantNotFound()
  if (site.single) {
    // Named in the database too, if anyone gave it a name there; never required.
    const row = await findTenant(site.tenant).catch(() => undefined)
    return row?.name ? { ...site, name: row.name, names: row.names } : site
  }
  const row = await findTenant(site.tenant)
  if (!row) throw new TenantNotFound(site.tenant)
  return row.name ? { ...site, name: row.name, names: row.names } : site
}

/** Answer a request outside the API for the site it is for, or that there is no such site. */
export const atSite =
  (answer: (site: Site, request: Request) => Promise<Response>) =>
  async (request: Request, { params }: { params: Promise<{ tenant: string }> }): Promise<Response> => {
    const { tenant } = await params
    let site: Site
    try {
      site = await requireSite(tenant, request.headers)
    } catch (error) {
      if (!(error instanceof TenantNotFound)) throw error
      return new Response('Not found', { status: 404 })
    }
    return answer(site, request)
  }

/** Whether a site is a preview, at a domain that goes away: see `isPreviewHost`. */
export const isPreview = (site: Site): boolean => isPreviewHost(new URL(site.origin).hostname)

/**
 * The passkey relying party for a site: its own domain, unless one tenant's
 * environment says otherwise. A preview goes by its own alone, not being on
 * any the environment names.
 */
export const passkeysFor = (site: Site): { rpId: string; origins: string[] } => {
  const { passkeys } = getConfig()
  const hostname = new URL(site.origin).hostname
  return site.single && !isPreview(site)
    ? { rpId: passkeys.rpId ?? hostname, origins: [site.origin, ...passkeys.origins] }
    : { rpId: hostname, origins: [site.origin] }
}

/** What sends a site's email: the service that delivers for all of them, where there is one, or this one itself. And whether it goes to the mock mailbox instead. */
export const emailFor = (site: Site): { through?: string; from: string; mock: boolean } => {
  const { email } = getConfig()
  const hostname = new URL(site.origin).hostname
  const through = email.forceMock ? undefined : deliveryUrl(site)
  return {
    ...(through ? { through } : {}),
    // Somebody reads what comes back to it, so it is no address that says not to answer.
    from: email.from ?? `${site.name} <account@${email.resendDomain ?? hostname}>`,
    // Never on a public host unless asked for: anyone could read the
    // sign-in links in the mailbox.
    mock: !through && !email.smtpUrl && !email.resendApiKey && (isLocalHost(hostname) || email.forceMock),
  }
}
