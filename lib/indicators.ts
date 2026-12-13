import { createIndicators } from '@fairgarden/indicators'
import { GENDERS } from './gender.ts'
import { DEFAULT_LANGUAGE, LANGUAGE_TAGS, LANGUAGES, type LanguageTag } from './languages.ts'

/** The language the browser asks for first, of those there are besides English. */
const accepted = Object.fromEntries(
  LANGUAGES.flatMap(({ locale, accepts }) => (accepts ? [[locale, accepts]] : []))
) as Record<Exclude<LanguageTag, 'en'>, string>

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
 * The language someone chose and their gender are cookies too, kept for the
 * whole site, so every app on it or on a subdomain of it can go by them: see
 * `lib/server/remember.ts`. Neither is prerendered beyond the language: a
 * page in a gendered form, or for a browser in another language, renders on
 * its first request and is kept from then on.
 *
 * Also imported by `next.config.ts` and `proxy.ts`, so keep this free of
 * anything that only runs in a request.
 */
export const indicators = createIndicators({
  tenant: true,
  locales: LANGUAGE_TAGS,
  defaultLocale: DEFAULT_LANGUAGE,
  // Whatever page someone arrives at, they read it in the language they chose.
  followLocaleCookie: true,
  cookieDomain: 'site',
  prefs: {
    gender: { values: GENDERS, prerender: false },
    theme: { values: ['light', 'dark'] },
  },
  flags: {
    // Which language to offer first, to someone who has not chosen one.
    lang: { header: 'accept-language', values: accepted, prerender: false },
  },
  // The OIDC endpoints are served at the site's root, outside the locale tree:
  // `/oidc/...` after the tenant, which next.config.ts sends on to the
  // provider in pages/api/[tenant]/oidc. So are the account signing in as a
  // service does, in `/auth/`, whose redirect URI must not change with the
  // language, and the logo, in `/brand/`, which is the same in every one.
  exclude: ['oidc', 'auth', 'brand'],
})
