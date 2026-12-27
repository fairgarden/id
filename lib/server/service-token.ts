import { createRemoteJWKSet, jwtVerify, type JWTPayload } from 'jose'
import type { Service } from './config.ts'
import { db } from './db.ts'
import { ApiError } from './errors.ts'
import { membersServiceOf } from './organization.ts'
import { replays } from './schema.ts'
import type { Site } from './site.ts'

/**
 * How the service that keeps the membership says who it is, where it asks
 * something of this one: with a token for that one request, signed by the key
 * it signs in with, as this one signs what it asks of a service (`claims.ts`).
 * Each is good once.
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

/** That service, and what its token says, once that is its own and has not been used. */
export const signedByMembers = async (
  { request, site, services }: { request: Request; site: Site; services: Service[] },
  { type, prefix, refusal }: Asked
): Promise<{ service: Service; payload: JWTPayload }> => {
  const service = membersServiceOf(services)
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
