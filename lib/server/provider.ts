import { createHash } from 'node:crypto'
import type { JSONWebKeySet, JWK } from 'jose'
import Provider, { errors, interactionPolicy, type ClientMetadata, type Configuration, type KoaContextWithOIDC } from 'oidc-provider'
import { resourcePath } from '@fairgarden/id/lib/api/group'
import { accountCallbackUrl, pageUrl } from '@fairgarden/id/lib/pages'
import { accountClaims, findAccount, withUsername } from './accounts.ts'
import { adapterFor, endSession, findGrantId } from './adapter.ts'
import { fetchDelegatedClaims } from './claims.ts'
import { servicesFor } from './clients.ts'
import { ACCOUNT_CLIENT_ID, algorithmOf, SIGNING_ALGORITHMS, type JsonWebKeyWithKid, type Service } from './config.ts'
import { db } from './db.ts'
import { loadKeys, type KeySet } from './keys.ts'
import { LIFETIME_DAYS, seconds } from './lifetimes.ts'
import { logError } from './log.ts'
import { organizerClaim } from './organization.ts'
import { isStillTheirs, sourceRead } from './passing.ts'
import { chosenLocale, cookieIn, forgetGender, localePath } from './remember.ts'
import { retentionLast, stillReleased } from './policy.ts'
import { askedIn, claimsByScope, isOursById, requiredBy } from './scopes.ts'
import type { Site } from './site.ts'
import { resealUsernameKeys } from './username-digests.ts'
import { resealVerifications } from './verifications.ts'

/**
 * The OpenID Providers: one per issuer, so one per tenant — and a second for
 * a tenant reached through a preview, whose issuer has the preview's domain.
 * Each keeps its tenant's sessions, grants and tokens through adapters of its
 * own, signs with its tenant's keys and knows its tenant's services alone.
 *
 * Each is held to the FAPI 2.0 Security Profile, for every service and for
 * the account's own pages, with no exceptions: a request is sent ahead by the
 * service itself (PAR), which proves who it is with a key only it has
 * (`private_key_jwt`), and a token works only for whoever holds the key it
 * was issued to (DPoP). `features.fapi` turns on the checks that need it; the
 * rest of the profile is `FAPI_CLIENT` and the settings beside it.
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
        // As the keys are, with the secret before this one on its way out.
        await resealVerifications(database).catch((error: unknown) => logError('[id] sealing what was verified again failed', error))
        await resealUsernameKeys(database).catch((error: unknown) => logError('[id] sealing what usernames are kept with again failed', error))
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

/** The key the account's pages sign in to the site with right now. */
export const currentClientKey = async (site: Site) => (await current(site)).keys.clientKeys[0]

/** Every key a token of the site's may have been signed with that is still good, as anybody may have them. */
export const publicSigningKeys = async (site: Site): Promise<JSONWebKeySet> => ({ keys: (await current(site)).keys.jwks.keys.map(publicHalf) as JWK[] })

/** What every client here is, whoever it is: nothing a service says changes it. */
const FAPI_CLIENT = {
  token_endpoint_auth_method: 'private_key_jwt',
  require_pushed_authorization_requests: true,
  dpop_bound_access_tokens: true,
  response_types: ['code'],
} satisfies Partial<ClientMetadata>

const serviceClient = (service: Service): ClientMetadata => ({
  ...FAPI_CLIENT,
  client_id: service.id,
  client_name: service.name,
  ...(service.url ? { client_uri: service.url } : {}),
  jwks_uri: service.jwksUri,
  redirect_uris: service.redirectUris,
  post_logout_redirect_uris: service.postLogoutRedirectUris,
  grant_types: ['authorization_code', 'refresh_token'],
})

/** The half of a key anyone may have. */
const publicHalf = ({ kty, crv, x, y, n, e, kid, alg, use }: JsonWebKeyWithKid) =>
  Object.fromEntries(Object.entries({ kty, crv, x, y, n, e, kid, alg, use }).filter(([, value]) => value !== undefined))

