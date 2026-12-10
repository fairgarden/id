import { createIndicators } from '@fairgarden/indicators'

/**
 * What goes into the path for every page of this app.
 *
 * First the tenant: one deployment serves many sites, each on a domain of its
 * own, and every page and API route is under `app/[tenant]/` or
 * `app/api/[tenant]/` (`pages/api/[tenant]/` for OIDC). On a preview the
 * tenant is the first segment of the path instead: `/acme.org/login`. A
 * deployment for one site sets `FG_TENANT` when it builds, and then has no
 * tenant in any path. See `lib/server/site.ts` for what the tenant decides.
 *
 * `/login` is the English login page. A `theme` cookie of `light` or `dark`
 * selects a variant rendered with that theme on `<html>`, and each variant
 * is prerendered — see `generateStaticParams` in the root layout. Without
 * the cookie the page follows the OS through `prefers-color-scheme`.
 *
 * Also imported by `next.config.ts` and `proxy.ts`, so keep this free of
 * anything that only runs in a request.
 */
export const indicators = createIndicators({
  tenant: true,
  locales: ['en'],
  defaultLocale: 'en',
  prefs: {
    theme: { values: ['light', 'dark'] },
  },
  flags: {},
  // The OIDC endpoints are served at the site's root, outside the locale tree:
  // `/oidc/...` after the tenant, which next.config.ts sends on to the
  // provider in pages/api/[tenant]/oidc.
  exclude: ['oidc'],
})
