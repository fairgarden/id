import { GROUP_VERSION } from '@fairgarden/id/lib/api/group'
import * as api from '@fairgarden/id/lib/api/schemas'
import { startJoining, type Account } from './accounts.ts'
import { listGrants } from './adapter.ts'
import { defineRoute, type Route, type RouteContext } from './api-route.ts'
import type { Service } from './config.ts'
import { db } from './db.ts'
import { ApiError } from './errors.ts'
import { stillReleased } from './policy.ts'
import { isOursById } from './scopes.ts'
import { signedByMembers } from './service-token.ts'
import { standingOf } from './usernames.ts'

/**
 * Hearing that somebody started to join, from the service that keeps the
 * membership: nobody has a username before that, and this one can't know. It
 * asks for no username, and is not told why there is none: that is between
 * the person and this service. See `usernames.ts`.
 */

export const USERNAME_JWT_TYPE = 'fg-username+jwt'

/** Whether somebody shares their profile with a service, which has their username in it, and it is still given that. */
const sharesProfile = async ({ site, services }: RouteContext, service: Service, { id }: Account): Promise<boolean> => {
  const grant = (await listGrants(site.tenant, id)).find(({ clientId }) => clientId === service.id)
  if (!grant?.scope.split(' ').includes('profile')) return false
  const client = { id: service.id, name: service.name, ours: isOursById(site, services, service.id) }
  return (await stillReleased(site, { user: { name: id }, client, scopes: ['profile'] })).includes('profile')
}

export const createUsername = defineRoute({
  method: 'POST',
  path: 'usernames',
  verb: 'create',
  operationId: 'createUsername',
  summary: 'Say that somebody started to join, so that they get a username',
  description:
    `For the service whose \`membership\` claim says who is a member. Send a bearer JWT typed \`${USERNAME_JWT_TYPE}\`, signed with the key it signs in with: \`iss\` its client ID, \`aud\` this issuer, \`sub\` the account in \`spec.subject\`, and a \`jti\`, within two minutes. ` +
    'It is kept for good. A username that can’t be made yet is made once it can, without another word. Sent again, it answers the same and changes nothing.',
  security: 'service',
  body: api.UsernameCreate,
  responses: {
    200: { description: 'Kept, with their username where there is one that the service may know', schema: api.Username },
    401: { description: 'Not signed by that service, or sent before', schema: api.Status },
    403: { description: 'The token is for somebody else', schema: api.Status },
    404: { description: 'There is no such account', schema: api.Status },
  },
  async handle(context, { spec: { subject } }) {
    const { service, payload } = await signedByMembers(context, {
      type: USERNAME_JWT_TYPE,
      prefix: 'username',
      refusal: 'Only the service that keeps the membership says who is joining, with a token signed by its own key.',
    })
    // The body says nothing the signed token does not.
    if (payload.sub !== subject) throw new ApiError(403, 'Forbidden', 'This is not about whom its token says.')
    const account = await startJoining(await db(), context.site.tenant, subject)
    if (!account) throw new ApiError(404, 'NotFound', 'There is no such account.')
    const { username } = standingOf(account)
    const body: api.Username = {
      apiVersion: GROUP_VERSION,
      kind: 'Username',
      spec: { subject },
      status: username !== null && (await sharesProfile(context, service, account)) ? { username } : {},
    }
    return { status: 200, body }
  },
})

export const usernameRoutes: Route[] = [createUsername]
