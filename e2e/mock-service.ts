import { randomUUID } from 'node:crypto'
import http from 'node:http'
import { createRemoteJWKSet, decodeJwt, exportJWK, generateKeyPair, jwtVerify, SignJWT } from 'jose'
import * as client from 'openid-client'
import { receiveEvent, type ClaimValue } from '@fairgarden/policy/signals'

/**
 * Stands in for the services that sign in with the id service, so its
 * browser tests need nothing but itself. Three services on one server:
 *
 * - "Mock Service" (`mock`), an ordinary client, as FAPI 2.0 has them: `/login`
 *   signs in, `/` shows the claims it was given, `/userinfo` asks for them
 *   again with its access token, and `/logout` signs out. It signs in with the
 *   key it publishes at /auth/jwks. It is told what changes, as every service
 *   is: `/` shows that as well, and nobody in a session that is over.
 * - "Gate" (`gate`), the same one again, `/login?as=gate`, enrolled as being no use
 *   without the `training` scope.
 * - "Training" (`training`), which supplies the `training` scope's claims, answering the
 *   ClaimsReviews the id service sends to /training/api/v1alpha1/claimsreviews and
 *   recording them at /training/reviews.
 *
 * It is also the service that keeps the membership. `POST /invite` has the id
 * service of a site being set up invite somebody, and `POST /join` tells it
 * that somebody started to join; and "Members" (`members`), at /members, says
 * which roles somebody has, and since when they are a member, who is given
 * both by `POST /roles`. Of somebody whose status is `silent` neither it nor
 * "Training" answers.
 * `POST /hand-over` has it tell a site who held which position before that was
 * kept there.
 *
 * "Meetings" (`meetings`), at /meetings, keeps the meetings: `POST /elect` has it
 * tell the id service of a site what a meeting decided.
 *
 * And "Post Room" (`post`), at /post, delivers what the others have for people:
 * `POST /send` has it ask the id service how to reach somebody for one of them.
 *
 * Run with `node e2e/mock-service.ts`; Playwright starts it.
 */

const PORT = Number(process.env.MOCK_PORT ?? 3111)
const ID_URL = process.env.ID_URL ?? 'http://localhost:3110'
const BASE = `http://localhost:${PORT}`
const REDIRECT_URI = `${BASE}/auth/callback`

interface Session {
  idToken: string
  accessToken: string
  /** Proof of holding the key the access token was issued to. */
  DPoP: client.DPoPHandle
  claims: Record<string, unknown>
  userinfo: Record<string, unknown>
  /** Its access token is kept, to see whether that is still good for anything. */
  over?: boolean
}
const sessions = new Map<string, Session>()
const flows = new Map<string, { as: string; verifier: string; nonce: string }>()
const reviews: unknown[] = []
/** What the service that keeps the membership has somebody be, by their account. */
const memberships = new Map<string, { status: string; since: string; roles: string[] }>()

// Another each time it starts, as one it lost would be.
const KID = randomUUID()
const { privateKey, publicKey } = await generateKeyPair('ES256')

const configurations = new Map<string, Promise<client.Configuration>>()
const oidc = (as = 'mock') => {
  const known = configurations.get(as)
  if (known) return known
  const found = client
    .discovery(new URL(ID_URL), as, undefined, client.PrivateKeyJwt({ key: privateKey, kid: KID }), {
      execute: [client.allowInsecureRequests],
    })
    .catch((error: unknown) => {
      configurations.delete(as)
      throw error
    })
  configurations.set(as, found)
  return found
}

let jwks: ReturnType<typeof createRemoteJWKSet> | undefined
const idKeys = async () => (jwks ??= createRemoteJWKSet(new URL((await oidc()).serverMetadata().jwks_uri!)))
/** The id service that asks, as there is one for each site here: what it says it is, and its keys. */
const issuers = new Map<string, ReturnType<typeof createRemoteJWKSet>>()
const askerOf = (token: string) => {
  const issuer = String(decodeJwt(token).iss)
  if (!/^http:\/\/localhost:\d+$/.test(issuer)) throw new Error('Not one of these tests')
  if (!issuers.has(issuer)) issuers.set(issuer, createRemoteJWKSet(new URL(`${issuer}/oidc/jwks`)))
  return { issuer, keys: issuers.get(issuer)! }
}

const cookie = (req: http.IncomingMessage) =>
  /(?:^|;\s*)mock_sid=([^;]+)/.exec(req.headers.cookie ?? '')?.[1]

