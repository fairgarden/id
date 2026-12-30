import { randomUUID } from 'node:crypto'
import http from 'node:http'
import type { AddressInfo } from 'node:net'
import { decodeJwt, exportJWK, generateKeyPair, SignJWT, type CryptoKey, type JWK } from 'jose'
import * as client from 'openid-client'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { GET as callback } from '@fairgarden/id/app/[tenant]/auth/callback/route'
import { GET as signin } from '@fairgarden/id/app/[tenant]/auth/signin/route'
import { indicators } from '@fairgarden/id/lib/indicators'
import { beginAccountSignIn, finishAccountSignIn } from '@fairgarden/id/lib/server/account-client'
import { proveEmail } from '@fairgarden/id/lib/server/accounts'
import { adapterFor } from '@fairgarden/id/lib/server/adapter'
import { saveClient } from '@fairgarden/id/lib/server/clients'
import { db } from '@fairgarden/id/lib/server/db'
import { handleOidc } from '@fairgarden/id/lib/server/oidc'
import { policies } from '@fairgarden/id/lib/server/policy-deliveries'
import { forgetTenants, saveTenant, siteFor } from '@fairgarden/id/lib/server/site'
import { useDatabase } from './helpers/database'

/**
 * The FAPI 2.0 Security Profile, spoken over HTTP: two sites, as a preview
 * serves them, and a service enrolled on each with a key of its own there.
 */
const TENANTS = ['one.test', 'two.test'] as const
type Tenant = (typeof TENANTS)[number]

const listen = async (handler: http.RequestListener) => {
  const server = http.createServer(handler)
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  return { server, url: `http://localhost:${(server.address() as AddressInfo).port}` }
}

/** A browser, as far as a sign-in needs one. */
const browser = () => {
  const jar = new Map<string, string>()
  const ask = async (url: string | URL, body?: URLSearchParams) => {
    const response = await fetch(url, {
      redirect: 'manual',
      headers: { cookie: [...jar].map(([name, value]) => `${name}=${value}`).join('; ') },
      ...(body ? { method: 'POST', body } : {}),
    })
    for (const cookie of response.headers.getSetCookie()) {
      const [pair, ...attributes] = cookie.split(';')
      const at = pair.indexOf('=')
      if (attributes.some((attribute) => /^\s*(max-age=0|expires=Thu, 01 Jan 1970)/i.test(attribute))) jar.delete(pair.slice(0, at))
      else jar.set(pair.slice(0, at), pair.slice(at + 1))
    }
    return response
  }
  return Object.assign((url: string | URL) => ask(url), { jar, post: (url: string, fields: Record<string, string>) => ask(url, new URLSearchParams(fields)) })
}

