import { randomUUID } from 'node:crypto'
import { importJWK, SignJWT, type CryptoKey, type KeyObject } from 'jose'
import { GROUP_VERSION } from '@fairgarden/id/lib/api/group'
import type { ClaimsReview } from '@fairgarden/id/lib/api/schemas'
import { suppliedBy, type JsonWebKeyWithKid, type Service } from './config.ts'
import { withoutValues } from './log.ts'
import { rolesWith } from './position-titles.ts'
import type { Position } from './positions.ts'
import { MEMBERSHIP } from './scopes.ts'
import type { Site } from './site.ts'

/**
 * Claims that another service keeps, fetched when they are released.
 *
 * A service enrolled with `FG_ID_SERVICE_<NAME>_CLAIMS` owns some scopes; the
 * members service owns `membership`, say. When a person lets a third service
 * — events, perhaps — have that scope, this sends the owner a `ClaimsReview`
 * webhook, much as Kubernetes sends an AdmissionReview, and passes on what it
 * answers. Nothing is copied here, so the owner stays the only source.
 *
 * One thing is added on the way: the positions somebody holds are kept here
 * (`positions.ts`), and are said among the roles in their `membership`.
 *
 * The request carries a bearer JWT signed with this service's current token
 * key, typed `fg-claims-review+jwt` so it can never pass for an ID token.
 * The owner checks it against the JWKS in this service's discovery document,
 * and checks `jti` and `sub` against the body.
 */

export const CLAIMS_REVIEW_JWT_TYPE = 'fg-claims-review+jwt'
const TIMEOUT_MS = 3_000

const imported = new Map<string, Promise<CryptoKey | KeyObject | Uint8Array>>()
const signingKey = (jwk: JsonWebKeyWithKid) => {
  if (!imported.has(jwk.kid)) imported.set(jwk.kid, importJWK(jwk, jwk.alg ?? 'ES256'))
  return imported.get(jwk.kid)!
}

export interface ClaimsRequest {
  /** The site the person is signing in on, whose issuer signs the request. */
  site: Site
  /** Its services: the ones that may be asked. */
  services: Service[]
  subject: string
  client: { id: string; name: string }
  scopes: Set<string>
  purpose: 'Release' | 'Preview'
  /** The key tokens are signed with right now. */
  signingJwk: JsonWebKeyWithKid
}

export interface DelegatedClaims {
  claims: Record<string, unknown>
  /** What each service withheld, and why, keyed by what it withheld. */
  reasons: Record<string, string>
  /** The scopes whose service did not answer. What it has is not known then, which is another thing than that it has nothing. */
  unanswered: string[]
}

const NONE: DelegatedClaims = { claims: {}, reasons: {}, unanswered: [] }

