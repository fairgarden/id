import { decodeTenant } from '@fairgarden/indicators'
import { and, eq, isNull } from 'drizzle-orm'
import type { FilesError } from 'files-sdk'
// Relative, as the CLI loads this with Node, which resolves no alias.
/* eslint-disable no-relative-import-paths/no-relative-import-paths */
import type { Brand, Logo } from '../brand.ts'
import { indicators } from '../indicators.ts'
import { nameIn } from '../names.ts'
/* eslint-enable no-relative-import-paths/no-relative-import-paths */
import { getConfig } from './config.ts'
import type { Executor } from './db.ts'
import { deploymentBrand, LogoError, readLogo, TYPES, type Extension, type LogoFile } from './deployment-brand.ts'
import { logos, tenants } from './schema.ts'
import { findTenant, forgetTenants, type Tenant } from './site.ts'
import { storage } from './storage.ts'

/**
 * Each site's name and logo, and the logo of each service on it.
 *
 * A deployment's own are in the repository that deploys it, in `brand/` at
 * its root: a distribution's, whether this app is built on its own or in a
 * monolith, or this one's where it is deployed from its own repository:
 *
 *     brand/brand.json          the site's name: `{ "name": "Acme" }`
 *     brand/logo.svg            its logo
 *     brand/logo-dark.svg       for dark pages, if it needs another there
 *     brand/members/logo.svg    a service's, by its client ID; `id` for this one
 *
 * (Or `.png`.) A name can be another in other languages: see `lib/names.ts`.
 * They ship with the build, so showing one asks neither a
 * database nor a store, and a deployment for one tenant needs nothing else.
 *
 * Serving many, a tenant has its own, uploaded with `pnpm tenants logo` and
 * kept in `storage.ts`; one without shows the deployment's.
 *
 * Either is served by this service at `/brand/<digest>.svg`, to keep for
 * good, since another logo is another URL. The other apps on a site ask for
 * theirs at `brands/<client ID>` in the API.
 *
 * Loaded natively by the CLI as well, so it keeps to syntax Node can strip.
 */

/** This service's name among the services with a logo, which signs in to nothing and so has no client ID. */
export const OWN_SERVICE = 'id'

/** A tenant's own name and logos, for a deployment serving many. */
const tenantOwn = async (tenant: string): Promise<Tenant | undefined> => {
  // Pages for one tenant are made while building, before there is a database to ask.
  if (indicators.config.tenant?.single !== undefined) return undefined
  // With the deployment's own when the database cannot say: what is asked of it next says why.
  return findTenant(tenant).catch(() => undefined)
}

/** What a service on a site goes by in a language: the site's name, and the service's logo or else the site's. With no service, the site itself. */
export const brandOf = async (tenant: string, service: string | undefined, locale?: string): Promise<Brand> => {
  const row = await tenantOwn(tenant)
  const logo = [row?.logos, deploymentBrand().logos]
    .map((logos) => (service === undefined ? undefined : logos?.services?.[service]) ?? logos?.site)
    .find((found) => found !== undefined)
  const { brand } = getConfig()
  return { name: nameIn(row?.name ? { name: row.name, names: row.names } : brand, locale), logo: logo ?? null }
}

/** The brand of the page being made, by its route's tenant segment, in its language. */
export const pageBrand = async (segment: unknown, locale: string | undefined): Promise<Brand> =>
  brandOf(decodeTenant(segment)?.host ?? '', OWN_SERVICE, locale)

/** The same for what is the site's and not this service's: its name tags, say. */
export const pageSite = async (segment: unknown, locale: string | undefined): Promise<Brand> => brandOf(decodeTenant(segment)?.host ?? '', undefined, locale)

/**
 * The logo that is a service's alone, to tell it from the others. The
 * deployment's are not a tenant's that has a logo for its site.
 */
export const serviceLogos = async (tenant: string): Promise<(service: string) => Logo | null> => {
  const row = await tenantOwn(tenant)
  return (service) =>
    row?.logos.services?.[service] ?? (row?.logos.site ? null : (deploymentBrand().logos.services?.[service] ?? null))
}

/** A logo's name, below `/brand/`: its digest. */
const LOGO_FILE = /^[0-9a-f]{32}\.(svg|png)$/

const keyOf = (tenant: string, file: string) => `id/${tenant}/brand/${file}`

/**
 * A logo's file, by the name it is served under, for one tenant: its own, or
 * the deployment's. Undefined for one there is none by.
 */
export const logoFile = async (tenant: string, file: string): Promise<LogoFile | undefined> => {
  const extension = LOGO_FILE.exec(file)?.[1] as Extension | undefined
  if (!extension) return undefined
  const own = deploymentBrand().files.get(file)
  if (own) return own
  // A deployment for one tenant has no other, so it needs no store to say so.
  if (indicators.config.tenant?.single !== undefined || !(await findTenant(tenant))) return undefined
  const store = await storage()
  try {
    const found = await store.download(keyOf(tenant, file))
    return { bytes: new Uint8Array(await found.arrayBuffer()), type: TYPES[extension] }
  } catch (error) {
    if ((error as Partial<FilesError>).code === 'NotFound') return undefined
    throw error
  }
}

/**
 * What to answer a logo's URL with, by a route's tenant segment. One that is
 * no more — another app remembers it for minutes after this one is deployed
 * with a new logo — is answered with the site's logo as it is now, which is
 * not to be kept under that name.
 */
export const answerLogo = async (
  segment: unknown,
  file: string
): Promise<{ file: LogoFile; current: boolean } | undefined> => {
  const tenant = decodeTenant(segment)?.host ?? ''
  const found = await logoFile(tenant, file)
  if (found) return { file: found, current: true }
  if (!LOGO_FILE.test(file)) return undefined
  const { logo } = await brandOf(tenant, OWN_SERVICE)
  const now = logo && (await logoFile(tenant, logo.light.file))
  return now ? { file: now, current: false } : undefined
}

/**
 * Give a tenant a logo of its own, or one of its services; without `given`,
 * go back to the deployment's. The files before it stay stored, for the pages
 * that still name them.
 */
export const saveLogo = async (
  database: Executor,
  tenant: string,
  service: string | undefined,
  given: { light: Buffer; dark?: Buffer } | undefined
): Promise<Logo | undefined> => {
  const light = given && readLogo(given.light)
  const dark = given?.dark && readLogo(given.dark)
  const [row] = await database.select({ tenant: tenants.tenant }).from(tenants).where(eq(tenants.tenant, tenant))
  if (!row) throw new LogoError(`${tenant} is not served here. Add it first: pnpm tenants add ${tenant}`)
  if (light) {
    const store = await storage()
    for (const { image, bytes, type } of dark ? [light, dark] : [light]) {
      await store.upload(keyOf(tenant, image.file), bytes, { contentType: type })
    }
  }
  const logo = light && { light: light.image, ...(dark ? { dark: dark.image } : {}) }
  if (logo) {
    const files = {
      lightFile: logo.light.file,
      lightWidth: logo.light.width,
      lightHeight: logo.light.height,
      darkFile: logo.dark?.file ?? null,
      darkWidth: logo.dark?.width ?? null,
      darkHeight: logo.dark?.height ?? null,
    }
    await database
      .insert(logos)
      .values({ tenant, service: service ?? null, ...files })
      .onConflictDoUpdate({ target: [logos.tenant, logos.service], set: files })
  } else {
    const whose = service === undefined ? isNull(logos.service) : eq(logos.service, service)
    await database.delete(logos).where(and(eq(logos.tenant, tenant), whose))
  }
  forgetTenants()
  return logo
}
