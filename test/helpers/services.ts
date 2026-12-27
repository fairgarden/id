import { randomUUID } from 'node:crypto'
import http from 'node:http'
import type { AddressInfo } from 'node:net'
import { decodeJwt, exportJWK, generateKeyPair, type CryptoKey, type JWK } from 'jose'
import * as client from 'openid-client'
import { newerClaims, receiveEvent, SESSION_REVOKED, TOKEN_CLAIMS_CHANGE, type ClaimValue } from '@fairgarden/policy/signals'
import { adapterFor, findGrantId } from '@fairgarden/id/lib/server/adapter'
import { serve } from '@fairgarden/id/lib/server/api'
import { deleteSessions } from '@fairgarden/id/lib/server/api-account'
import { saveClient } from '@fairgarden/id/lib/server/clients'
import { db } from '@fairgarden/id/lib/server/db'
import { handleOidc } from '@fairgarden/id/lib/server/oidc'
import { forgetTenants, requireSite, saveTenant, type Site } from '@fairgarden/id/lib/server/site'

/**
 * A site and services of it, over HTTP and with keys of their own, that people
 * sign in to and that hear of what changes as any service does: with
 * `receiveEvent`, keeping what `@fairgarden/policy` says to keep.
 */

export const TENANT = 'one.test'

const listen = async (handler: http.RequestListener) => {
  const server = http.createServer(handler)
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  return { server, url: `http://localhost:${(server.address() as AddressInfo).port}` }
}

const bodyOf = async (req: http.IncomingMessage) => {
  let body = ''
  for await (const chunk of req) body += chunk
  return body
}

/** A browser, as far as a sign-in needs one. */
export const browser = () => {
  const jar = new Map<string, string>()
  return async (url: string | URL, init: RequestInit = {}) => {
    const response = await fetch(url, { redirect: 'manual', ...init, headers: { ...init.headers, cookie: [...jar].map(([name, value]) => `${name}=${value}`).join('; ') } })
    for (const cookie of response.headers.getSetCookie()) {
      const [pair, ...attributes] = cookie.split(';')
      const at = pair.indexOf('=')
      if (attributes.some((attribute) => /^\s*(max-age=0|expires=Thu, 01 Jan 1970)/i.test(attribute))) jar.delete(pair.slice(0, at))
      else jar.set(pair.slice(0, at), pair.slice(at + 1))
    }
    return response
  }
}
export type Browser = ReturnType<typeof browser>

/** An event as it was sent. */
export interface Sent {
  jti: string
  sub: string
  at: number
  kind: 'sessions-ended' | 'sign-in-ended' | 'claims-changed'
  sid?: string
  claims?: Record<string, ClaimValue>
}
const sentIn = (token: string): Sent => {
  const { jti, sub_id: about, events } = decodeJwt(token) as { jti: string; sub_id: any; events: Record<string, { event_timestamp: number; claims?: Record<string, ClaimValue> }> }
  const change = events[TOKEN_CLAIMS_CHANGE]
  const { event_timestamp: at, claims } = change ?? events[SESSION_REVOKED]
  const sid = about.session?.id as string | undefined
  return { jti, sub: (about.user ?? about).sub, at, kind: change ? 'claims-changed' : sid ? 'sign-in-ended' : 'sessions-ended', ...(sid ? { sid } : {}), ...(claims ? { claims } : {}) }
}

/** What a service knows of somebody. */
interface Known {
  claims: Map<string, { is: ClaimValue; at: Date }>
  before?: Date
  over: Set<string>
}

export class Service {
  readonly name: string
  readonly scope: string
  url = ''
  privateKey!: CryptoKey
  jwk!: JWK
  /** Every event that came, whatever became of it. */
  readonly came: Sent[] = []
  /** What it answers instead of taking one; or what it does before it does. */
  how: number | (() => Promise<void>) | undefined
  readonly people = new Map<string, Known>()

  constructor(name: string, scope: string) {
    this.name = name
    this.scope = scope
  }

  of(sub: string): Known {
    if (!this.people.has(sub)) this.people.set(sub, { claims: new Map(), over: new Set() })
    return this.people.get(sub)!
  }
  /** The claims it has of somebody now. */
  knows(sub: string): Record<string, ClaimValue> {
    return Object.fromEntries([...this.of(sub).claims].map(([claim, { is }]) => [claim, is]))
  }
  tell(sub: string, claims: Readonly<Record<string, ClaimValue>>, at: Date) {
    const { claims: known } = this.of(sub)
    for (const [claim, is] of Object.entries(newerClaims(claims, at, (one) => known.get(one)?.at))) known.set(claim, { is: is!, at })
  }
  /** Whether a session that such a token began is over. */
  isOver({ sub, sid, iat }: { sub: string; sid: string; iat: number }): boolean {
    const { before, over } = this.of(sub)
    return over.has(sid) || (before !== undefined && iat * 1000 < before.getTime())
  }