describe('FAPI 2.0', () => {
  const database = useDatabase()
  const servers: http.Server[] = []
  let id: string
  let service: string
  const keys = {} as Record<Tenant, { privateKey: CryptoKey; jwk: JWK }>
  const account = {} as Record<Tenant, string>
  const allow = { execute: [client.allowInsecureRequests] }
  const issuer = (tenant: Tenant) => `${id}/${tenant}`

  beforeAll(async () => {
    for (const tenant of TENANTS) {
      const { privateKey, publicKey } = await generateKeyPair('ES256', { extractable: true })
      keys[tenant] = { privateKey, jwk: { ...(await exportJWK(publicKey)), kid: tenant, alg: 'ES256', use: 'sig' } }
    }
    // The service: the half of each site's key anyone may have, at its URL for that site.
    const published = await listen((req, res) => {
      const tenant = /^\/([^/]+)\/auth\/jwks$/.exec(req.url ?? '')?.[1] as Tenant
      res.setHeader('content-type', 'application/json')
      res.end(JSON.stringify({ keys: [keys[tenant].jwk] }))
    })
    service = published.url
    // This one, as Next routes to it once the tenant is in front of the path.
    const provider = await listen(async (req, res) => {
      const [, host, ...path] = new URL(req.url!, 'http://localhost').pathname.split('/')
      const tenant = `path~${host}`
      req.headers['x-forwarded-proto'] = 'http'
      if (path[0] === 'oidc') return handleOidc(req, res, path.slice(1), tenant)
      if (path[0] === '.well-known') return handleOidc(req, res, path, tenant)
      if (path[0] !== 'auth') return res.writeHead(200).end(path.join('/'))
      const request = new Request(`${id}${req.url}`, { headers: { ...(req.headers as Record<string, string>), 'sec-fetch-mode': 'navigate' } })
      const answer = await (path[1] === 'signin' ? signin : callback)(request, { params: Promise.resolve({ tenant }) })
      answer.headers.forEach((value, name) => res.appendHeader(name, value))
      res.writeHead(answer.status).end(await answer.text())
    })
    id = provider.url
    servers.push(published.server, provider.server)

    for (const tenant of TENANTS) {
      await saveTenant(await db(), tenant)
      await saveClient(await db(), tenant, { id: 'events', url: `${service}/${tenant}` })
      account[tenant] = (await proveEmail(await db(), tenant, 'ann@example.com')).account.id
    }
    forgetTenants()
  })

  afterAll(() => servers.forEach((server) => server.close()))

  const configuration = (tenant: Tenant, signWith: Tenant = tenant) =>
    client.discovery(
      new URL(issuer(tenant)),
      'events',
      undefined,
      client.PrivateKeyJwt({ key: keys[signWith].privateKey, kid: signWith }),
      allow
    )

  const request = async (scope = 'openid email') => {
    const verifier = client.randomPKCECodeVerifier()
    const state = client.randomState()
    const nonce = client.randomNonce()
    return {
      checks: { pkceCodeVerifier: verifier, expectedState: state, expectedNonce: nonce },
      parameters: (tenant: Tenant) => ({
        redirect_uri: `${service}/${tenant}/auth/callback`,
        scope,
        state,
        nonce,
        code_challenge_method: 'S256',
      }),
      challenge: await client.calculatePKCECodeChallenge(verifier),
    }
  }

  /** What a sign-in asks for, answered as the account's person would: where that leads. */
  const answer = async (tenant: Tenant, uid: string): Promise<URL> => {
    const interactions = adapterFor(tenant)('Interaction')
    const asked = (await interactions.find(uid))! as Record<string, any>
    const accountId = account[tenant]
    let result: Record<string, unknown> = { login: { accountId, amr: ['pop'], remember: true } }
    if (asked.prompt.name === 'consent') {
      const grantId = randomUUID()
      const exp = Math.floor(Date.now() / 1000) + 3600
      const scope = String(asked.params.scope)
      await adapterFor(tenant)('Grant').upsert(grantId, { accountId, clientId: 'events', openid: { scope }, exp }, 3600)
      result = { consent: { grantId } }
    }
    await interactions.upsert(uid, { ...asked, result }, 3600)
    return new URL(asked.returnTo)
  }
  const interactionAt = (url: URL) => /\/interactions\/([^/?]+)$/.exec(url.pathname)?.[1]

  /** Where a page sends the browser. */
  const next = async (go: ReturnType<typeof browser>, at: URL): Promise<URL> => {
    const response = await go(at)
    const location = response.headers.get('location')
    if (!location) throw new Error(`Stopped at ${at}: ${response.status} ${await response.text()}`)
    return new URL(location, at)
  }

  /** Follow a sign-in to `until`. */
  const follow = async (tenant: Tenant, go: ReturnType<typeof browser>, from: string | URL, until: string): Promise<URL> => {
    let at = new URL(from)
    for (let hop = 0; hop < 12; hop += 1) {
      if (at.href.startsWith(until)) return at
      const uid = interactionAt(at)
      at = uid ? await answer(tenant, uid) : await next(go, at)
    }
    throw new Error(`Never reached ${until}`)
  }

  /** The service, asking to sign someone in on a site, up to the code it is given. */
  const authorize = async (tenant: Tenant, scope?: string) => {
    const oidc = await configuration(tenant)
    const { checks, parameters, challenge } = await request(scope)
    const asked = {
      ...parameters(tenant),
      code_challenge: challenge,
      ...(scope?.includes('offline_access') ? { prompt: 'consent' } : {}),
    }
    const url = await client.buildAuthorizationUrlWithPAR(oidc, asked)
    expect([...url.searchParams.keys()].sort()).toEqual(['client_id', 'request_uri'])
    const back = await follow(tenant, browser(), url, asked.redirect_uri)
    expect(back.searchParams.get('iss')).toBe(issuer(tenant))
    return { oidc, checks, back }
  }

  const metadata = async (tenant: Tenant) => (await fetch(`${issuer(tenant)}/.well-known/openid-configuration`)).json()

  it('is all a site offers, with keys it shares with no other', async () => {
    const jwks = await Promise.all(
      TENANTS.map(async (tenant) => {
        const offered = await metadata(tenant)
        expect(offered).toMatchObject({
          issuer: issuer(tenant),
          require_pushed_authorization_requests: true,
          authorization_response_iss_parameter_supported: true,
          token_endpoint_auth_methods_supported: ['private_key_jwt'],
          response_types_supported: ['code'],
          code_challenge_methods_supported: ['S256'],
          id_token_signing_alg_values_supported: ['ES256'],
        })
        expect(JSON.stringify(offered)).not.toMatch(/RS256|HS256|"none"/)
        return (await (await fetch(offered.jwks_uri)).json()).keys as JWK[]
      })
    )
    for (const [key] of jwks) {
      expect(key).toMatchObject({ kty: 'EC', alg: 'ES256' })
      expect(key).not.toHaveProperty('d')
    }
    expect(jwks[0][0].kid).not.toBe(jwks[1][0].kid)
  })

  it('signs someone in to a service, with tokens only it can use', async () => {
    const { oidc, checks, back } = await authorize('one.test', 'openid email offline_access')
    const DPoP = client.getDPoPHandle(oidc, await client.randomDPoPKeyPair('ES256'))
    const tokens = await client.authorizationCodeGrant(oidc, back, checks, undefined, { DPoP })
    expect(tokens.token_type).toBe('dpop')
    expect(tokens.claims()).toMatchObject({ sub: account['one.test'], email: 'ann@example.com' })

    const me = await client.fetchUserInfo(oidc, tokens.access_token, account['one.test'], { DPoP })
    expect(me.email).toBe('ann@example.com')
    const userinfo = oidc.serverMetadata().userinfo_endpoint!
    const stolen = await fetch(userinfo, { headers: { authorization: `Bearer ${tokens.access_token}` } })
    expect(stolen.status).toBe(401)
    const another = client.getDPoPHandle(oidc, await client.randomDPoPKeyPair('ES256'))
    await expect(client.fetchUserInfo(oidc, tokens.access_token, account['one.test'], { DPoP: another })).rejects.toThrow()

    // The same refresh token goes on working, and only with the same key's proof.
    for (const _ of [1, 2]) {
      const fresh = await client.refreshTokenGrant(oidc, tokens.refresh_token!, undefined, { DPoP })
      expect(fresh.refresh_token).toBe(tokens.refresh_token)
    }
  })

  it('gives a service no more of what somebody agreed to once the organization’s documents say it may not have it', async () => {
    let closed = false
    const opa = await listen(async (req, res) => {
      let body = ''
      for await (const chunk of req) body += chunk
      const { facts } = body ? JSON.parse(body).input : { facts: {} }
      res.setHeader('content-type', 'application/json')
      res.end(JSON.stringify(req.url?.includes('/sharing/') ? { result: { allow: !closed || facts['which-detail'] !== 'email', reasons: {}, missing: [] } } : {}))
    })
    servers.push(opa.server)
    const asked = vi.spyOn(policies, 'sourceFor').mockResolvedValue({ engine: 'server', url: opa.url })
    try {
      const { oidc, checks, back } = await authorize('one.test', 'openid email profile')
      const DPoP = client.getDPoPHandle(oidc, await client.randomDPoPKeyPair('ES256'))
      const tokens = await client.authorizationCodeGrant(oidc, back, checks, undefined, { DPoP })
      expect(tokens.claims()).toMatchObject({ sub: account['one.test'], email: 'ann@example.com' })
      const me = async () => client.fetchUserInfo(oidc, tokens.access_token, account['one.test'], { DPoP })
      expect(await me()).toMatchObject({ email: 'ann@example.com', email_verified: true })
      closed = true
      const now = await me()
      expect(now).not.toHaveProperty('email')
      expect(now).not.toHaveProperty('email_verified')
      expect(now).toHaveProperty('updated_at')
    } finally {
      asked.mockRestore()
    }
  })

  it('gives tokens for a code once, however many ask at once', async () => {
    const ask = async ({ oidc, checks, back }: Awaited<ReturnType<typeof authorize>>, times: number) => {
      const exchange = async () =>
        client.authorizationCodeGrant(oidc, back, checks, undefined, {
          DPoP: client.getDPoPHandle(oidc, await client.randomDPoPKeyPair('ES256')),
        })
      const results = await Promise.allSettled(Array.from({ length: times }, exchange))
      return results.filter(({ status }) => status === 'fulfilled').length
    }
    expect(await ask(await authorize('one.test'), 1)).toBe(1)
    // Never two. It may be nobody: a code that comes a second time was stolen by
    // one of them, so all that was given for it is taken back (RFC 6749, 4.1.2),
    // also from whoever was first and has not been answered yet.
    expect(await ask(await authorize('one.test'), 3)).toBeLessThanOrEqual(1)
  })

  it('refuses a request not sent ahead, and a token asked for with no proof', async () => {
    const oidc = await configuration('one.test')
    const { parameters, challenge } = await request()
    const url = client.buildAuthorizationUrl(oidc, { ...parameters('one.test'), code_challenge: challenge })
    const refused = await fetch(url, { redirect: 'manual' })
    expect(refused.headers.get('location')).toMatch(/Pushed(\+|%20)Authorization(\+|%20)Request(\+|%20)must(\+|%20)be(\+|%20)used/)

    const { checks, back } = await authorize('one.test')
    await expect(client.authorizationCodeGrant(oidc, back, checks)).rejects.toThrow()
  })

  it('answers a request once, however long people take over it', async () => {
    const oidc = await configuration('one.test')
    const { parameters, challenge } = await request()
    const asked = { ...parameters('one.test'), code_challenge: challenge }
    const url = await client.buildAuthorizationUrlWithPAR(oidc, asked)
    // Opened twice in the minute it lasts, and both signed in well after it.
    const browsers = [browser(), browser()]
    const begun = [await next(browsers[0], url), await next(browsers[1], url)]
    expect(begun.map((at) => interactionAt(at) !== undefined)).toEqual([true, true])
    await database.pool.query(`update id_pushed_requests set expires_at = now() - interval '10 minutes'`)
    const ends = [
      await follow('one.test', browsers[0], begun[0], asked.redirect_uri),
      await follow('one.test', browsers[1], begun[1], asked.redirect_uri),
    ]
    expect(ends[0].searchParams.has('code')).toBe(true)
    expect(ends[1].searchParams.has('code')).toBe(false)
    // And nobody can start on it now.
    expect((await next(browser(), url)).href).toContain('invalid_request_uri')
  })

  it('refuses a request from anyone but the service, on the site it is for, once', async () => {
    const endpoint = (await metadata('one.test')).pushed_authorization_request_endpoint
    const { parameters, challenge } = await request()
    const push = async (more: Record<string, string>) =>
      (
        await fetch(endpoint, {
          method: 'POST',
          body: new URLSearchParams({ client_id: 'events', response_type: 'code', ...parameters('one.test'), code_challenge: challenge, ...more }),
        })
      ).status
    const assertion = async (tenant: Tenant, audience = issuer('one.test')) => ({
      client_assertion_type: 'urn:ietf:params:oauth:client-assertion-type:jwt-bearer',
      client_assertion: await new SignJWT({ jti: randomUUID() })
        .setProtectedHeader({ alg: 'ES256', kid: tenant })
        .setIssuer('events')
        .setSubject('events')
        .setAudience(audience)
        .setIssuedAt()
        .setExpirationTime('60s')
        .sign(keys[tenant].privateKey),
    })
    expect(await push({})).toBe(401)
    expect(await push({ client_secret: 'a-secret' })).toBe(401)
    // The service's own key, but the one it has on the other site.
    expect(await push(await assertion('two.test'))).toBe(401)
    expect(await push(await assertion('one.test', endpoint))).toBe(401)
    const good = await assertion('one.test')
    const together = await Promise.all([push(good), push(good), push(good)])
    expect(together.filter((status) => status === 201)).toHaveLength(1)
    expect(await push(good)).toBe(401)
  })

  it("signs someone in to their account's pages the same way", async () => {
    const go = browser()
    const page = await follow('two.test', go, `${issuer('two.test')}/auth/signin?page=/account/passkeys`, `${issuer('two.test')}/account`)
    expect(page.href).toBe(`${issuer('two.test')}/account/passkeys`)
    // Signed in by now, so straight through, and never to a page that is not one of them.
    const elsewhere = await follow('two.test', go, `${issuer('two.test')}/auth/signin?page=//evil.test`, issuer('two.test'))
    expect(elsewhere.pathname).toBe('/two.test/auth/signin')
    let at = elsewhere
    for (let hop = 0; hop < 6; hop += 1) {
      const location = (await go(at)).headers.get('location')
      if (!location) break
      at = new URL(location, at)
    }
    expect(at.href).toBe(issuer('two.test'))
    // A callback nobody here began signs nobody in, and breaks nothing.
    const stray = await browser()(`${issuer('two.test')}/auth/callback?code=x&state=y`)
    expect(stray.headers.get('location')).toBe(`${issuer('two.test')}/login?error=expired`)
  })

  it("needs no way back to itself to sign someone in to their account's pages", async () => {
    // As on a preview behind a login of its own, or in a container that cannot reach its public name.
    const site = siteFor('one.test', { base: 'https://out-of-reach.test' })
    const fetched = vi.spyOn(globalThis, 'fetch')
    const begun = await beginAccountSignIn(site, new Request(`${site.issuer}/auth/signin?page=/account`))
    expect(fetched).not.toHaveBeenCalled()
    fetched.mockRestore()
    const location = new URL(begun.headers.get('location')!)
    expect(`${location.origin}${location.pathname}`).toBe(`${site.issuer}/oidc/auth`)
    expect([...location.searchParams.keys()].sort()).toEqual(['client_id', 'request_uri'])
  })

  it('says so on a page when signing in cannot begin', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    await database.pool.query('alter table id_pushed_requests rename to elsewhere')
    const refused = await beginAccountSignIn(siteFor('one.test'), new Request('https://one.test/auth/signin'))
    await database.pool.query('alter table elsewhere rename to id_pushed_requests')
    expect(refused.status).toBe(303)
    expect(refused.headers.get('location')).toBe('https://one.test/login?error=sign_in_failed')
    expect(refused.headers.getSetCookie()).toEqual([expect.stringMatching(/^fg_id_account_again=%2F;/)])
    expect(error).toHaveBeenCalled()
    error.mockRestore()
  })

  describe("on the way to the account's pages and back", () => {
    const at = (path: string, cookies: string[] = [], headers: Record<string, string> = {}) =>
      new Request(`https://one.test${path}`, { headers: { cookie: cookies.map((cookie) => cookie.split(';')[0]).join('; '), ...headers } })
    /** Out to sign in for a page: the cookies of that, and the `state` it comes back with. */
    const begin = async (page: string, cookies: string[] = []) => {
      const begun = await beginAccountSignIn(siteFor('one.test'), at(`/auth/signin?page=${encodeURIComponent(page)}`, cookies))
      const asked = new URL(begun.headers.get('location')!).searchParams.get('request_uri')!
      const pushed = await adapterFor('one.test')('PushedAuthorizationRequest').find(asked.split(':').at(-1)!)
      return { set: begun.headers.getSetCookie(), state: decodeJwt<{ state: string }>(String(pushed!.request)).state }
    }
    const back = async (query: Record<string, string>, cookies: string[] = []) => {
      const answer = await finishAccountSignIn(siteFor('one.test'), at(`/auth/callback?${new URLSearchParams(query)}`, cookies))
      return { to: answer.headers.get('location'), set: answer.headers.getSetCookie() }
    }

    it('begins only for somebody who opened a page', async () => {
      const site = siteFor('one.test')
      const asked = async (headers: Record<string, string>, method = 'GET') =>
        (await beginAccountSignIn(site, new Request('https://one.test/auth/signin?page=/account', { method, headers }))).status
      expect(await asked({})).toBe(303)
      expect(await asked({ 'sec-fetch-mode': 'navigate', 'sec-fetch-dest': 'document' })).toBe(303)
      for (const headers of [{ 'sec-fetch-mode': 'cors' }, { 'sec-fetch-mode': 'navigate', 'sec-fetch-dest': 'iframe' }, { rsc: '1' }, { purpose: 'prefetch' }, { 'sec-purpose': 'prefetch;prerender' }] as Record<string, string>[]) {
        expect(await asked(headers), JSON.stringify(headers)).toBe(204)
      }
      expect(await asked({}, 'HEAD')).toBe(204)
    })

    it('keeps each tab’s apart, and no more than five', async () => {
      const first = await begin('/account/passkeys')
      const second = await begin('/tags', first.set)
      const names = [first, second].map(({ set }) => set[0].split('=')[0])
      expect(new Set(names).size).toBe(2)
      // One that nobody goes on with stays as it was, whatever another comes back with.
      const wrong = await back({ code: 'x', state: 'the-first-tabs-own.x' }, [...first.set, ...second.set])
      expect(wrong.set.filter((cookie) => cookie.startsWith('fg_id_account_flow_'))).toEqual([])
      const cancelled = await back({ error: 'access_denied', state: second.state }, [...first.set, ...second.set])
      expect(cancelled.to).toBe('https://one.test/login?error=access_denied')
      expect(cancelled.set).toEqual([
        expect.stringMatching(new RegExp(`^${names[1]}=; .*Max-Age=0`)),
        expect.stringMatching(/^fg_id_account_again=%2Ftags;/),
      ])

      const all = Array.from({ length: 5 }, (_, at) => `fg_id_account_flow_0000000${at}abcd=x`)
      const { set } = await begin('/account', all.reverse())
      expect(set.map((cookie) => cookie.split('=')[0])).toEqual(['fg_id_account_flow_00000000abcd', expect.stringMatching(/^fg_id_account_flow_/)])
      expect(set[0]).toContain('Max-Age=0')
    })

    it('says that the browser kept nothing, or that it took too long, and for which page', async () => {
      const { state } = await begin('/account/sharing')
      const lost = await back({ code: 'x', state })
      expect(lost.to).toBe('https://one.test/login?error=not_kept')
      expect(lost.set).toEqual([expect.stringMatching(/^fg_id_account_again=%2Faccount%2Fsharing;/)])
      const old = `${(Date.now() - 61 * 60 * 1000).toString(36).padStart(8, '0')}${state.slice(8)}`
      expect((await back({ code: 'x', state: old })).to).toBe('https://one.test/login?error=expired')
    })

    it('says so where a code is no good, in the language of the browser, and never what the address does', async () => {
      const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)
      const { state, set } = await begin('/account')
      expect((await back({ code: 'x', state }, [...set, `${indicators.config.localeCookie}=fr`])).to).toBe('https://one.test/fr/login?error=sign_in_failed')
      expect(error).toHaveBeenCalled()
      error.mockRestore()
      const again = await begin('/account')
      expect((await back({ error: 'made_up', state: again.state }, again.set)).to).toBe('https://one.test/login?error=sign_in_failed')
    })
  })

  it('does not go round where the browser keeps no session, and goes on to the page where it is signed in all the same', async () => {
    const go = browser()
    const there = `${issuer('two.test')}/auth/callback`
    const back = await follow('two.test', go, `${issuer('two.test')}/auth/signin?page=/account/checks`, there)
    // The code is good, and the session that it came with is not there.
    const flow = go.jar.keys().find((name) => name.startsWith('fg_id_account_flow_'))!
    const without = await fetch(back, { redirect: 'manual', headers: { cookie: `${flow}=${go.jar.get(flow)}` } })
    expect(without.headers.get('location')).toBe(`${issuer('two.test')}/login?error=not_kept`)
    // The same one again, from a tab that has the session: the page, and nothing to try again.
    const used = await go(back)
    expect(used.headers.get('location')).toBe(`${issuer('two.test')}/account/checks`)
    // One that was cancelled as well, once somebody signed in from another tab.
    const second = await next(go, new URL(`${issuer('two.test')}/auth/signin?page=/tags`))
    expect(second.pathname).toBe('/two.test/oidc/auth')
    const state = back.searchParams.get('state')!
    const cancelled = await go(`${there}?${new URLSearchParams({ error: 'access_denied', state })}`)
    expect(cancelled.headers.get('location')).toBe(`${issuer('two.test')}/account/checks`)
  })

  it('signs out to its own page, which names the service, and goes back to the service with whoever stays', async () => {
    const go = browser()
    await follow('one.test', go, `${issuer('one.test')}/auth/signin?page=/account`, `${issuer('one.test')}/account`)
    const end = `${issuer('one.test')}/oidc/session/end`
    /** Asked to sign out, and what they answered: where that ends. */
    const leave = async (asked: string, logout?: 'yes') => {
      const question = await next(go, new URL(`${end}${asked}`))
      const response = await go.post(`${end}/confirm`, { xsrf: question.searchParams.get('xsrf')!, ...(logout ? { logout } : {}) })
      const success = new URL(response.headers.get('location')!, end)
      return { question, to: (await next(go, success)).href }
    }
    const stayed = await leave('?client_id=events')
    expect(stayed.question.pathname).toBe('/one.test/sign-out')
    // By its ID and nothing else, which anybody could write into an address: the page knows its name.
    expect(stayed.question.searchParams.get('client')).toBe('events')
    expect(stayed.to).toBe(`${service}/one.test`)
    expect((await leave('?client_id=fg-id-account')).to).toBe(issuer('one.test'))
    expect((await leave('')).to).toBe(issuer('one.test'))
    expect((await leave('?client_id=events', 'yes')).to).toBe(`${issuer('one.test')}/signed-out?client=events`)
    // The page is only for whoever just signed out.
    expect((await next(go, new URL(`${end}/success`))).href).toBe(issuer('one.test'))

    await follow('one.test', go, `${issuer('one.test')}/auth/signin?page=/account`, `${issuer('one.test')}/account`)
    expect((await leave('?client_id=fg-id-account', 'yes')).to).toBe(`${issuer('one.test')}/signed-out`)
  })
})
