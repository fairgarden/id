import { createLocalJWKSet, createRemoteJWKSet, decodeJwt, errors, jwtVerify, type JWTPayload } from 'jose'
import type { Service } from './config.ts'
import { db } from './db.ts'
import { ApiError } from './errors.ts'
import { membersServiceOf } from './organization.ts'
import { publicSigningKeys } from './provider.ts'
import { replays } from './schema.ts'
import { deliveryUrl, type Site } from './site.ts'

/**
 * How the service that keeps the membership, or the one that delivers email
 * and letters, says who it is, where it asks something of this one: with a
 * token for that one request, signed by the key it signs in with, as this one
 * signs what it asks of a service (`claims.ts`). Each is good once.
 *
 * And how any of them says that it writes to somebody, for the one that delivers
 * to show: see `writerOf`.
 */

/** How many seconds another service's clock may be ahead of this one's, or behind it. */
const CLOCKS_APART = 5

const keys = new Map<string, ReturnType<typeof createRemoteJWKSet>>()
const keysOf = ({ jwksUri }: Service) => {
  if (!keys.has(jwksUri)) keys.set(jwksUri, createRemoteJWKSet(new URL(jwksUri)))
  return keys.get(jwksUri)!
}

interface Asked {
  /** What it asks, which the header of its token says, so that one is good for nothing else. */
  type: string
  /** What its token is kept under once it was used. */
  prefix: string
  /** What anybody else is told. */
  refusal: string
}

interface Asking {
  request: Request
  site: Site
  services: Service[]
}

/** The service that asked, and what its token says, once that is its own and has not been used. */
const signedBy = async (service: Service | undefined, { request, site }: Asking, { type, prefix, refusal }: Asked): Promise<{ service: Service; payload: JWTPayload }> => {
  const token = /^Bearer (\S+)$/i.exec(request.headers.get('authorization') ?? '')?.[1]
  const unauthorized = new ApiError(401, 'Unauthorized', refusal)
  if (!token || !service) throw unauthorized
  let payload: JWTPayload
  try {
    ;({ payload } = await jwtVerify(token, keysOf(service), { issuer: service.id, audience: site.issuer, typ: type, maxTokenAge: '2m', clockTolerance: CLOCKS_APART, requiredClaims: ['jti', 'sub', 'exp'] }))
  } catch {
    throw unauthorized
  }
  // For as long as it would be taken, which is that much longer than it says.
  const expiresAt = new Date((payload.exp! + CLOCKS_APART) * 1000)
  const [first] = await (await db())
    .insert(replays)
    .values({ tenant: site.tenant, id: `${prefix}:${payload.jti}`, issuer: service.id, issuedAt: new Date(payload.iat! * 1000), expiresAt })
    .onConflictDoNothing()
    .returning({ id: replays.id })
  if (!first) throw unauthorized
  return { service, payload }
}

export const signedByMembers = (asking: Asking, asked: Asked) => signedBy(membersServiceOf(asking.services), asking, asked)

/** The service that delivers email and letters: whichever signs in from where that is. By its URL and not by what it is called, as any service can be called that. */
export const deliveryServiceOf = (site: Site, services: readonly Service[]): Service | undefined => {
  const url = deliveryUrl(site)
  return url === undefined ? undefined : services.find((service) => service.url === url)
}

export const signedByDelivery = (asking: Asking, asked: Asked) => signedBy(deliveryServiceOf(asking.site, asking.services), asking, asked)

/** What a service signs that it writes to somebody: good for nothing else it signs. */
export const WRITER_JWT_TYPE = 'fg-recipient+jwt'
/** How long one may be good for, in days: a notice may wait a month for a digest, and a letter may come back. */
export const WRITER_DAYS = 60
/** What this service is called where it is the one that writes, which none that signs in can be. */
export const THIS_SERVICE = 'id'

/**
 * Which service writes to somebody, by what it signed itself: its client ID, or
 * `THIS_SERVICE`. The one that delivers only passes that on, so nobody has to
 * take its word for whose letter it is; and what it signs itself is no such
 * proof, or it could look up anybody by its own.
 */
export const writerOf = async (site: Site, services: readonly Service[], { account, proof }: { account: string; proof: string }): Promise<string> => {
  const refused = new ApiError(403, 'Forbidden', 'No service of this site has signed that it writes to them, or not lately.')
  let issuer: string | undefined
  try {
    issuer = decodeJwt(proof).iss
  } catch {
    throw refused
  }
  const isOwn = issuer === site.issuer
  const service = isOwn ? undefined : services.find(({ url }) => url !== undefined && url === issuer)
  if (issuer === undefined || (!isOwn && (!service || service.id === deliveryServiceOf(site, services)?.id))) throw refused
  const asked = { issuer, audience: site.issuer, subject: account, typ: WRITER_JWT_TYPE, maxTokenAge: `${WRITER_DAYS}d`, clockTolerance: CLOCKS_APART, requiredClaims: ['exp', 'jti'] }
  let payload: JWTPayload
  try {
    ;({ payload } = service ? await jwtVerify(proof, keysOf(service), asked) : await jwtVerify(proof, createLocalJWKSet(await publicSigningKeys(site)), asked))
  } catch (error) {
    // A service that is down for a moment has shown nothing either way, and is asked again.
    const isAway = !(error instanceof errors.JOSEError) || error instanceof errors.JWKSTimeout || error.code === 'ERR_JOSE_GENERIC'
    throw isAway ? new ApiError(503, 'ServiceUnavailable', 'The keys of the service that writes to them could not be read. Ask again.') : refused
  }
  if (payload.exp! - payload.iat! > WRITER_DAYS * 24 * 60 * 60) throw refused
  return service?.id ?? THIS_SERVICE
}
