import { API_GROUP, API_VERSION } from '@fairgarden/id/lib/api/group'
import { findAccount, type Account } from './accounts.ts'
import type { RouteContext } from './api-route.ts'
import type { Actor } from './checks.ts'
import { fetchMembership, type Membership } from './claims.ts'
import { ACCOUNT_CLIENT_ID } from './config.ts'
import { db } from './db.ts'
import { ApiError } from './errors.ts'
import { isStillTheirs } from './passing.ts'
import { authorize, mayDo, type AuthorizationInput, type DetailQuestion } from './policy.ts'
import { currentSigningKey } from './provider.ts'
import type { VerifiedDetail } from './schema.ts'

/** Who is asking something of the API, and what they may: of their own account, and of other people's details. */

export const sessionOf = async ({ oidc, provider }: Pick<RouteContext, 'oidc' | 'provider'>) => {
  const session = await provider.Session.get(provider.createContext(oidc.req, oidc.res))
  return session.accountId ? session : undefined
}

/**
 * Who is asking, and whether policy lets them. `owner` is whose object it
 * is, when the request names one.
 */
export const authorized = async (
  context: RouteContext,
  verb: AuthorizationInput['verb'],
  resource: string,
  {
    name,
    subresource,
    owner,
  }: {
    name?: string
    subresource?: string
    owner?: (account: Account) => Promise<string | undefined> | string | undefined
  } = {}
): Promise<{ account: Account; sessionUid: string }> => {
  const session = await sessionOf(context)
  const account = session ? await findAccount(await db(), context.site.tenant, session.accountId!) : undefined
  const decision = await authorize({
    tenant: context.site.tenant,
    user: { name: account?.id ?? null, authenticated: Boolean(account) },
    verb,
    resource: {
      group: API_GROUP,
      version: API_VERSION,
      resource,
      ...(subresource ? { subresource } : {}),
      ...(name ? { name } : {}),
      ...(owner && account ? { owner: await owner(account) } : {}),
    },
  })
  if (!account) throw new ApiError(401, 'Unauthorized', decision.reason ?? 'Sign in first.', { kind: 'Session' })
  if (!decision.allowed) throw new ApiError(403, 'Forbidden', decision.reason ?? 'Not allowed.')
  return { account, sessionUid: session!.uid }
}

const asked = new WeakMap<Request, Promise<Membership | undefined>>()
/** What whoever is signed in is to the organization, fetched once for a request, by this service as itself. */
export const membershipIn = ({ request, site, services }: RouteContext, { account }: Actor): Promise<Membership | undefined> => {
  const known = asked.get(request)
  if (known) return known
  const fetching = (async () =>
    fetchMembership({ site, services, subject: account.id, client: { id: ACCOUNT_CLIENT_ID, name: site.name }, signingJwk: await currentSigningKey(site) }))()
  asked.set(request, fetching)
  return fetching
}
/** Their roles, and nothing else of it. */
export const rolesIn = async (context: RouteContext, actor: Actor): Promise<string[] | undefined> => (await membershipIn(context, actor))?.roles

export type May = (act: Parameters<typeof mayDo>[1], detail: VerifiedDetail, purpose: DetailQuestion['purpose'], personAsked?: boolean) => Promise<boolean>

/** Whoever is signed in and what they may do: nothing before their own address is verified. Refused where nobody can say who has which role. */
export const checker = async (context: RouteContext, verb: Parameters<typeof authorized>[1], resource: string, options?: { name?: string; subresource?: string }): Promise<Actor & { may: May }> => {
  const actor = await authorized(context, verb, resource, options)
  if (!actor.account.emailVerified) return { ...actor, may: async () => false }
  const roles = await rolesIn(context, actor)
  if (!roles) throw new ApiError(503, 'ServiceUnavailable', 'Whether you may do this can’t be checked right now. Try again shortly.')
  return { ...actor, may: (act, detail, purpose, personAsked) => mayDo(context.site, act, { user: actor.account.id, roles, detail, purpose, personAsked }) }
}

/** Just before somebody is told of somebody else's: another service was asked meanwhile, and they may be out of their account by now. */
export const stillHere = async ({ account }: Actor): Promise<void> => {
  if (!(await isStillTheirs(await db(), account.tenant, account.id))) throw new ApiError(410, 'Gone', 'You were signed out. Sign in again.')
}
