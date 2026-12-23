import { createRemoteJWKSet, jwtVerify, type JWTPayload } from 'jose'
import { GROUP_VERSION } from '@fairgarden/id/lib/api/group'
import * as api from '@fairgarden/id/lib/api/schemas'
import { LANGUAGE_TAGS, type LanguageTag } from '@fairgarden/id/lib/languages'
import { normalizeEmail } from './accounts.ts'
import { defineRoute, type Route } from './api-route.ts'
import type { Service } from './config.ts'
import { db } from './db.ts'
import { EmailNotConfigured, invitationEmail, sendEmail } from './email.ts'
import { ApiError, invalid } from './errors.ts'
import { membersServiceOf, setUp, standingOf } from './organization.ts'
import { replays } from './schema.ts'
import { siteIn, type Site } from './site.ts'

/**
 * Inviting somebody to have an account, for the service that keeps the
 * membership: it says who, and this one, which is how people are written to,
 * writes. The service signs each request with the key it signs in with, as
 * this one signs what it asks of a service (`claims.ts`), and one is good
 * once.
 *
 * The first one says that whoever opened the site is done setting it up, so
 * anybody can have an account from then on: see `organization.ts`.
 */

export const INVITATION_JWT_TYPE = 'fg-invitation+jwt'

const keys = new Map<string, ReturnType<typeof createRemoteJWKSet>>()
const keysOf = ({ jwksUri }: Service) => {
  if (!keys.has(jwksUri)) keys.set(jwksUri, createRemoteJWKSet(new URL(jwksUri)))
  return keys.get(jwksUri)!
}

/** What the request is signed with, once it is the service's own and has not been used. */
const signedBy = async (request: Request, site: Site, service: Service | undefined): Promise<JWTPayload> => {
  const token = /^Bearer (\S+)$/i.exec(request.headers.get('authorization') ?? '')?.[1]
  const unauthorized = new ApiError(401, 'Unauthorized', 'Only the service that keeps the membership invites people, with a token signed by its own key.')
  if (!token || !service) throw unauthorized
  let payload: JWTPayload
  try {
    ;({ payload } = await jwtVerify(token, keysOf(service), { issuer: service.id, audience: site.issuer, typ: INVITATION_JWT_TYPE, maxTokenAge: '2m', requiredClaims: ['jti', 'sub', 'exp'] }))
  } catch {
    throw unauthorized
  }
  const [first] = await (await db())
    .insert(replays)
    .values({ tenant: site.tenant, id: `invitation:${payload.jti}`, issuer: service.id, issuedAt: new Date(payload.iat! * 1000), expiresAt: new Date(payload.exp! * 1000) })
    .onConflictDoNothing()
    .returning({ id: replays.id })
  if (!first) throw unauthorized
  return payload
}

/** Whether a link goes to the service itself, which is all it can invite anybody to. */
const isIts = ({ url }: Service, link: string): boolean => {
  if (!url || !URL.canParse(link)) return false
  const [there, own] = [new URL(link), new URL(url)]
  const base = own.pathname.replace(/\/+$/, '')
  return there.origin === own.origin && (there.pathname === base || there.pathname.startsWith(`${base}/`))
}

export const createInvitation = defineRoute({
  method: 'POST',
  path: 'invitations',
  verb: 'create',
  operationId: 'createInvitation',
  summary: 'Invite somebody to have an account',
  description:
    `For the service whose \`membership\` claim says who is a member. Send a bearer JWT typed \`${INVITATION_JWT_TYPE}\`, signed with the key it signs in with: \`iss\` its client ID, \`aud\` this issuer, \`sub\` the address in \`spec.email\`, and a \`jti\`, within two minutes. ` +
    'The first one says that whoever opened this site is done setting it up, and anybody can have an account from then on.',
  security: 'service',
  body: api.InvitationCreate,
  responses: {
    201: { description: 'Sent', schema: api.Invitation },
    401: { description: 'Not signed by that service, or sent before', schema: api.Status },
    409: { description: 'Nobody has opened this site yet', schema: api.Status },
  },
  async handle({ request, site, services }, { spec }) {
    const service = membersServiceOf(services)
    const { sub } = await signedBy(request, site, service)
    const email = normalizeEmail(spec.email)
    if (!email) throw invalid('spec.email', 'That is not an email address.')
    // The body says nothing the signed token does not.
    if (sub !== spec.email) throw new ApiError(403, 'Forbidden', 'The invitation is not for whom its token says.')
    if (!isIts(service!, spec.url)) throw invalid('spec.url', 'An invitation goes to the service that sends it.')
    const database = await db()
    if ((await standingOf(database, site.tenant)).stage === 'Unopened') throw new ApiError(409, 'Conflict', 'Nobody has an account on this site yet, so nobody can invite anyone to one.')

    const locale = LANGUAGE_TAGS.find((tag) => tag === spec.locale) as LanguageTag | undefined
    const named = siteIn(site, locale)
    try {
      await sendEmail(named, await invitationEmail(named, { to: email, link: spec.url, locale }))
    } catch (error) {
      if (error instanceof EmailNotConfigured) throw new ApiError(503, 'ServiceUnavailable', error.message)
      throw error
    }
    await setUp(database, site.tenant)
    const body: api.Invitation = {
      apiVersion: GROUP_VERSION,
      kind: 'Invitation',
      metadata: { creationTimestamp: new Date().toISOString() },
      spec: { email, url: spec.url, ...(locale ? { locale } : {}) },
    }
    return { status: 201, body }
  },
})

export const invitationRoutes: Route[] = [createInvitation]
