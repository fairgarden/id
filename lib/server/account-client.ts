import { importJWK } from 'jose'
import * as client from 'openid-client'
import { ACCOUNT_PAGES, accountCallbackUrl, type AccountPage } from '@fairgarden/id/lib/pages'
import { ACCOUNT_CLIENT_ID } from './config.ts'
import { sealingSecrets } from './keys.ts'
import { fetchFromProvider } from './oidc.ts'
import { currentClientKey } from './provider.ts'
import { chosenLocale, localePath } from './remember.ts'
import { seal, unseal } from './sealing.ts'
import { logError } from './log.ts'
import type { Site } from './site.ts'

/**
 * Signing in to someone's account here, as any service signs them in: the
 * request sent ahead, a key of its own to prove who sends it, a code
 * exchanged with a proof of holding another. This service is its own
 * provider, so what it sends need not go out and come back in, which is the
 * only thing it has over the rest: there is one way to sign in, and nothing
 * about it that only some clients have to do.
 *
 * What it is after is the session the provider keeps in its own cookie, which
 * is what the account's pages go by. So once the code has proven to be good
 * the tokens it was for are let go: they are never stored, and no page sees
 * one.
 *
 * Its key is the tenant's, as every other is. See `keys.ts`.
 */

const FLOW_COOKIE = 'fg_id_account_flow'
/** As long as the sign-in it is for may take. */
const FLOW_SECONDS = 60 * 60

interface Flow {
  verifier: string
  state: string
  nonce: string
  page: AccountPage
  expires: number
}

/** One of the account's pages, or its first for anything else. */
const pageOf = (asked: string | null): AccountPage =>
  (ACCOUNT_PAGES as readonly (string | null)[]).includes(asked) ? (asked as AccountPage) : '/'

const discovered = new Map<string, Promise<client.ServerMetadata>>()

/** An http issuer is only ever local development. */
const locally = ({ issuer }: Site) => (issuer.startsWith('http:') ? [client.allowInsecureRequests] : [])

const serverMetadata = (site: Site): Promise<client.ServerMetadata> => {
  const known = discovered.get(site.issuer)
  if (known) return known
  // A preview can be asked for any number of tenants.
  if (discovered.size > 200) discovered.clear()
  const found = client
    .discovery(new URL(site.issuer), ACCOUNT_CLIENT_ID, undefined, undefined, {
      execute: locally(site),
      [client.customFetch]: fetchFromProvider(site) as client.CustomFetch,
    })
    .then((configuration) => configuration.serverMetadata())
    .catch((error: unknown) => {
      discovered.delete(site.issuer)
      throw error
    })
  discovered.set(site.issuer, found)
  return found
}

/** Made each time, as the key is replaced now and then. */
const configurationFor = async (site: Site): Promise<client.Configuration> => {
  const jwk = await currentClientKey(site)
  const key = (await importJWK(jwk, jwk.alg)) as CryptoKey
  const configuration = new client.Configuration(
    await serverMetadata(site),
    ACCOUNT_CLIENT_ID,
    undefined,
    client.PrivateKeyJwt({ key, kid: jwk.kid })
  )
  for (const allow of locally(site)) allow(configuration)
  configuration[client.customFetch] = fetchFromProvider(site) as client.CustomFetch
  return configuration
}

const flowCookie = (site: Site, value: string, maxAge: number): string =>
  [
    `${FLOW_COOKIE}=${value}`,
    `Path=${site.basePath || '/'}`,
    `Max-Age=${maxAge}`,
    'HttpOnly',
    'SameSite=Lax',
    ...(site.issuer.startsWith('https:') ? ['Secure'] : []),
  ].join('; ')

const readFlow = async (site: Site, cookies: string | null): Promise<Flow | undefined> => {
  const value = new RegExp(`(?:^|;\\s*)${FLOW_COOKIE}=([^;]+)`).exec(cookies ?? '')?.[1]
  if (!value) return undefined
  try {
    const opened = await unseal(sealingSecrets(), 'flow', site.tenant, value)
    const flow = opened === undefined ? undefined : (JSON.parse(opened) as Flow)
    return flow && flow.expires > Date.now() ? flow : undefined
  } catch {
    // not one of ours
    return undefined
  }
}

const redirect = (location: string, cookie?: string): Response =>
  new Response(null, {
    status: 303,
    headers: { location, 'cache-control': 'no-store', ...(cookie === undefined ? {} : { 'set-cookie': cookie }) },
  })

/** One of this service's pages, in the language the browser goes by. */
const pageAt = (site: Site, request: Request, path: string): string =>
  `${site.issuer}${localePath(chosenLocale(request.headers.get('cookie')), path).replace(/\/$/, '')}`

/** The page that says signing in went wrong. */
const failed = (site: Site, request: Request, error: unknown, code = 'server_error'): string => {
  logError('[id] signing in to the account failed', error)
  return pageAt(site, request, `/error?${new URLSearchParams({ error: code })}`)
}

/** Send the request ahead, and the browser after it. */
export const beginAccountSignIn = async (site: Site, request: Request): Promise<Response> => {
  try {
    return await begin(site, request)
  } catch (error) {
    return redirect(failed(site, request, error))
  }
}

const begin = async (site: Site, request: Request): Promise<Response> => {
  const configuration = await configurationFor(site)
  const verifier = client.randomPKCECodeVerifier()
  const flow: Flow = {
    verifier,
    state: client.randomState(),
    nonce: client.randomNonce(),
    page: pageOf(new URL(request.url).searchParams.get('page')),
    expires: Date.now() + FLOW_SECONDS * 1000,
  }
  const url = await client.buildAuthorizationUrlWithPAR(configuration, {
    redirect_uri: accountCallbackUrl(site.issuer),
    scope: 'openid',
    state: flow.state,
    nonce: flow.nonce,
    code_challenge: await client.calculatePKCECodeChallenge(verifier),
    code_challenge_method: 'S256',
  })
  const sealed = await seal(sealingSecrets(), 'flow', site.tenant, JSON.stringify(flow))
  return redirect(url.href, flowCookie(site, sealed, FLOW_SECONDS))
}

/** Back from signing in: see that the answer is good, and on to the page. */
export const finishAccountSignIn = async (site: Site, request: Request): Promise<Response> => {
  const done = flowCookie(site, '', 0)
  const to = (path: string) => redirect(pageAt(site, request, path), done)
  const { search, searchParams } = new URL(request.url)
  const flow = await readFlow(site, request.headers.get('cookie'))
  // Two tabs signing in at once, where this one's flow was written over by the
  // other's, which is still to come back to it, so is left. The page shows
  // whoever is signed in, if anyone is.
  if (!flow || searchParams.get('state') !== flow.state) return redirect(pageAt(site, request, '/'))
  // They cancelled, most often, so are where they were.
  if (searchParams.get('error') === 'access_denied') return to(flow.page)
  try {
    const configuration = await configurationFor(site)
    await client.authorizationCodeGrant(
      configuration,
      // From the site's own URL, so that it matches whatever proxy this came through.
      new URL(`${accountCallbackUrl(site.issuer)}${search}`),
      { pkceCodeVerifier: flow.verifier, expectedState: flow.state, expectedNonce: flow.nonce, idTokenExpected: true },
      undefined,
      { DPoP: client.getDPoPHandle(configuration, await client.randomDPoPKeyPair('ES256')) }
    )
  } catch (error) {
    return redirect(failed(site, request, error, searchParams.get('error') ?? undefined), done)
  }
  return to(flow.page)
}