  async take(request: Request, issuer: string): Promise<Response> {
    const { how } = this
    this.came.push(sentIn(await request.clone().text()))
    if (typeof how === 'number') return new Response(null, { status: how })
    await how?.()
    return receiveEvent(request, {
      audience: this.url,
      subjects: issuer,
      id: {
        jwks: `${issuer}/oidc/jwks`,
        endSessions: async ({ sub, before }) => {
          const known = this.of(sub)
          if (!known.before || known.before < before) known.before = before
        },
        endSignIn: async ({ sub, sid }) => void this.of(sub).over.add(sid),
        changeClaims: async ({ sub, at, newerThan }) => {
          const { claims } = this.of(sub)
          for (const [claim, is] of Object.entries(newerThan((one) => claims.get(one)?.at))) claims.set(claim, { is: is!, at })
        },
      },
    })
  }
}

/** What the claims of a sign-in are kept of, by the scopes that a service of these asks for. */
const ASKED: Record<string, string[]> = {
  email: ['email', 'email_verified'],
  profile: ['name', 'nickname', 'preferred_username', 'locale', 'gender', 'pronouns'],
  legal_name: ['legal_name', 'legal_name_verified'],
  phone: ['phone_number', 'phone_number_verified'],
  address: ['address_verified'],
}