const escape = (value: string) => value.replace(/[&<>]/g, (char) => `&#${char.charCodeAt(0)};`)

const page = (res: http.ServerResponse, body: string) => {
  res.setHeader('content-type', 'text/html; charset=utf-8')
  res.end(`<!doctype html><html><head><title>Mock Service</title></head><body><h1>Mock Service</h1>${body}</body></html>`)
}

const redirect = (res: http.ServerResponse, location: string, headers: Record<string, string> = {}) => {
  res.writeHead(303, { location, ...headers })
  res.end()
}

const json = (res: http.ServerResponse, status: number, body: unknown) => {
  res.writeHead(status, { 'content-type': 'application/json' })
  res.end(JSON.stringify(body))
}

const readBody = async (req: http.IncomingMessage) => {
  let body = ''
  for await (const chunk of req) body += chunk
  return body
}

/** Ask something of an id service as another service does, the one that keeps the membership unless it says so: signed for that alone, and about `sub`. */
const askAs = async (to: string, resource: string, typ: string, sub: string, spec: unknown, { as = 'members', claims = {} }: { as?: string; claims?: Record<string, unknown> } = {}) => {
  const token = await new SignJWT(claims)
    .setProtectedHeader({ alg: 'ES256', kid: KID, typ })
    .setIssuer(as)
    .setAudience(to)
    .setSubject(sub)
    .setJti(randomUUID())
    .setIssuedAt()
    .setExpirationTime('60s')
    .sign(privateKey)
  return fetch(`${to}/api/v1alpha1/${resource}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
    body: JSON.stringify({ spec }),
  })
}

const routes: Record<string, (req: http.IncomingMessage, res: http.ServerResponse, url: URL) => Promise<void>> = {
  'GET /health': async (_req, res) => json(res, 200, { ok: true }),

  'GET /auth/jwks': async (_req, res) =>
    json(res, 200, { keys: [{ ...(await exportJWK(publicKey)), kid: KID, alg: 'ES256', use: 'sig' }] }),
  // The same key, as the service at /members publishes it.
  'GET /members/auth/jwks': async (req, res, url) => routes['GET /auth/jwks'](req, res, url),

  'GET /meetings/auth/jwks': async (req, res, url) => routes['GET /auth/jwks'](req, res, url),
  'GET /post/auth/jwks': async (req, res, url) => routes['GET /auth/jwks'](req, res, url),
  'GET /training/auth/jwks': async (req, res, url) => routes['GET /auth/jwks'](req, res, url),

  'GET /': async (req, res, url) => {
    const known = sessions.get(cookie(req) ?? '')
    const session = known?.over ? undefined : known
    const error = url.searchParams.get('error')
    page(
      res,
      [
        error ? `<p id="error">${escape(error)}</p>` : '',
        session
          ? `<p id="signed-in">Signed in</p>
             <pre id="claims">${escape(JSON.stringify(session.claims, null, 2))}</pre>
             <pre id="userinfo">${escape(JSON.stringify(session.userinfo, null, 2))}</pre>
             <a href="/logout">Sign out</a>`
          : '<p id="signed-out">Signed out</p><a href="/login">Sign in</a>',
      ].join('')
    )
  },

  'GET /login': async (_req, res, url) => {
    const as = url.searchParams.get('as') ?? 'mock'
    const configuration = await oidc(as)
    const verifier = client.randomPKCECodeVerifier()
    const state = client.randomState()
    const nonce = client.randomNonce()
    flows.set(state, { as, verifier, nonce })
    const extra = Object.fromEntries(
      ['prompt', 'login_hint'].flatMap((name) =>
        url.searchParams.has(name) ? [[name, url.searchParams.get(name)!]] : []
      )
    )
    const to = await client.buildAuthorizationUrlWithPAR(configuration, {
      redirect_uri: REDIRECT_URI,
      scope: url.searchParams.get('scope') ?? 'openid email profile',
      code_challenge: await client.calculatePKCECodeChallenge(verifier),
      code_challenge_method: 'S256',
      state,
      nonce,
      ...extra,
    })
    redirect(res, to.href)
  },

  'GET /auth/callback': async (_req, res, url) => {
    if (url.searchParams.has('error')) return redirect(res, `/?error=${url.searchParams.get('error')}`)
    const state = url.searchParams.get('state') ?? ''
    const flow = flows.get(state)
    flows.delete(state)
    if (!flow) return redirect(res, '/?error=unknown_state')
    const configuration = await oidc(flow.as)
    const DPoP = client.getDPoPHandle(configuration, await client.randomDPoPKeyPair('ES256'))
    const tokens = await client.authorizationCodeGrant(
      configuration,
      url,
      { pkceCodeVerifier: flow.verifier, expectedState: state, expectedNonce: flow.nonce },
      undefined,
      { DPoP }
    )
    const claims = tokens.claims()!
    const userinfo = await client.fetchUserInfo(configuration, tokens.access_token, claims.sub, { DPoP })
    const sid = randomUUID()
    sessions.set(sid, {
      idToken: tokens.id_token!,
      accessToken: tokens.access_token,
      DPoP,
      claims: { ...claims },
      userinfo: { ...userinfo },
    })
    redirect(res, '/', { 'set-cookie': `mock_sid=${sid}; Path=/; HttpOnly; SameSite=Lax` })
  },

  'GET /userinfo': async (req, res) => {
    const session = sessions.get(cookie(req) ?? '')
    if (!session) return json(res, 401, { error: 'not signed in here' })
    const { DPoP, accessToken } = session
    const ask = async (): Promise<Response> => {
      try {
        return await client.fetchProtectedResource(await oidc(), accessToken, new URL(`${ID_URL}/oidc/me`), 'GET', null, undefined, { DPoP })
      } catch (error) {
        // Thrown for a token that is no good any more; the answer is in it.
        if (error instanceof client.WWWAuthenticateChallengeError) return error.response
        throw error
      }
    }
    const answer = await ask()
    json(res, 200, { status: answer.status, body: await answer.json().catch(() => null) })
  },

  'POST /api/v1alpha1/securityevents': async (req, res) => {
    const request = new Request(`${BASE}${req.url}`, { method: 'POST', headers: { 'content-type': req.headers['content-type'] ?? '' }, body: await readBody(req) })
    const of = (sub: string) => [...sessions.values()].filter(({ claims }) => claims.sub === sub)
    const { status } = await receiveEvent(request, {
      audience: BASE,
      subjects: ID_URL,
      id: {
        jwks: `${ID_URL}/oidc/jwks`,
        endSessions: async ({ sub, before }) => {
          for (const session of of(sub)) session.over ||= Number(session.claims.iat) * 1000 < before.getTime()
        },
        endSignIn: async ({ sub, sid }) => {
          for (const session of of(sub)) session.over ||= session.claims.sid === sid
        },
        changeClaims: async ({ sub, newerThan }) => {
          for (const session of of(sub)) Object.assign(session.claims, newerThan(() => undefined) satisfies Partial<Record<string, ClaimValue>>)
        },
      },
    })
    res.writeHead(status).end()
  },

  'GET /logout': async (req, res) => {
    const sid = cookie(req) ?? ''
    const session = sessions.get(sid)
    sessions.delete(sid)
    const url = client.buildEndSessionUrl(await oidc(), {
      post_logout_redirect_uri: BASE,
      ...(session ? { id_token_hint: session.idToken } : {}),
    })
    redirect(res, url.href, { 'set-cookie': 'mock_sid=; Path=/; Max-Age=0' })
  },

  // As the site's own services sign out: with no page of theirs to come back to, so that the id service has the last word.
  'GET /leave': async (req, res) => {
    const sid = cookie(req) ?? ''
    const session = sessions.get(sid)
    sessions.delete(sid)
    const url = client.buildEndSessionUrl(await oidc(), session ? { id_token_hint: session.idToken } : {})
    redirect(res, url.href, { 'set-cookie': 'mock_sid=; Path=/; Max-Age=0' })
  },

  'POST /training/api/v1alpha1/claimsreviews': async (req, res) => {
    const token = /^Bearer (.+)$/.exec(req.headers.authorization ?? '')?.[1]
    let payload
    try {
      ;({ payload } = await jwtVerify(token ?? '', await idKeys(), {
        issuer: ID_URL,
        audience: 'training',
        typ: 'fg-claims-review+jwt',
      }))
    } catch {
      return json(res, 401, { kind: 'Status', code: 401 })
    }
    const review = JSON.parse(await readBody(req))
    if (review.request.uid !== payload.jti || review.request.subject !== payload.sub) {
      return json(res, 403, { kind: 'Status', code: 403 })
    }
    reviews.push(review.request)
    if (memberships.get(review.request.subject)?.status === 'silent') return json(res, 500, { kind: 'Status', code: 500 })
    json(res, 200, {
      apiVersion: review.apiVersion,
      kind: 'ClaimsReview',
      response: {
        uid: review.request.uid,
        claims: { training: { level: 'gold', since: '2020-01-01' } },
        reasons: { 'training.score': 'Scores stay with whoever taught them.' },
      },
    })
  },

  'POST /roles': async (req, res) => {
    const { subject, status = 'active', since = '2019-03-04T12:00:00.000Z', roles, ...more } = JSON.parse(await readBody(req)) as { subject: string; status?: string; since?: string; roles: string[] }
    memberships.set(subject, { status, since, roles, ...more })
    json(res, 200, { ok: true })
  },

  'POST /members/api/v1alpha1/claimsreviews': async (req, res) => {
    const token = /^Bearer (.+)$/.exec(req.headers.authorization ?? '')?.[1]
    const { request, apiVersion } = JSON.parse(await readBody(req)) as { request: { uid: string; subject: string }; apiVersion: string }
    const payload = await (async () => {
      const { issuer, keys } = askerOf(token ?? '')
      return (await jwtVerify(token ?? '', keys, { issuer, audience: 'members', typ: 'fg-claims-review+jwt' })).payload
    })().catch(() => undefined)
    if (payload?.sub !== request.subject || payload.jti !== request.uid) return json(res, 403, { kind: 'Status', code: 403 })
    const membership = memberships.get(request.subject)
    if (membership?.status === 'silent') return json(res, 500, { kind: 'Status', code: 500 })
    json(res, 200, { apiVersion, kind: 'ClaimsReview', response: { uid: request.uid, claims: membership ? { membership } : {} } })
  },

  'POST /invite': async (req, res) => {
    const { to, ...spec } = JSON.parse(await readBody(req)) as { to: string; email: string; locale?: string; url?: string }
    const answer = await askAs(to, 'invitations', 'fg-invitation+jwt', spec.email, { url: BASE, ...spec })
    json(res, answer.status, await answer.json())
  },

  'POST /hand-over': async (req, res) => {
    const { to, positions } = JSON.parse(await readBody(req)) as { to: string; positions: unknown[] }
    const answer = await askAs(to, 'foundingpositions', 'fg-founding+jwt', 'members', { positions })
    json(res, answer.status, await answer.json())
  },

  'POST /elect': async (req, res) => {
    const { to, ...spec } = JSON.parse(await readBody(req)) as { to: string; uid: string }
    const answer = await askAs(to, 'electionresults', 'fg-election+jwt', spec.uid, spec, { as: 'meetings' })
    json(res, answer.status, await answer.json())
  },

  'POST /join': async (req, res) => {
    const { subject } = JSON.parse(await readBody(req)) as { subject: string }
    const answer = await askAs(ID_URL, 'usernames', 'fg-username+jwt', subject, { subject })
    json(res, answer.status, await answer.json())
  },

  'POST /send': async (req, res) => {
    const spec = JSON.parse(await readBody(req)) as { account: string; method: string; service: string }
    const { account, method, service } = spec
    // What the service that writes to them signed itself, which the one that delivers only passes on.
    const proof = await new SignJWT()
      .setProtectedHeader({ alg: 'ES256', kid: KID, typ: 'fg-recipient+jwt' })
      .setIssuer(`${BASE}/${service}`)
      .setAudience(ID_URL)
      .setSubject(account)
      .setJti(randomUUID())
      .setIssuedAt()
      .setExpirationTime('60d')
      .sign(privateKey)
    const answer = await askAs(ID_URL, 'contactreviews', 'fg-contact-review+jwt', account, { account, method, proof }, { as: 'post', claims: { method } })
    json(res, answer.status, await answer.json())
  },

  'GET /training/reviews': async (_req, res, url) => {
    const subject = url.searchParams.get('subject')
    json(res, 200, reviews.filter((review) => !subject || (review as { subject: string }).subject === subject))
  },
}

http
  .createServer(async (req, res) => {
    const url = new URL(req.url ?? '/', BASE)
    const route = routes[`${req.method} ${url.pathname}`]
    if (!route) return json(res, 404, { error: 'not found' })
    try {
      await route(req, res, url)
    } catch (error) {
      console.error('[mock-service]', error)
      json(res, 500, { error: String(error) })
    }
  })
  .listen(PORT, () => console.info(`[mock-service] on ${BASE}, signing in with ${ID_URL}`))