/** Ask one service, and fail where it does not answer. */
const review = async (
  service: Service,
  scopes: string[],
  { site, subject, client, purpose, signingJwk }: ClaimsRequest
): Promise<DelegatedClaims> => {
  const claims = [...new Set(scopes.flatMap((scope) => suppliedBy(service)[scope] ?? []))]
  const uid = randomUUID()
  const body: ClaimsReview = {
    apiVersion: GROUP_VERSION,
    kind: 'ClaimsReview',
    request: { uid, purpose, subject, client, scopes, claims },
  }
  const token = await new SignJWT({ scope: scopes.join(' ') })
    .setProtectedHeader({
      alg: signingJwk.alg ?? 'ES256',
      kid: signingJwk.kid,
      typ: CLAIMS_REVIEW_JWT_TYPE,
    })
    .setIssuer(site.issuer)
    .setAudience(service.id)
    .setSubject(subject)
    .setJti(uid)
    .setIssuedAt()
    .setExpirationTime('60s')
    .sign(await signingKey(signingJwk))

  const response = await fetch(service.claimsEndpoint!, {
    method: 'POST',
    headers: {
      accept: 'application/json',
      'content-type': 'application/json',
      authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  })
  if (!response.ok) throw new Error(`${service.claimsEndpoint} answered ${response.status}`)
  const answer = (await response.json()) as ClaimsReview
  const said: unknown = answer.response?.claims
  // Claims that are none at all are no answer either: it would look as if there were nothing.
  if (answer.kind !== 'ClaimsReview' || answer.response?.uid !== uid || typeof said !== 'object' || said === null || Array.isArray(said)) {
    throw new Error(`${service.claimsEndpoint} did not answer the ClaimsReview it was sent`)
  }
  return {
    // Only what those scopes carry, whatever else came back.
    claims: Object.fromEntries(
      Object.entries(answer.response.claims).filter(([name]) => claims.includes(name))
    ),
    reasons: answer.response.reasons ?? {},
    unanswered: [],
  }
}

/** Say that a service did not answer. Its being down should not stop people signing in elsewhere: what it was asked for is left out instead. */
const unavailable = (service: Service) => (error: unknown) => {
  console.warn(`[id] claims from ${service.name} unavailable:`, withoutValues(error).message)
  return undefined
}

/** Ask each service that owns one of these scopes for its claims. */
export const fetchDelegatedClaims = async (request: ClaimsRequest): Promise<DelegatedClaims> => {
  const answers = await Promise.all(
    request.services.map((service) => {
      const scopes = Object.keys(suppliedBy(service)).filter((scope) => request.scopes.has(scope))
      return scopes.length > 0 && service.claimsEndpoint
        ? review(service, scopes, request).catch(unavailable(service)).then((answer) => answer ?? { ...NONE, unanswered: scopes })
        : Promise.resolve(NONE)
    })
  )
  const claims: Record<string, unknown> = Object.assign({}, ...answers.map((answer) => answer.claims))
  const membership = claims[MEMBERSHIP]
  if (typeof membership === 'object' && membership !== null) {
    const { status, roles } = membershipIn(membership)
    claims[MEMBERSHIP] = { ...membership, roles: await rolesWith(request.site, request.subject, { status, roles }) }
  }
  return {
    claims,
    reasons: Object.assign({}, ...answers.map((answer) => answer.reasons)),
    unanswered: answers.flatMap((answer) => answer.unanswered),
  }
}

/** What the service that keeps the membership says of somebody: nothing, for somebody it does not know. */
export interface Membership {
  status: string | null
  since: Date | null
  roles: string[]
}

const membershipIn = (claim: unknown): Membership => {
  const { status, since, roles } = (claim ?? {}) as { [Said in keyof Membership]?: unknown }
  const from = typeof since === 'string' ? new Date(since) : null
  return {
    status: typeof status === 'string' ? status : null,
    since: from && !Number.isNaN(from.getTime()) ? from : null,
    roles: Array.isArray(roles) ? roles.filter((role) => typeof role === 'string') : [],
  }
}

/**
 * Somebody's membership in the organization, as the service that keeps it has
 * it, with the positions they hold among their roles. Undefined where no
 * service here does, or it cannot be reached: then nobody can say who is a
 * member, and nobody is taken to be one, or to have any role. `supposed` is
 * what positions they are to hold for that, in place of those they do.
 */
export const fetchMembership = async (request: Omit<ClaimsRequest, 'scopes' | 'purpose'>, supposed?: readonly Position[]): Promise<Membership | undefined> => {
  const service = request.services.find((one) => Object.hasOwn(suppliedBy(one), MEMBERSHIP))
  if (!service?.claimsEndpoint) return undefined
  const answer = await review(service, [MEMBERSHIP], { ...request, scopes: new Set([MEMBERSHIP]), purpose: 'Release' }).catch(unavailable(service))
  if (!answer) return undefined
  const membership = membershipIn(answer.claims[MEMBERSHIP])
  return { ...membership, roles: await rolesWith(request.site, request.subject, membership, supposed) }
}

/** The roles somebody has in the organization, and nothing else of it. */
export const fetchRoles = async (request: Omit<ClaimsRequest, 'scopes' | 'purpose'>): Promise<string[] | undefined> => (await fetchMembership(request))?.roles