export const startSite = async (...services: Service[]) => {
  const byName = new Map(services.map((service) => [service.name, service]))
  let issuer = ''
  const memberships = new Map<string, unknown>()
  const theirs = await listen(async (req, res) => {
    const [, name, ...path] = req.url!.split('/')
    const service = byName.get(name)!
    const body = await bodyOf(req)
    const answer = async (): Promise<Response> => {
      if (path.join('/') === 'auth/jwks') return Response.json({ keys: [service.jwk] })
      if (path.at(-1) === 'claimsreviews') {
        const { request, apiVersion } = JSON.parse(body)
        return Response.json({ apiVersion, kind: 'ClaimsReview', response: { uid: request.uid, claims: { membership: memberships.get(request.subject) ?? { status: 'active', roles: [] } } } })
      }
      return service.take(new Request(`${theirs.url}${req.url}`, { method: 'POST', headers: { 'content-type': req.headers['content-type'] ?? '' }, body }), issuer)
    }
    const response = await answer().catch(() => new Response(null, { status: 500 }))
    response.headers.forEach((value, name) => res.setHeader(name, value))
    res.writeHead(response.status).end(await response.text())
  })
  // This one, as Next routes to it once the tenant is in front of the path.
  const id = await listen(async (req, res) => {
    const [, host, ...path] = new URL(req.url!, 'http://localhost').pathname.split('/')
    const tenant = `path~${host}`
    req.headers['x-forwarded-proto'] = 'http'
    if (path[0] === 'oidc') return handleOidc(req, res, path.slice(1), tenant)
    if (path[0] === '.well-known') return handleOidc(req, res, path, tenant)
    if (path.at(-1) !== 'sessions') return res.writeHead(200).end(path.join('/'))
    const answer = await serve(deleteSessions)(new Request(`${id.url}${req.url}`, { method: 'DELETE', headers: req.headers as Record<string, string> }), { params: Promise.resolve({ tenant }) })
    res.writeHead(answer.status).end(await answer.text())
  })
  issuer = `${id.url}/${TENANT}`

  await saveTenant(await db(), TENANT)
  for (const service of services) {
    const { privateKey, publicKey } = await generateKeyPair('ES256', { extractable: true })
    Object.assign(service, { url: `${theirs.url}/${service.name}`, privateKey, jwk: { ...(await exportJWK(publicKey)), kid: service.name, alg: 'ES256', use: 'sig' } })
    await saveClient(await db(), TENANT, { id: service.name, url: service.url, ...(service.name === 'members' ? { claims: { membership: ['membership'] } } : {}) })
  }
  forgetTenants()
  const site: Site = await requireSite(`path~${TENANT}`, new Headers({ host: new URL(id.url).host, 'x-forwarded-proto': 'http' }))
  if (site.issuer !== issuer) throw new Error(`${site.issuer} is not ${issuer}`)

  const configurations = new Map<string, client.Configuration>()
  const configuration = async (service: Service) => {
    if (!configurations.has(service.name)) {
      const key = client.PrivateKeyJwt({ key: service.privateKey, kid: service.name })
      configurations.set(service.name, await client.discovery(new URL(issuer), service.name, undefined, key, { execute: [client.allowInsecureRequests] }))
    }
    return configurations.get(service.name)!
  }

  /** Go on to where a browser is sent next, from what oidc-provider asks: answered as `accountId`, who lets a service have what it asks for. */
  const follow = async (service: Service, go: Browser, from: URL, accountId: string): Promise<URL> => {
    let at = from
    for (let hop = 0; hop < 12; hop += 1) {
      if (at.href.startsWith(service.url)) return at
      const uid = /\/interactions\/([^/?]+)$/.exec(at.pathname)?.[1]
      if (uid) {
        const interactions = adapterFor(TENANT)('Interaction')
        const asked = (await interactions.find(uid))! as Record<string, any>
        let result: Record<string, unknown> = { login: { accountId, amr: ['pop'], remember: true } }
        if (asked.prompt.name === 'consent') result = { consent: { grantId: await agree(service, accountId, String(asked.params.scope)) } }
        await interactions.upsert(uid, { ...asked, result }, 3600)
        at = new URL(asked.returnTo)
      } else {
        const response = await go(at)
        const location = response.headers.get('location')
        if (!location) throw new Error(`Stopped at ${at}: ${response.status} ${await response.text()}`)
        at = new URL(location, at)
      }
    }
    throw new Error(`Never got back to ${service.name}`)
  }

  /** What somebody lets a service have from now on, as they say on the consent screen: `refused` with what they do not. */
  const agree = async (service: Service, accountId: string, scope: string, refused = ''): Promise<string> => {
    const grantId = (await findGrantId(TENANT, accountId, service.name)) ?? randomUUID()
    const exp = Math.floor(Date.now() / 1000) + 3600
    await adapterFor(TENANT)('Grant').upsert(grantId, { accountId, clientId: service.name, openid: { scope }, ...(refused ? { rejected: { openid: { scope: refused } } } : {}), exp }, 3600)
    return grantId
  }

  /** Up to the code: `exchange` has it exchanged, and the service take what the token says, as it takes an event. */
  const authorize = async (service: Service, accountId: string, go = browser()) => {
    const oidc = await configuration(service)
    const verifier = client.randomPKCECodeVerifier()
    const [expectedState, expectedNonce] = [client.randomState(), client.randomNonce()]
    const url = await client.buildAuthorizationUrlWithPAR(oidc, {
      redirect_uri: `${service.url}/auth/callback`,
      scope: service.scope,
      state: expectedState,
      nonce: expectedNonce,
      code_challenge: await client.calculatePKCECodeChallenge(verifier),
      code_challenge_method: 'S256',
      ...(service.scope.includes('offline_access') ? { prompt: 'consent' } : {}),
    })
    const back = await follow(service, go, url, accountId)
    const exchange = async () => {
      const DPoP = client.getDPoPHandle(oidc, await client.randomDPoPKeyPair('ES256'))
      const tokens = await client.authorizationCodeGrant(oidc, back, { pkceCodeVerifier: verifier, expectedState, expectedNonce }, undefined, { DPoP })
      const claims = tokens.claims() as client.IDToken & { sid: string }
      const asked = service.scope.split(' ').flatMap((scope) => ASKED[scope] ?? [])
      service.tell(claims.sub, Object.fromEntries(asked.map((claim) => [claim, (claims[claim] as ClaimValue | undefined) ?? null])), new Date(claims.iat * 1000))
      const me = () => client.fetchUserInfo(oidc, tokens.access_token, claims.sub, { DPoP })
      const refresh = () => client.refreshTokenGrant(oidc, tokens.refresh_token!, undefined, { DPoP })
      return { claims, me, refresh }
    }
    return { exchange }
  }
  const signIn = async (service: Service, accountId: string, go?: Browser) => (await authorize(service, accountId, go)).exchange()

  /** Sign out here, as `/sign-out` asks. */
  const signOut = async (go: Browser, { yes = true } = {}) => {
    const asked = await go(`${issuer}/oidc/session/end`)
    const xsrf = new URL(asked.headers.get('location')!, issuer).searchParams.get('xsrf')!
    return go(`${issuer}/oidc/session/end/confirm`, { method: 'POST', body: new URLSearchParams({ xsrf, ...(yes ? { logout: 'yes' } : {}) }) })
  }
  /** "Sign Out Everywhere", on the account page. */
  const signOutEverywhere = (go: Browser, { stay = false } = {}) =>
    go(`${issuer}/api/v1alpha1/sessions${stay ? '?fieldSelector=metadata.name!%3Dcurrent' : ''}`, { method: 'DELETE', headers: { origin: id.url } })

  return { site, issuer, configuration, agree, authorize, signIn, signOut, signOutEverywhere, memberships, stop: () => [theirs.server, id.server].forEach((server) => server.close()) }
}
export type StartedSite = Awaited<ReturnType<typeof startSite>>
