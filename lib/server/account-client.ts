import { importJWK } from 'jose'
import * as client from 'openid-client'
import { accountCallbackUrl, returnPageOf, type ReturnPage } from '@fairgarden/id/lib/pages'
import { AGAIN_COOKIE, beganJustNow, FLOW_SECONDS, flowCookieFor, flowsTooMany, isOpened, pageIn, stateFor, whyIn, type NotSignedInWhy } from './account-flow.ts'
import { findAccount, type Account } from './accounts.ts'
import { sessionOf } from './api-access.ts'
import { forOidcProvider } from './api-http.ts'
import { ACCOUNT_CLIENT_ID } from './config.ts'
import { db } from './db.ts'
import { backTo } from './form.ts'
import { sealingSecrets } from './keys.ts'
import { fetchFromProvider } from './oidc.ts'
import { currentClientKey, getProvider } from './provider.ts'
import { chosenLocale, cookieIn, localePath } from './remember.ts'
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

interface Flow {
  verifier: string
  state: string
  nonce: string
  expires: number
}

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

const cookieOf = (site: Site, name: string, value: string, maxAge: number): string =>
  [
    `${name}=${value}`,
    `Path=${site.basePath || '/'}`,
    `Max-Age=${maxAge}`,
    'HttpOnly',
    'SameSite=Lax',
    ...(site.issuer.startsWith('https:') ? ['Secure'] : []),
  ].join('; ')

const readFlow = async (site: Site, cookies: string | null, name: string, state: string): Promise<Flow | undefined> => {
  const value = cookieIn(cookies, name)
  if (!value) return undefined
  try {
    const opened = await unseal(sealingSecrets(), 'flow', site.tenant, value)
    const flow = opened === undefined ? undefined : (JSON.parse(opened) as Flow)
    return flow && flow.state === state && flow.expires > Date.now() ? flow : undefined
  } catch {
    // not one of ours
    return undefined
  }
}

/** One of this service's pages, in the language the browser goes by. */
const pageAt = (site: Site, request: Request, path: string): string =>
  `${site.issuer}${localePath(chosenLocale(request.headers.get('cookie')), path).replace(/\/$/, '')}`

/** As long as somebody may take to try again. */
const AGAIN_SECONDS = 60 * 60
/**
 * To the page that says why nobody is signed in, whichever they were on the
 * way to: that one would send them to sign in again, and so round and round.
 */
const failed = (site: Site, request: Request, why: NotSignedInWhy, page: ReturnPage, cookies: string[] = []): Response =>
  backTo(pageAt(site, request, `/login?${new URLSearchParams({ error: why })}`), [...cookies, cookieOf(site, AGAIN_COOKIE, encodeURIComponent(page), AGAIN_SECONDS)])

/** The account that whoever asks is signed in to here, by the cookie that says so. */
export const signedInAs = async (site: Site, request: Request): Promise<Account | undefined> => {
  const session = await sessionOf({ provider: await getProvider(site), oidc: forOidcProvider(request) })
  return session && findAccount(await db(), site.tenant, session.accountId!)
}
export const isSignedIn = async (site: Site, request: Request): Promise<boolean> => (await signedInAs(site, request)) !== undefined

/**
 * Send the request ahead, and the browser after it. Each of the account's
 * pages sends whoever is not signed in here by itself, so this is what sees
 * that it begins only for somebody who opened one.
 */
export const beginAccountSignIn = async (site: Site, request: Request, asked: string | null = new URL(request.url).searchParams.get('page')): Promise<Response> => {
  // A script that asked for a page is told nothing, so that the browser opens it instead.
  if (!isOpened(request)) return new Response(null, { status: 204, headers: { 'cache-control': 'no-store' } })
  const page = returnPageOf(asked) ?? '/'
  try {
    return await begin(site, request, page)
  } catch (error) {
    logError('[id] signing in to the account could not begin', error)
    return failed(site, request, 'sign_in_failed', page)
  }
}

const begin = async (site: Site, request: Request, page: ReturnPage): Promise<Response> => {
  const configuration = await configurationFor(site)
  const verifier = client.randomPKCECodeVerifier()
  const flow: Flow = {
    verifier,
    state: stateFor(page, client.randomState()),
    nonce: client.randomNonce(),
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
  const tooMany = flowsTooMany(request.headers.get('cookie')).map((name) => cookieOf(site, name, '', 0))
  return backTo(url.href, [...tooMany, cookieOf(site, flowCookieFor(flow.state)!, sealed, FLOW_SECONDS)])
}

/**
 * Back from signing in: see that the answer is good, and on to the page. Where
 * it is not, whoever is signed in all the same, as from another tab, goes on
 * to it too.
 */
export const finishAccountSignIn = async (site: Site, request: Request): Promise<Response> => {
  const { search, searchParams } = new URL(request.url)
  const [state, error] = [searchParams.get('state') ?? '', searchParams.get('error')]
  const [page, name] = [pageIn(state), flowCookieFor(state)]
  const flow = name && (await readFlow(site, request.headers.get('cookie'), name, state))
  const done = name && flow ? [cookieOf(site, name, '', 0)] : []
  const to = () => backTo(pageAt(site, request, page), done)
  const without = async (why: NotSignedInWhy) => ((await isSignedIn(site, request)) ? to() : failed(site, request, why, page, done))

  if (!flow) return without(beganJustNow(state) ? 'not_kept' : 'expired')
  // They cancelled, most often.
  if (error !== null) return without(whyIn(error))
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
    logError('[id] signing in to the account failed', error)
    return without('sign_in_failed')
  }
  // The page goes by the session's own cookie, which is with this already where the browser keeps it. Without it, that would send them here again.
  return without('not_kept')
}