/**
 * The account's pages sign in as any service does: see `account-client.ts`.
 * The one difference is that its keys are here already, so nobody has to
 * fetch them.
 */
const accountClient = (site: Site, keys: KeySet): ClientMetadata => ({
  ...FAPI_CLIENT,
  client_id: ACCOUNT_CLIENT_ID,
  client_name: site.name,
  jwks: { keys: keys.clientKeys.map(publicHalf) } as ClientMetadata['jwks'],
  redirect_uris: [accountCallbackUrl(site.issuer)],
  post_logout_redirect_uris: [pageUrl(site.issuer, '/')],
  grant_types: ['authorization_code'],
})

/** That somebody signed out, and of which service, for the page after that: see `end_session.success`. */
const LEFT_COOKIE = 'fg_id_signed_out'
const leftCookie = (site: Site, clientId: string, seconds: number): string =>
  `${LEFT_COOKIE}=${encodeURIComponent(clientId)}; Path=${site.basePath || '/'}; Max-Age=${seconds}; HttpOnly; SameSite=Lax${site.issuer.startsWith('https:') ? '; Secure' : ''}`

/** Pages rendered by the app rather than by oidc-provider, so they share its design, in the language chosen. */
const page = (ctx: KoaContextWithOIDC, site: Site, path: string, params: Record<string, string | undefined> = {}) => {
  const locale = chosenLocale(ctx.get('cookie'))
  const search = new URLSearchParams(
    Object.entries(params).filter((entry): entry is [string, string] => Boolean(entry[1]))
  )
  return `${`${site.basePath}${localePath(locale, path)}`.replace(/(.)\/$/, '$1')}${search.size ? `?${search}` : ''}`
}

/**
 * How a service's keys are fetched. oidc-provider keeps its requests away from
 * private addresses, so that nobody can register a client to look around a
 * network with. Nobody can register one here: a service is enrolled by
 * whoever runs the deployment, often on the same private network, or on the
 * same machine in development. So the addresses they gave are asked, those
 * and no other, wherever they are, and only there: none may send it on.
 */
const fetchKeysOf = (services: Service[]): Configuration['fetch'] => {
  const enrolled = new Set(services.map(({ jwksUri }) => new URL(jwksUri).href))
  return (url, options) =>
    enrolled.has(String(url))
      ? fetch(url, { method: 'GET', headers: options?.headers, signal: options?.signal, redirect: 'error' })
      : fetch(url, options)
}

/**
 * Have a person asked again for what a service is no use without, where they
 * refused it before the service was enrolled as that. It is as if they had not
 * been asked; what they answer is what is kept.
 */
export const askAgainFor = (grant: Pick<InstanceType<Provider['Grant']>, 'getRejectedOIDCScope' | 'rejectOIDCScope'>, required: string[]): void => {
  const refused = grant.getRejectedOIDCScope().split(' ').filter(Boolean)
  const still = refused.filter((scope) => !required.includes(scope))
  if (still.length === refused.length) return
  ;(grant as { rejected?: unknown }).rejected = undefined
  if (still.length > 0) grant.rejectOIDCScope(still.join(' '))
}

/** When somebody is asked what to share: oidc-provider's own rules, but for what a request does not ask about there and then. See `askedIn`. */
const whenToAsk = () => {
  const policy = interactionPolicy.base()
  const { checks } = policy.get('consent')!
  const unanswered = ({ oidc }: KoaContextWithOIDC): string[] => {
    const answered = oidc.entities.Grant?.getOIDCScopeEncountered().split(' ') ?? []
    return askedIn([...oidc.requestParamOIDCScopes]).filter((scope) => !answered.includes(scope))
  }
  checks.remove('op_scopes_missing')
  checks.add(
    new interactionPolicy.Check(
      'op_scopes_missing',
      'requested scopes not granted',
      (ctx) => unanswered(ctx).length > 0,
      (ctx) => ({ missingOIDCScope: unanswered(ctx) })
    )
  )
  return policy
}

