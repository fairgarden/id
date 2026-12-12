import { createHash, randomBytes, timingSafeEqual } from 'node:crypto'
import Provider, { type ClientMetadata, type Configuration, type KoaContextWithOIDC } from 'oidc-provider'
import { resourcePath } from '@fairgarden/id/lib/api/group'
import { ACCOUNT_PAGES, pageUrl } from '@fairgarden/id/lib/pages'
import { accountClaims, findAccount } from './accounts.ts'
import { adapterFor, findGrantId } from './adapter.ts'
import { fetchDelegatedClaims } from './claims.ts'
import { clientNameIn, servicesFor } from './clients.ts'
import { ACCOUNT_CLIENT_ID, type Service } from './config.ts'
import { db } from './db.ts'
import { loadKeys, type KeySet } from './keys.ts'
import { chosenLocale, forgetGender, localePath } from './remember.ts'
import { claimsByScope } from './scopes.ts'
import type { Site } from './site.ts'

/**
 * The OpenID Providers: one per issuer, so one per tenant — and a second for
 * a tenant reached through a preview, whose issuer has the preview's domain.
 * Each keeps its tenant's sessions, grants and tokens through adapters of its
 * own, signs with its tenant's keys and knows its tenant's services alone.
 *
 * Built on first use from the tenant's keys and services, and rebuilt when
 * either changes: they are checked at most once a minute, so a rotation or a
 * newly enrolled service reaches every running instance without a redeploy.
 */

const REFRESH_MS = 60_000
/** Providers kept at once; the least recently used goes first. */
const KEEP = 200

interface State {
  provider: Provider
  keys: KeySet
  services: Service[]
  version: string
  checkedAt: number
}

// Module scope rather than global: a reload in development should rebuild
// them with the new code.
const states = new Map<string, State>()
const pending = new Map<string, Promise<State>>()

/** What a provider is built from besides its keys: its services, and what the site is called in each language. */
const versionOf = (site: Site, services: Service[]): string =>
  createHash('sha256').update(JSON.stringify([site.names, services])).digest('base64url')

const current = async (site: Site): Promise<State> => {
  // Never shared between tenants, whatever their issuers; and the site's
  // name is in what the provider says, so it is part of the key too.
  const key = `${site.tenant}\n${site.issuer}\n${site.name}`
  const known = states.get(key)
  if (known && Date.now() - known.checkedAt < REFRESH_MS) {
    // Most recently used last.
    states.delete(key)
    states.set(key, known)
    return known
  }
  let loading = pending.get(key)
  if (!loading) {
    loading = (async () => {
      try {
        const database = await db()
        const keys = await loadKeys(database, site)
        const services = await servicesFor(site, database)
        const version = `${keys.version}/${versionOf(site, services)}`
        const state: State =
          known && known.version === version
            ? { ...known, checkedAt: Date.now() }
            : { provider: build(site, keys, services), keys, services, version, checkedAt: Date.now() }
        states.delete(key)
        states.set(key, state)
        while (states.size > KEEP) states.delete(states.keys().next().value!)
        return state
      } finally {
        pending.delete(key)
      }
    })()
    pending.set(key, loading)
  }
  return loading
}

/** The provider for a site, with the services it knows and the keys it signs with. */
export const siteProvider = async (site: Site): Promise<{ provider: Provider; services: Service[] }> => {
  const { provider, services } = await current(site)
  return { provider, services }
}

export const getProvider = async (site: Site): Promise<Provider> => (await current(site)).provider

/** The key the site's tokens are signed with right now. */
export const currentSigningKey = async (site: Site) => (await current(site)).keys.jwks.keys[0]

