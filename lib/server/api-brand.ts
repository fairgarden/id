import { GROUP_VERSION } from '@fairgarden/id/lib/api/group'
import * as api from '@fairgarden/id/lib/api/schemas'
import { logoPath, type Logo, type LogoImage } from '@fairgarden/id/lib/brand'
import { nameIn } from '@fairgarden/id/lib/names'
import { defineRoute, type Route } from './api-route.ts'
import { brandOf, OWN_SERVICE } from './brand.ts'
import { ApiError } from './errors.ts'
import type { Site } from './site.ts'

/** A logo, with where each picture of it is on this site. */
export const toApiLogo = (site: Site, logo: Logo): api.BrandLogo => {
  const image = (given: LogoImage): api.BrandImage => ({
    url: `${site.issuer}${logoPath(given)}`,
    width: given.width,
    height: given.height,
  })
  return { light: image(logo.light), dark: logo.dark ? image(logo.dark) : null }
}

/**
 * The name and logo for every app on a site: one that signs in with this
 * service shows what it is given here, without being told either.
 */
export const readBrand = defineRoute({
  method: 'GET',
  path: 'brands/{name}',
  verb: 'get',
  operationId: 'readBrand',
  summary: 'Read how this site, or a service on it, presents itself',
  description:
    'A service’s client ID, for the logo it shows: its own, or else the site’s. `current` is the site itself. ' +
    'The name is in the language `Accept-Language` asks for, where the site has one in it. ' +
    'Anyone may read either. A logo’s URL names what is in it, so it can be kept for good.',
  security: 'none',
  responses: { 200: { description: 'The brand', schema: api.Brand } },
  async handle({ params: { name }, site, services, locale }) {
    if (name !== 'current' && name !== OWN_SERVICE && !services.some(({ id }) => id === name)) {
      throw new ApiError(404, 'NotFound', `No service here goes by ${name}. The site itself is \`current\`.`)
    }
    const { logo } = await brandOf(site.tenant, name)
    const body: api.Brand = {
      apiVersion: GROUP_VERSION,
      kind: 'Brand',
      metadata: { name },
      spec: { displayName: nameIn(site, locale), logo: logo && toApiLogo(site, logo) },
    }
    return { status: 200, body }
  },
})

export const brandRoutes: Route[] = [readBrand]