const build = (site: Site, keys: KeySet, services: Service[]): Provider => {
  const claims = claimsByScope(services)
  const { tenant } = site
  const algorithms = [...SIGNING_ALGORITHMS]

  const configuration: Configuration = {
    adapter: adapterFor(tenant),
    clients: [...services.map(serviceClient), accountClient(site, keys)],
    clientDefaults: { id_token_signed_response_alg: algorithmOf(keys.jwks.keys[0]) as 'ES256' },
    clientAuthMethods: ['private_key_jwt'],
    fetch: fetchKeysOf(services),
    enabledJWA: {
      clientAuthSigningAlgValues: algorithms,
      idTokenSigningAlgValues: algorithms,
      requestObjectSigningAlgValues: algorithms,
      userinfoSigningAlgValues: algorithms,
      introspectionSigningAlgValues: algorithms,
      authorizationSigningAlgValues: algorithms,
      dPoPSigningAlgValues: algorithms,
    },
    jwks: keys.jwks as Configuration['jwks'],
    cookies: {
      names: { session: 'fg_id_session', interaction: 'fg_id_interaction', resume: 'fg_id_resume' },
      keys: keys.cookieKeys,
      // Under this site's path alone: on a preview, every tenant shares one
      // origin, and each has its own session.
      long: { httpOnly: true, sameSite: 'lax', path: site.basePath || '/' },
      short: { httpOnly: true, sameSite: 'lax' },
    },
    claims: { ...claims, openid: [...claims.openid, 'iat'] },
    scopes: ['openid', 'offline_access', ...Object.keys(claims)],
    // Put granted claims in the ID token as well as at userinfo; most
    // clients read them from the ID token.
    conformIdTokenClaims: false,
    responseTypes: ['code'],
    pkce: { required: () => true },
    // The profile rules it out: a token nobody else can use need not be
    // replaced, and one lost on the way back signs its service out for good.
    rotateRefreshToken: false,
    // What somebody lets a service have is theirs to take back, on the account page. Signing out does not, nor does a
    // service that lets go of its tokens: those are all there is to end then.
    revokeGrantPolicy: () => false,
    features: {
      fapi: { enabled: true, profile: '2.0' },
      pushedAuthorizationRequests: { enabled: true, requirePushedAuthorizationRequests: true },
      dPoP: { enabled: true },
      devInteractions: { enabled: false },
      introspection: { enabled: true },
      revocation: { enabled: true },
      rpInitiatedLogout: {
        enabled: true,
        async logoutSource(ctx, _form) {
          ctx.redirect(
            page(ctx, site, '/sign-out', {
              xsrf: ctx.oidc.session?.state?.secret as string | undefined,
              client: ctx.oidc.client?.clientId,
            })
          )
        },
        // Both answers to “Sign out?” come here, where no service says where to go on to.
        async postLogoutSuccessSource(ctx) {
          const left = cookieIn(ctx.get('cookie'), LEFT_COOKIE)
          // The service is named only for whoever stayed signed in: back to it, where they are in at once.
          if (ctx.oidc.client || !left) return ctx.redirect(ctx.oidc.client?.clientUri ?? page(ctx, site, '/'))
          ctx.append('Set-Cookie', leftCookie(site, '', 0))
          ctx.redirect(page(ctx, site, '/signed-out', { client: left === ACCOUNT_CLIENT_ID ? undefined : left }))
        },
      },
    },
    interactions: {
      policy: whenToAsk(),
      // The interaction's resource in the REST API, so its cookie — scoped to
      // this path — reaches every request made for it. Opened in a browser, it
      // redirects to the page.
      url: (_ctx, interaction) => resourcePath(site.basePath, `interactions/${interaction.uid}`),
    },
    async renderError(ctx, out, error) {
      // From a tab whose sign-in ran out, or went on in another: nothing went wrong, and the service did nothing.
      if (error instanceof errors.SessionNotFound) {
        // Where everybody gets here, it is the cookie that doesn't come: the reason tells.
        console.warn('[id] a sign-in was over:', out.error_description)
        return ctx.redirect(page(ctx, site, '/sign-in-ended'))
      }
      ctx.redirect(page(ctx, site, '/error', { error: out.error, description: out.error_description }))
    },
    async findAccount(ctx: KoaContextWithOIDC, sub: string, token?: object) {
      const database = await db()
      const found = await findAccount(database, tenant, sub)
      const account = found && (await withUsername(database, found))
      if (!account) {
        // Whoever is signed in is in it no more. Given a token, oidc-provider
        // says so itself; given a session, it would go on with nobody.
        if (!token) throw new errors.LoginRequired('signed out while signing in')
        return undefined
      }
      return {
        accountId: account.id,
        async claims(use, scope) {
          const client = ctx.oidc.client
          const agreed = scope.split(' ').filter(Boolean)
          // What the documents let this service have now, whatever they did when it was agreed to.
          const given = client
            ? await stillReleased(site, {
                user: { name: account.id },
                client: { id: client.clientId, name: client.clientName ?? client.clientId, ours: isOursById(site, services, client.clientId) },
                scopes: agreed,
              })
            : agreed
          const kept = agreed.filter((one) => !given.includes(one)).flatMap((one) => claims[one] ?? [])
          const { claims: delegated } = client
            ? await fetchDelegatedClaims({
                site,
                services,
                subject: account.id,
                client: { id: client.clientId, name: client.clientName ?? client.clientId },
                scopes: new Set(given),
                purpose: 'Release',
                signingJwk: keys.jwks.keys[0],
              })
            : { claims: {} }
          // Another service may have taken its time, and nothing takes this back once it is told.
          if (!(await isStillTheirs(await db(), tenant, account.id))) {
            throw use === 'userinfo' ? new errors.InvalidToken('signed out') : new errors.InvalidGrant('signed out')
          }
          const since = sourceRead()?.readAt
          // Ours last, so a service can never overwrite them.
          const all = {
            ...delegated,
            ...accountClaims(account),
            ...(await organizerClaim(database, tenant, services, { client: client?.clientId, sub: account.id })),
            // From when it is true, by the clock that events are dated by, and not from when it is signed: what changed since is told in one.
            ...(use === 'id_token' && since ? { iat: Math.floor(since.getTime() / 1000) } : {}),
          }
          return Object.fromEntries(Object.entries(all).filter(([claim]) => !kept.includes(claim))) as typeof all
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
        // Not of somebody who has just answered: what policy keeps from the service is refused whatever they say.
        if (grant && !result?.consent) askAgainFor(grant, requiredBy(services, client!.clientId))
        if (grant) return grant
      }
      // The account's pages are told nothing they do not show from here, so they ask nothing.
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
      // All there is for a service: it is not replaced as it nears its end.
      RefreshToken: 90 * 24 * 60 * 60,
      Session: seconds(LIFETIME_DAYS.session),
      // As long as the organization's documents say, where they do: worked out just before each is saved.
      Grant: () => seconds(retentionLast(tenant).sharedDays),
    },
  }

  const provider = new Provider(site.issuer, configuration)
  // Which sign-in it is, in every ID token, so that a service can be told that it is over. Each has a name of its own
  // for one, so no two can tell by it that somebody is the same. oidc-provider has it only for back-channel logout.
  provider.Client.prototype.includeSid = () => true
  // Over for good. What only goes on under another ID is not ended by this: see `Sessions` in adapter.ts.
  provider.Session.prototype.destroy = async function (this: InstanceType<Provider['Session']>) {
    await endSession(tenant, this.uid)
    Object.assign(this, { destroyed: true })
  }
  // Behind Vercel, a load balancer or a monolith's rewrites, the protocol and
  // host come from X-Forwarded-*.
  provider.proxy = true
  provider.on('end_session.success', (ctx) => {
    // Told of both answers to "Sign out?"; staying signed in changes nothing.
    if (!ctx.oidc.params?.logout) return
    ctx.append('Set-Cookie', [...forgetGender(site), leftCookie(site, ctx.oidc.client?.clientId ?? ACCOUNT_CLIENT_ID, 60)])
  })
  provider.on('server_error', (_ctx, error) => logError(`[id] oidc-provider error (${tenant})`, error))
  return provider
}