const serviceClient = (service: Service): ClientMetadata => ({
  client_id: service.id,
  client_name: service.name,
  ...(service.url ? { client_uri: service.url } : {}),
  ...(service.secret
    ? { client_secret: service.secret, token_endpoint_auth_method: 'client_secret_basic' }
    : service.secretHashes.length > 0
      ? // Only a digest is kept, which `acceptPreviousSecrets` compares; this
        // stands in for the secret oidc-provider wants, and matches nothing.
        { client_secret: randomBytes(32).toString('base64url'), token_endpoint_auth_method: 'client_secret_basic' }
      : { token_endpoint_auth_method: 'none' }),
  redirect_uris: service.redirectUris,
  post_logout_redirect_uris: service.postLogoutRedirectUris,
  grant_types: ['authorization_code', 'refresh_token'],
  response_types: ['code'],
  ...service.metadata,
})

/**
 * The account page signs in through the same flow as any service, asking for
 * no token at all (`response_type=none`): the session is what it wants.
 */
const accountClient = (site: Site): ClientMetadata => ({
  client_id: ACCOUNT_CLIENT_ID,
  client_name: site.name,
  token_endpoint_auth_method: 'none',
  redirect_uris: ACCOUNT_PAGES.map((page) => pageUrl(site.issuer, page)),
  post_logout_redirect_uris: [pageUrl(site.issuer, '/')],
  grant_types: [],
  response_types: ['none'],
})

/** What the service someone is leaving is called, in the language chosen. */
const leaving = (ctx: KoaContextWithOIDC, site: Site, services: Service[]): string | undefined => {
  const { client } = ctx.oidc
  return client && clientNameIn({ site, services, locale: chosenLocale(ctx.get('cookie')) }, client.clientId)
}

/** Pages rendered by the app rather than by oidc-provider, so they share its design, in the language chosen. */
const page = (ctx: KoaContextWithOIDC, site: Site, path: string, params: Record<string, string | undefined>) => {
  const locale = chosenLocale(ctx.get('cookie'))
  const search = new URLSearchParams(
    Object.entries(params).filter((entry): entry is [string, string] => Boolean(entry[1]))
  )
  return `${site.basePath}${localePath(locale, path)}${search.size ? `?${search}` : ''}`
}

