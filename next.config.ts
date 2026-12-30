import type { NextConfig } from 'next'
import { withMonolithicPortability } from '@fairgarden/monolith'
import { TENANT_MARKERS } from '@fairgarden/indicators'
import { withFairGardenIndicators } from '@fairgarden/indicators/withFairGardenIndicators'
import { withLocalization } from '@fairgarden/localization/next'
// With the extension: a monolith loads this file with Node itself, which
// resolves a relative import only when it has one.
import { indicators } from './lib/indicators.ts'
import { ACCOUNT_PAGES } from './lib/pages.ts'

/**
 * The tenant segment as the indicators rewrites leave it, marked: `host~acme.org`
 * on a tenant's own domain or a deployment for one, `path~acme.org` on a
 * preview. Written out: a rewrite's source is a pattern, not code.
 */
const tenant = `:tenant((?:${Object.values(TENANT_MARKERS).join('|')})[^/]+)`

/**
 * What may be framed: the OIDC endpoints, which a service's page can frame to
 * renew a sign-in, and files. On a preview the tenant comes before them.
 */
const UNGUARDED = '(?:[^/]+/)?(?:oidc|brand|_next|\\.well-known)(?:/|$)'

/**
 * Whoever opens a page of somebody's account with no session goes to sign in
 * for it at once: before the page, which is the same for everybody and made
 * ahead, is anything to look at. A session that is over still has its cookie,
 * and the page finds that out itself: see `lib/ui/SignedIn.tsx`. Those for who
 * holds which position are made for whoever asks, and send them themselves.
 */
const signInFirst = () => {
  const locale = `/:locale(${indicators.config.locales.filter((one) => one !== indicators.config.defaultLocale).join('|')})`
  // On a preview the tenant comes first: a hostname, as nothing else there has a dot.
  const tenant = '/:tenant([^/]+\\.[^/]+|localhost)'
  const pages = [
    ...ACCOUNT_PAGES.map((page) => ({ path: page === '/' ? '' : page, page })),
    // Each request to check a detail, which signing in does not come back to, and the pages of name tags, which it does. Where one
    // of those sends a form is no page: that answers for itself, and a form is never sent on.
    { path: '/checks/:name([0-9a-f]{8}-[0-9a-f-]{27})', page: '/checks' },
    { path: '/tags/:which((?!.*/count$).+)', page: '/tags/:which' },
  ]
  return pages.flatMap(({ path, page }) =>
    ['', locale, tenant, `${tenant}${locale}`].map((before) => ({
      source: `${before}${path}` || '/',
      missing: [{ type: 'cookie' as const, key: 'fg_id_session' }],
      destination: `${before.startsWith(tenant) ? '/:tenant' : ''}/auth/signin?page=${page}`,
      permanent: false,
    }))
  )
}

const nextConfig: NextConfig = {
  // oidc-provider names its models by their class names, which a production
  // bundle minifies; loaded by Node instead, every route shares one copy and
  // the names survive. A monolith has to carry the same entry.
  serverExternalPackages: ['oidc-provider'],
  redirects: async () => {
    return [
      {
        source: '/api/oidc',
        destination: '/oidc',
        permanent: true,
      },
      {
        source: '/api/oidc/:path*',
        destination: '/oidc/:path*',
        permanent: true,
      },
      {
        source: '/api/oidc/\\.well-known/openid-configuration',
        destination: '/.well-known/openid-configuration',
        permanent: true,
      },
      {
        source: '/oidc/\\.well-known/openid-configuration',
        destination: '/.well-known/openid-configuration',
        permanent: true,
      },
      ...signInFirst(),
    ]
  },
  headers: async () => {
    // Everything here is about someone's account, or signs them in to it: never
    // framed, and never telling another site where they came from, since a
    // sign-in link carries its token in the URL. Every page, so that a new one
    // is too, and the API.
    const guarded = ['/', `/:path((?!${UNGUARDED}).*)`].map((source) => ({
      source,
      headers: [
        { key: 'Content-Security-Policy', value: "frame-ancestors 'none'" },
        { key: 'X-Frame-Options', value: 'DENY' },
        { key: 'Referrer-Policy', value: 'no-referrer' },
      ],
    }))
    // Nothing is taken for a kind of file it does not say it is, whether it may
    // be framed or not.
    return [...guarded, { source: '/:path*', headers: [{ key: 'X-Content-Type-Options', value: 'nosniff' }] }]
  },
  rewrites: async () => {
    return {
      beforeFiles: [],
      // Once the tenant is in front of the path, as the indicators rewrites
      // put it — these come after them — the OIDC endpoints go to the
      // provider, which a Pages Router API route serves, under the tenant
      // like every API: `/oidc/auth` on acme.org is `/api/host~acme.org/oidc/auth`.
      // Here rather than in `beforeFiles`, which runs before the tenant is
      // known; nothing static matches these paths first.
      afterFiles: [
        {
          source: `/${tenant}/oidc/:path+`,
          destination: '/api/:tenant/oidc/:path+',
        },
        {
          source: `/${tenant}/\\.well-known/openid-configuration`,
          destination: '/api/:tenant/oidc/.well-known/openid-configuration',
        },
        // Each sign-in has an address of its own and they are all one page,
        // which only the browser needs to tell apart. With the name of one in
        // the route it would be made again for each.
        {
          source: `/${tenant}/:locale/:prefs/:flags/interaction/:uid`,
          destination: '/:tenant/:locale/:prefs/:flags/interaction',
        },
        // So has each request to check a detail: by its name, which nothing else there is called.
        {
          source: `/${tenant}/:locale/:prefs/:flags/checks/:name([0-9a-f]{8}-[0-9a-f-]{27})`,
          destination: '/:tenant/:locale/:prefs/:flags/checks/request',
        },
      ],
      fallback: [],
    }
  },
}

// The tenant, locale and theme go into the path — see lib/indicators.ts —
// around the OIDC rewrites above, and the portability check reports anything
// a monolith could not mount. The `.ftl` files are the app's messages, in each
// `_locales/` folder. Their plugin goes last: it returns a function of the
// phase, which the check could not read.
export default withLocalization(
  withMonolithicPortability(withFairGardenIndicators(nextConfig, indicators)),
  { source: 'en' }
)