const build = (site: Site, keys: KeySet, services: Service[]): Provider => {
  const claims = claimsByScope(services)
  const { tenant } = site

  const configuration: Configuration = {
    adapter: adapterFor(tenant),
    clients: [...services.map(serviceClient), accountClient(site)],
    jwks: keys.jwks as Configuration['jwks'],
    cookies: {
      names: { session: 'fg_id_session', interaction: 'fg_id_interaction', resume: 'fg_id_resume' },
      keys: keys.cookieKeys,
      // Under this site's path alone: on a preview, every tenant shares one
      // origin, and each has its own session.
      long: { httpOnly: true, sameSite: 'lax', path: site.basePath || '/' },
      short: { httpOnly: true, sameSite: 'lax' },
    },
    claims,
    scopes: ['openid', 'offline_access', ...Object.keys(claims)],
    // Put granted claims in the ID token as well as at userinfo; most
    // clients read them from the ID token.
    conformIdTokenClaims: false,
    responseTypes: ['code', 'none'],
    pkce: { required: () => true },
    features: {
      devInteractions: { enabled: false },
      introspection: { enabled: true },
      revocation: { enabled: true },
      rpInitiatedLogout: {
        enabled: true,
        async logoutSource(ctx, _form) {
          ctx.redirect(
            page(ctx, site, '/sign-out', {
              xsrf: ctx.oidc.session?.state?.secret as string | undefined,
              client: leaving(ctx, site, services),
            })
          )
        },
        async postLogoutSuccessSource(ctx) {
          ctx.redirect(page(ctx, site, '/signed-out', { client: leaving(ctx, site, services) }))
        },
      },
    },
    interactions: {
      // The interaction's resource in the REST API, so its cookie — scoped to
      // this path — reaches every request made for it. Opened in a browser, it
      // redirects to the page.
      url: (_ctx, interaction) => resourcePath(site.basePath, `interactions/${interaction.uid}`),
    },
    async renderError(ctx, out) {
      ctx.redirect(page(ctx, site, '/error', { error: out.error, description: out.error_description }))
    },
    async findAccount(ctx: KoaContextWithOIDC, sub: string) {
      const account = await findAccount(await db(), tenant, sub)
      if (!account) return undefined
      return {
        accountId: account.id,
        async claims(_use, scope) {
          const client = ctx.oidc.client
          const { claims: delegated } = client
            ? await fetchDelegatedClaims({
                site,
                services,
                subject: account.id,
                client: { id: client.clientId, name: client.clientName ?? client.clientId },
                scopes: new Set(scope.split(' ')),
                purpose: 'Release',
                signingJwk: keys.jwks.keys[0],
              })
            : { claims: {} }
          // Ours last, so a service can never overwrite them.
          return { ...delegated, ...accountClaims(account) }
        },
      }
    },
    async loadExistingGrant(ctx) {
      const { client, session, result } = ctx.oidc
      const grantId =
        result?.consent?.grantId ||
        session!.grantIdFor(client!.clientId) ||
        (await findGrantId(tenant, session!.accountId!, client!.clientId))
      if (grantId) {
        const grant = await ctx.oidc.provider.Grant.find(grantId)
        if (grant) return grant
      }
      // Signing in to the account page shares nothing, so it asks nothing.
      if (client!.clientId === ACCOUNT_CLIENT_ID) {
        const grant = new ctx.oidc.provider.Grant({
          clientId: client!.clientId,
          accountId: session!.accountId,
        })
        grant.addOIDCScope('openid')
        await grant.save()
        return grant
      }
      return undefined
    },
    ttl: {
      AccessToken: 60 * 60,
      AuthorizationCode: 60,
      IdToken: 60 * 60,
      Interaction: 60 * 60,
      RefreshToken: 14 * 24 * 60 * 60,
      Session: 14 * 24 * 60 * 60,
      Grant: 365 * 24 * 60 * 60,
    },
  }

  const provider = new Provider(site.issuer, configuration)
  // Behind Vercel, a load balancer or a monolith's rewrites, the protocol and
  // host come from X-Forwarded-*.
  provider.proxy = true
  acceptPreviousSecrets(provider, services)
  provider.on('end_session.success', (ctx) => {
    // Told of both answers to "Sign out?"; staying signed in changes nothing.
    if (ctx.oidc.params?.logout) ctx.append('Set-Cookie', forgetGender(site))
  })
  provider.on('server_error', (_ctx, error) => console.error(`[id] oidc-provider error (${tenant})`, error))
  return provider
}

const digest = (value: string) => createHash('sha256').update(value).digest()

/**
 * Let each service still sign in with the secrets rotated out of it — and a
 * service enrolled in the database with any of its secrets, of which only
 * digests are kept.
 *
 * oidc-provider knows one secret per client. Rotating it without anyone
 * failing mid-sign-in means accepting the one before too, until the next
 * rotation drops it: the service switches to the new one whenever it
 * redeploys, before or after this does. Compared as digests, so neither the
 * length nor the content shows in the time it takes.
 */
export const acceptPreviousSecrets = (provider: Provider, services: Service[]): void => {
  const accepted = new Map(
    services.map((service) => [
      service.id,
      [
        ...service.previousSecrets.map(digest),
        ...service.secretHashes.map((hash) => Buffer.from(hash, 'base64url')),
      ],
    ])
  )
  const { prototype } = provider.Client
  const compare = prototype.compareClientSecret
  prototype.compareClientSecret = async function (this: InstanceType<Provider['Client']>, actual: string) {
    if (await compare.call(this, actual)) return true
    const given = digest(actual)
    return (accepted.get(this.clientId) ?? []).some(
      (secret) => secret.length === given.length && timingSafeEqual(secret, given)
    )
  }
}
