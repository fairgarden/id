import type { RegistrationResponseJSON } from '@simplewebauthn/server'
import { and, desc, eq, like, or, sql } from 'drizzle-orm'
import type { DecisionLogRow } from '@fairgarden/policy/drizzle'
import { GROUP_VERSION } from '@fairgarden/id/lib/api/group'
import * as api from '@fairgarden/id/lib/api/schemas'
import type { Logo } from '@fairgarden/id/lib/brand'
import { displayNameOf, nameFrom } from '@fairgarden/id/lib/display-name'
import { accountSignInUrl, pageUrl } from '@fairgarden/id/lib/pages'
import { listGrants as grantsOf, revokeGrant, signOutEverywhere } from './adapter.ts'
import {
  agreeToUsername,
  deletePasskey as removePasskey,
  findAccount,
  listPasskeys as passkeysOf,
  normalizeEmail,
  renamePasskey,
  withUsername,
  type Account,
} from './accounts.ts'
import {
  list,
  patchAccount as applyAccountPatch,
  success,
  toApiAccount,
  toApiPasskey,
  toApiVerified,
  toIssuer,
} from './api-resources.ts'
import { authorized, sessionOf } from './api-access.ts'
import { toApiLogo } from './api-brand.ts'
import { defineRoute, type Route, type RouteContext } from './api-route.ts'
import { serviceLogos } from './brand.ts'
import { clientNameIn } from './clients.ts'
import { ACCOUNT_CLIENT_ID, type Service } from './config.ts'
import { db, type Transaction } from './db.ts'
import { ApiError, invalid } from './errors.ts'
import { membersServiceOf } from './organization.ts'
import { isStillTheirs } from './passing.ts'
import { registrationOptions, verifyRegistration, worksHere } from './passkeys.ts'
import type { AuthorizationInput, ReleaseInput } from './policy.ts'
import { chosenLocale, forgetGender, rememberAccount } from './remember.ts'
import { mockMessages, policyDecisions } from './schema.ts'
import { isOursById, scopeInfo as scopeOf } from './scopes.ts'
import { finishEmailVerification, startEmailVerification } from './sign-in.ts'
import { standing } from './standing.ts'
import { emailFor, type Site } from './site.ts'
import { countTry, MOST_TRIES, standingOf, waitsUntil } from './usernames.ts'

/**
 * What a signed-in person can see and change about themselves, through the
 * session this service keeps in its own cookie. Every request is put to
 * policy first, and reaches the rows of the site it was made on alone.
 */

/** `me` names whoever is signed in. */
const accountName = (name: string, account: Account) => (name === 'me' ? account.id : name)

const signOutUrl = ({ issuer }: Site) => {
  // No page to go on to: those of the account would only ask them to sign in again.
  return `${issuer}/oidc/session/end?${new URLSearchParams({ client_id: ACCOUNT_CLIENT_ID })}`
}

const toApiGrant = async (
  context: RouteContext,
  grant: Awaited<ReturnType<typeof grantsOf>>[number],
  logo: Logo | null
): Promise<api.Grant> => {
  const { provider, services, site } = context
  const client = await provider.Client.find(grant.clientId)
  const scopes = (value: string) => value.split(' ').filter(Boolean)
  return {
    apiVersion: GROUP_VERSION,
    kind: 'Grant',
    metadata: {
      name: grant.id,
      creationTimestamp: grant.issuedAt ? new Date(grant.issuedAt * 1000).toISOString() : undefined,
    },
    spec: {
      clientId: grant.clientId,
      scopes: scopes(grant.scope),
      rejectedScopes: scopes(grant.rejectedScope),
    },
    status: {
      client: {
        id: grant.clientId,
        name: clientNameIn(context, grant.clientId),
        uri: client?.clientUri ?? null,
        ours: isOursById(site, services, grant.clientId),
        logo: logo && toApiLogo(site, logo),
      },
      shared: scopes(grant.scope).map((name) => ({ name, title: scopeOf(services, name).title })),
    },
  }
}

export const readSession = defineRoute({
  method: 'GET',
  path: 'sessions/{name}',
  verb: 'get',
  operationId: 'readSession',
  summary: 'Find out who is signed in',
  description: '`current` is the only session. Never fails for want of one.',
  security: 'session',
  responses: { 200: { description: 'The session', schema: api.Session } },
  async handle(context) {
    if (context.params.name !== 'current') {
      throw new ApiError(404, 'NotFound', 'The only session is `current`.')
    }
    const { site } = context
    const session = await sessionOf(context)
    const database = await db()
    const account = session ? await findAccount(database, site.tenant, session.accountId!) : undefined
    const passkeys = account ? await passkeysOf(database, site.tenant, account.id) : []
    const body: api.Session = {
      apiVersion: GROUP_VERSION,
      kind: 'Session',
      metadata: { name: 'current' },
      status: {
        authenticated: Boolean(account),
        account: account
          ? {
              name: account.id,
              email: account.email,
              emailVerified: account.emailVerified,
              displayName: displayNameOf(account),
              ...toApiVerified(account),
              passkeys: passkeys.filter((passkey) => worksHere(site, passkey)).length,
              passkeysElsewhere: passkeys.filter((passkey) => !worksHere(site, passkey)).length,
            }
          : null,
        issuer: toIssuer(site, context.locale),
        signInUrl: accountSignInUrl(site.issuer),
        signOutUrl: account ? signOutUrl(site) : null,
        homeUrl: (account && membersServiceOf(context.services)?.url) ?? null,
      },
    }
    return { status: 200, body }
  },
})

/** Kubernetes' way to say all of them but the one that asks. */
const BUT_THIS_ONE = 'metadata.name!=current'

export const deleteSessions = defineRoute({
  method: 'DELETE',
  path: 'sessions',
  verb: 'deletecollection',
  operationId: 'deleteSessions',
  summary: 'Sign out everywhere',
  description:
    'Of this service in every browser. Each service they share something with is told that their sessions there are over, and no code or token it was given is good any more. What it may know of them stays as it is. ' +
    '`?fieldSelector=metadata.name!=current` leaves the session that asks.',
  security: 'session',
  responses: { 200: { description: 'Signed out', schema: api.Status } },
  async handle(context) {
    const { site, request } = context
    const selector = new URL(request.url).searchParams.get('fieldSelector')
    if (selector && selector !== BUT_THIS_ONE) throw new ApiError(400, 'BadRequest', `The only selector for sessions is ${BUT_THIS_ONE}.`)
    const { account, sessionUid } = await authorized(context, 'deletecollection', 'sessions', { owner: (me) => me.id })
    const but = selector ? sessionUid : undefined
    await standing(await db(), account, { type: 'Session', uid: sessionUid }, (tx) => signOutEverywhere(tx, site.tenant, account.id, { but }))
    return { status: 200, body: success('Signed out everywhere.', { kind: 'sessions' }), ...(but ? {} : { cookies: forgetGender(site) }) }
  },
})

export const readAccount = defineRoute({
  method: 'GET',
  path: 'accounts/{name}',
  verb: 'get',
  operationId: 'readAccount',
  summary: 'Read an account',
  description: '`me` is whoever is signed in.',
  security: 'session',
  responses: { 200: { description: 'The account', schema: api.Account } },
  async handle(context) {
    const { account } = await authorized(context, 'get', 'accounts', {
      name: context.params.name,
      owner: (me) => accountName(context.params.name, me),
    })
    return { status: 200, body: toApiAccount(await withUsername(await db(), account)) }
  },
})

export const patchAccount = defineRoute({
  method: 'PATCH',
  path: 'accounts/{name}',
  verb: 'patch',
  operationId: 'patchAccount',
  summary: 'Change an account',
  description:
    'A JSON merge patch of `spec`. Send `metadata.resourceVersion` to refuse overwriting a newer change.',
  security: 'session',
  body: api.AccountPatch,
  contentTypes: ['application/merge-patch+json', 'application/json'],
  responses: {
    200: { description: 'The account', schema: api.Account },
    409: { description: 'Changed since it was read; or a detail in it is locked, which the causes name with the reason `DetailLocked`: ask for that change with a `DetailRequest`', schema: api.Status },
  },
  async handle(context, body) {
    const { account, sessionUid } = await authorized(context, 'patch', 'accounts', {
      name: context.params.name,
      owner: (me) => accountName(context.params.name, me),
    })
    const updated = await standing(await db(), account, { type: 'Session', uid: sessionUid }, (tx) => applyAccountPatch(tx, account, body))
    // Naming a language here is choosing it, so this browser goes by it too.
    const chosen = body.spec && 'locale' in body.spec ? updated.locale : undefined
    return {
      status: 200,
      body: toApiAccount(updated),
      cookies: rememberAccount(context.site, context.request, updated, { locale: chosen }),
    }
  },
})

/** They tried as many as there are to try in an hour: how long it is until the next. */
const tooManyTries = (until: Date) => {
  const seconds = Math.max(Math.ceil((until.getTime() - Date.now()) / 1000), 1)
  const message = `You tried ${MOST_TRIES} names in an hour that are taken. Try another in ${Math.ceil(seconds / 60)} minutes, or ask for a username.`
  return new ApiError(429, 'TooManyRequests', message, { retryAfterSeconds: seconds, causes: [{ field: 'spec.username', reason: 'TooManyTries', message }] })
}
const isTaken = (error: unknown): error is ApiError => error instanceof ApiError && Boolean(error.details?.causes?.some(({ reason }) => reason === 'UsernameTaken'))

const refuseUsername = (reason: 'NoUsernameYet' | 'UsernameTaken' | 'TooManyUsernames' | 'UsernameChanged' | 'ShowsLegalName', message: string) =>
  new ApiError(409, 'Conflict', message, { causes: [{ field: 'spec.username', reason, message }] })

export const createAccountUsername = defineRoute({
  method: 'POST',
  path: 'accounts/{name}/username',
  verb: 'create',
  operationId: 'createAccountUsername',
  summary: 'Settle which username an account has, where it has none',
  description:
    'A username is made of the name a person goes by, and never typed. So this takes another name to go by, or says that the username may show their legal name, or both. With `spec.preferredName` it is all or nothing: a username that is taken changes no name. Without it, one that turns out to be taken is answered with the account, whose `status.usernameHeld` says so. A person can try 20 names in an hour that turn out to be taken.',
  security: 'session',
  body: api.AccountUsernameCreate,
  responses: {
    200: { description: 'The account, with its username or what stands in the way of it now', schema: api.Account },
    409: {
      description:
        'Nothing was changed. The cause says why: `NoUsernameYet`, before they started to join or verified their email address; `UsernameTaken`; `TooManyUsernames`; `ShowsLegalName`, which `spec.showsLegalName` says yes to; `UsernameChanged`, it would be another than the one sent; or `DetailLocked`, for a preferred name they can’t change',
      schema: api.Status,
    },
    429: { description: 'They tried too many names that are taken: `details.retryAfterSeconds` is until they can try another. One they had before is theirs all the same', schema: api.Status },
  },
  async handle(context, { spec }) {
    const { account, sessionUid } = await authorized(context, 'create', 'accounts', {
      name: context.params.name,
      subresource: 'username',
      owner: (me) => accountName(context.params.name, me),
    })
    const { username, preferredName, showsLegalName } = spec
    const settle = async (tx: Transaction, before: Account): Promise<Account> => {
      const renames = preferredName !== undefined && nameFrom(preferredName) !== nameFrom(before.preferredName)
      const named = renames ? await applyAccountPatch(tx, before, { spec: { preferredName } }) : before
      let now = standingOf(named)
      let after = named
      if (now.username === null && (now.why === 'NotJoining' || now.why === 'Unproven')) throw refuseUsername('NoUsernameYet', 'You can have a username once you have started to join and verified your email address.')
      if (now.username === null && now.why === 'LegalName' && now.would === username) {
        if (!showsLegalName) throw refuseUsername('ShowsLegalName', 'This username shows your legal name. Say that it may, or go by another name.')
        after = await agreeToUsername(tx, named, username)
        now = standingOf(after)
      }
      if (now.username === username) return after
      if (now.username === null && now.would === username) {
        // Said of the name they have already, that it is taken is theirs to know. Of another, the name stays as it was.
        if (!renames) return after
        if (now.why === 'Unavailable') throw new ApiError(503, 'ServiceUnavailable', 'Your username can’t be found out right now. Try again shortly.')
        if (now.why === 'Taken') throw refuseUsername('UsernameTaken', 'Somebody goes by that already. Try another name.')
      }
      if (now.username === null && now.why === 'TooMany') throw refuseUsername('TooManyUsernames', 'You have had too many usernames to get another like this. Go back to a name you went by before, or ask for one.')
      throw refuseUsername('UsernameChanged', 'Your username would be another by now. Look at it again.')
    }
    const settled = await standing(await db(), account, { type: 'Session', uid: sessionUid }, async (tx) => {
      const before = (await findAccount(tx, account.tenant, account.id))!
      const until = waitsUntil(before, username)
      if (until) return tooManyTries(until)
      // Undone where it is refused, but for having tried: that is kept with the account still held, or many at once would count as one.
      return tx
        .transaction((within) => settle(within, before))
        .catch(async (refusal: unknown) => {
          if (!isTaken(refusal)) throw refusal
          await countTry(tx, before)
          return refusal
        })
    })
    if (settled instanceof ApiError) throw settled
    return { status: 200, body: toApiAccount(settled) }
  },
})

export const createAccountEmailChallenge = defineRoute({
  method: 'POST',
  path: 'accounts/{name}/emailchallenge',
  verb: 'create',
  operationId: 'createAccountEmailChallenge',
  summary: "Email a link that proves the account's address",
  description:
    'The link lasts a week. Give `spec.email` to correct the address, which an account can do until it proves one; it changes only if a link can be sent to it.',
  security: 'session',
  body: api.EmailVerificationCreate,
  responses: {
    201: { description: 'Sent', schema: api.EmailChallenge },
    409: { description: 'Already proven, or the address is another account’s', schema: api.Status },
    429: { description: 'Sent too recently, or too often', schema: api.Status },
  },
  async handle(context, body) {
    const { account } = await authorized(context, 'create', 'accounts', {
      name: context.params.name,
      subresource: 'emailchallenge',
      owner: (me) => accountName(context.params.name, me),
    })
    const { site, request } = context
    const given = body.spec.email === undefined ? undefined : normalizeEmail(body.spec.email)
    if (body.spec.email !== undefined && !given) {
      throw invalid('spec.email', 'Enter an email address, like name@example.com.')
    }
    const { email, expiresAt, resendAfter } = await startEmailVerification(await db(), site, account.id, {
      email: given,
      locale: chosenLocale(request.headers.get('cookie')),
    })
    const challenge: api.EmailChallenge = {
      apiVersion: GROUP_VERSION,
      kind: 'EmailChallenge',
      metadata: { name: account.id, creationTimestamp: new Date().toISOString() },
      spec: { email },
      status: { expiresTimestamp: expiresAt.toISOString(), resendAfterTimestamp: resendAfter.toISOString() },
    }
    return { status: 201, body: challenge }
  },
})

export const createAccountEmailProof = defineRoute({
  method: 'POST',
  path: 'accounts/{name}/emailproof',
  verb: 'create',
  operationId: 'createAccountEmailProof',
  summary: "Prove the account's address",
  description:
    'With the token from the emailed link, which works only for the account it was sent for, signed in to.',
  security: 'session',
  body: api.EmailProofCreate,
  responses: {
    201: { description: 'The account, its address proven', schema: api.Account },
    403: { description: 'The link is for another account', schema: api.Status },
    410: { description: 'The link expired, or was used', schema: api.Status },
  },
  async handle(context, body) {
    const { account } = await authorized(context, 'create', 'accounts', {
      name: context.params.name,
      subresource: 'emailproof',
      owner: (me) => accountName(context.params.name, me),
    })
    const proven = await finishEmailVerification(await db(), context.site.tenant, account.id, body.spec.token)
    return { status: 201, body: toApiAccount(await withUsername(await db(), proven)) }
  },
})

export const listPasskeys = defineRoute({
  method: 'GET',
  path: 'passkeys',
  verb: 'list',
  operationId: 'listPasskeys',
  summary: "List the signed-in person's passkeys",
  description: 'All of them. One made on another domain does not work here, which `status.worksHere` says, but is a way in to the account there.',
  security: 'session',
  responses: { 200: { description: 'Their passkeys', schema: api.PasskeyList } },
  async handle(context) {
    const { account } = await authorized(context, 'list', 'passkeys', { owner: (me) => me.id })
    const { site } = context
    const passkeys = await passkeysOf(await db(), site.tenant, account.id)
    return { status: 200, body: list('PasskeyList', passkeys.map((passkey) => toApiPasskey(site, passkey))) }
  },
})

export const createPasskeyChallenge = defineRoute({
  method: 'POST',
  path: 'passkeychallenges',
  verb: 'create',
  operationId: 'createPasskeyChallenge',
  summary: 'Start adding a passkey',
  description: 'Only `Register`; signing in with a passkey happens in an interaction.',
  security: 'session',
  body: api.PasskeyChallengeCreate,
  responses: { 201: { description: 'Options for the browser', schema: api.PasskeyChallenge } },
  async handle(context, body) {
    const { account, sessionUid } = await authorized(context, 'create', 'passkeychallenges', {
      owner: (me) => me.id,
    })
    if (body.spec.purpose !== 'Register') {
      throw new ApiError(422, 'Invalid', 'Only Register challenges are made here.')
    }
    const key = `session:${sessionUid}:register`
    const { options, expiresAt } = await registrationOptions(await db(), context.site, key, account)
    const challenge: api.PasskeyChallenge = {
      apiVersion: GROUP_VERSION,
      kind: 'PasskeyChallenge',
      metadata: { name: key, creationTimestamp: new Date().toISOString() },
      spec: { purpose: 'Register' },
      status: {
        options: options as unknown as Record<string, unknown>,
        expiresTimestamp: expiresAt.toISOString(),
      },
    }
    return { status: 201, body: challenge }
  },
})

export const createPasskey = defineRoute({
  method: 'POST',
  path: 'passkeys',
  verb: 'create',
  operationId: 'createPasskey',
  summary: 'Add a passkey',
  description: 'Answers the latest `Register` PasskeyChallenge.',
  security: 'session',
  body: api.PasskeyCreate,
  responses: { 201: { description: 'The passkey', schema: api.Passkey } },
  async handle(context, body) {
    const { account, sessionUid } = await authorized(context, 'create', 'passkeys', {
      owner: (me) => me.id,
    })
    const passkey = await verifyRegistration(
      await db(),
      context.site,
      `session:${sessionUid}:register`,
      account,
      body.spec.credential as unknown as RegistrationResponseJSON,
      {
        displayName: body.spec.displayName,
        userAgent: context.request.headers.get('user-agent') ?? undefined,
        by: { type: 'Session', uid: sessionUid },
      }
    )
    return { status: 201, body: toApiPasskey(context.site, passkey) }
  },
})

export const patchPasskey = defineRoute({
  method: 'PATCH',
  path: 'passkeys/{name}',
  verb: 'patch',
  operationId: 'patchPasskey',
  summary: 'Rename a passkey',
  security: 'session',
  body: api.PasskeyPatch,
  contentTypes: ['application/merge-patch+json', 'application/json'],
  responses: { 200: { description: 'The passkey', schema: api.Passkey } },
  async handle(context, body) {
    const { account } = await authorized(context, 'patch', 'passkeys', {
      name: context.params.name,
      owner: (me) => me.id,
    })
    const passkey = await renamePasskey(
      await db(),
      context.site.tenant,
      account.id,
      context.params.name,
      body.spec.displayName
    )
    if (!passkey) throw new ApiError(404, 'NotFound', 'No such passkey.')
    return { status: 200, body: toApiPasskey(context.site, passkey) }
  },
})

export const deletePasskey = defineRoute({
  method: 'DELETE',
  path: 'passkeys/{name}',
  verb: 'delete',
  operationId: 'deletePasskey',
  summary: 'Remove a passkey',
  security: 'session',
  responses: { 200: { description: 'Removed', schema: api.Status } },
  async handle(context) {
    const { account } = await authorized(context, 'delete', 'passkeys', {
      name: context.params.name,
      owner: (me) => me.id,
    })
    if (!(await removePasskey(await db(), context.site.tenant, account.id, context.params.name))) {
      throw new ApiError(404, 'NotFound', 'No such passkey.')
    }
    return {
      status: 200,
      body: success('Removed the passkey.', { kind: 'passkeys', name: context.params.name }),
    }
  },
})

export const listGrants = defineRoute({
  method: 'GET',
  path: 'grants',
  verb: 'list',
  operationId: 'listGrants',
  summary: 'List what the signed-in person shares, service by service',
  security: 'session',
  responses: { 200: { description: 'Their grants', schema: api.GrantList } },
  async handle(context) {
    const { account } = await authorized(context, 'list', 'grants', { owner: (me) => me.id })
    const grants = (await grantsOf(context.site.tenant, account.id)).filter(
      (grant) => grant.clientId !== ACCOUNT_CLIENT_ID
    )
    const logoOf = await serviceLogos(context.site.tenant)
    const items = await Promise.all(grants.map((grant) => toApiGrant(context, grant, logoOf(grant.clientId))))
    return { status: 200, body: list('GrantList', items) }
  },
})

export const deleteGrant = defineRoute({
  method: 'DELETE',
  path: 'grants/{name}',
  verb: 'delete',
  operationId: 'deleteGrant',
  summary: "Remove a service's access",
  description:
    'Its tokens stop working at once. Signing in to it again asks the person afresh what to share.',
  security: 'session',
  responses: { 200: { description: 'Removed', schema: api.Status } },
  async handle(context) {
    const grant = await context.provider.Grant.find(context.params.name)
    await authorized(context, 'delete', 'grants', {
      name: context.params.name,
      owner: () => grant?.accountId,
    })
    if (!grant) throw new ApiError(404, 'NotFound', 'No such grant.')
    await revokeGrant(context.site.tenant, context.params.name)
    return {
      status: 200,
      body: success(`Removed access for ${grant.clientId}.`, { kind: 'grants', name: context.params.name }),
    }
  },
})

/** Which decision a path is of: `fairgarden/id/release`, or one of the organization's policies, `…/verifying/decision`. */
const decisionOf = (path: string): string => /([^/]+)(?:\/decision)?$/.exec(path)?.[1] ?? path

const HOW_IT_GOES: Record<string, string> = { email: 'by email', mail: 'by mail', 'certified-mail': 'by Certified Mail', 'in-person': 'in person' }

/** What a recorded decision said, in words the person reading it follows. */
const summarize = (services: Service[], row: DecisionLogRow): string => {
  const scopeInfo = (name: string) => scopeOf(services, name)
  const decision = decisionOf(row.path)
  if (row.error) return 'Could not be decided, so the answer was no.'
  if (decision === 'release') {
    const input = row.input as ReleaseInput
    const result = row.result as { scopes?: string[]; reasons?: Record<string, string> } | string[]
    const offered = new Set(Array.isArray(result) ? result : (result.scopes ?? []))
    const reasons = Array.isArray(result) ? {} : (result.reasons ?? {})
    const asked = input.scopes.map((scope) => scopeInfo(scope).title)
    const withheld = input.scopes
      .filter((scope) => scope !== 'openid' && !offered.has(scope))
      .map((scope) => (reasons[scope] ? `${scopeInfo(scope).title} — ${reasons[scope]}` : scopeInfo(scope).title))
    const verb = input.purpose === 'Preview' ? 'asked for' : 'was allowed to ask for'
    return `${input.client.name} ${verb} ${asked.join(', ')}. ${
      withheld.length ? `Not offered: ${withheld.join('; ')}.` : 'Policy offered all of it.'
    }`
  }
  if (decision === 'verifying' || decision === 'correcting' || decision === 'locking') {
    const { facts } = row.input as { facts: { 'which-detail': string } }
    const { allow, reasons = {} } = row.result as { allow?: boolean; reasons?: Record<string, string> }
    const why = Object.values(reasons).join(' ')
    return `${allow === true ? 'Allowed' : 'Refused'}: ${decision} somebody else’s ${facts['which-detail']}${why ? ` — ${why}` : ''}`
  }
  if (decision === 'writing') {
    const { facts } = row.input as { facts: { 'which-service': string; 'how-it-goes': string } }
    const { allow, reasons = {} } = row.result as { allow?: boolean; reasons?: Record<string, string> }
    const why = Object.values(reasons).join(' ')
    const name = services.find(({ id }) => id === facts['which-service'])?.name ?? facts['which-service']
    return `${allow === true ? 'Allowed' : 'Refused'}: ${name} sending you something, ${HOW_IT_GOES[facts['how-it-goes']] ?? facts['how-it-goes']}${why ? ` — ${why}` : ''}`
  }
  const input = row.input as AuthorizationInput
  const result = row.result as { allow?: boolean; reason?: string } | boolean
  const allowed = typeof result === 'boolean' ? result : result.allow === true
  const reason = typeof result === 'boolean' ? undefined : result.reason
  const target = [input.resource.resource, input.resource.subresource].filter(Boolean).join('/')
  return `${allowed ? 'Allowed' : 'Refused'}: ${input.verb} ${target}${reason ? ` — ${reason}` : ''}`
}

const toApiDecision = (services: Service[], row: DecisionLogRow): api.PolicyDecision => ({
  apiVersion: GROUP_VERSION,
  kind: 'PolicyDecision',
  metadata: { name: row.id, creationTimestamp: row.decidedAt.toISOString() },
  spec: { decision: decisionOf(row.path), path: row.path, input: row.input ?? undefined },
  status: {
    result: row.result ?? undefined,
    // What went wrong stays in the audit log: it can name private paths and URLs.
    error: row.error ? 'The policy could not be evaluated.' : null,
    summary: summarize(services, row),
    engine: row.labels.engine ?? 'unknown',
    revision: row.labels.revision ?? 'unknown',
    erased: row.erased ?? [],
  },
})

export const listPolicyDecisions = defineRoute({
  method: 'GET',
  path: 'policydecisions',
  verb: 'list',
  operationId: 'listPolicyDecisions',
  summary: 'List the decisions policy made about the signed-in person',
  description:
    'Newest first. `?fieldSelector=` keeps some, Kubernetes style — `spec.decision=release`, `spec.input.purpose=Consent`, or both, comma separated; `?limit=` caps how many (default 50, at most 200).',
  security: 'session',
  responses: { 200: { description: 'Their decisions', schema: api.PolicyDecisionList } },
  async handle(context) {
    const { account } = await authorized(context, 'list', 'policydecisions', { owner: (me) => me.id })
    const query = new URL(context.request.url).searchParams
    const selected = new Map(
      (query.get('fieldSelector') ?? '')
        .split(',')
        .map((term) => /^(spec\.decision|spec\.input\.purpose)=([A-Za-z_]+)$/.exec(term.trim()))
        .filter((match) => match !== null)
        .map((match) => [match[1], match[2]])
    )
    const decision = selected.get('spec.decision')
    const purpose = selected.get('spec.input.purpose')
    const limit = Math.min(Math.max(Number(query.get('limit') ?? 50) || 50, 1), 200)
    const rows = await (await db())
      .select()
      .from(policyDecisions)
      .where(
        and(
          eq(policyDecisions.tenant, context.site.tenant),
          eq(policyDecisions.subject, account.id),
          decision ? or(like(policyDecisions.path, `%/${decision}`), like(policyDecisions.path, `%/${decision}/decision`)) : undefined,
          purpose ? sql`${policyDecisions.input} ->> 'purpose' = ${purpose}` : undefined
        )
      )
      .orderBy(desc(policyDecisions.decidedAt), desc(policyDecisions.id))
      .limit(limit)
    // The account may have passed on since it was asked whose it is, and what is read by its ID would be somebody else's.
    if (!(await isStillTheirs(await db(), context.site.tenant, account.id))) throw new ApiError(410, 'Gone', 'You were signed out. Sign in again.')
    return {
      status: 200,
      body: list(
        'PolicyDecisionList',
        rows.map((row) => toApiDecision(context.services, row))
      ),
    }
  },
})

export const accountRoutes: Route[] = [
  readSession,
  deleteSessions,
  readAccount,
  patchAccount,
  createAccountUsername,
  createAccountEmailChallenge,
  createAccountEmailProof,
  listPasskeys,
  createPasskeyChallenge,
  createPasskey,
  patchPasskey,
  deletePasskey,
  listGrants,
  deleteGrant,
  listPolicyDecisions,
]

export const listMockMessages = defineRoute({
  method: 'GET',
  path: 'mockmessages',
  verb: 'list',
  operationId: 'listMockMessages',
  summary: 'Read the mock mailbox',
  description: 'Only when email is mocked, which is only on a local host unless forced.',
  security: 'none',
  responses: { 200: { description: 'Newest first', schema: api.MockMessageList } },
  async handle({ site }) {
    if (!emailFor(site).mock) throw new ApiError(404, 'NotFound', 'Email is not mocked here.')
    const rows = await (await db())
      .select()
      .from(mockMessages)
      .where(eq(mockMessages.tenant, site.tenant))
      .orderBy(desc(mockMessages.id))
      .limit(50)
    const items: api.MockMessage[] = rows.map((row) => ({
      apiVersion: GROUP_VERSION,
      kind: 'MockMessage',
      metadata: { name: String(row.id), creationTimestamp: row.createdAt.toISOString() },
      spec: { to: row.to, subject: row.subject, text: row.text, html: row.html },
    }))
    return { status: 200, body: list('MockMessageList', items) }
  },
})

export const deleteMockMessages = defineRoute({
  method: 'DELETE',
  path: 'mockmessages',
  verb: 'deletecollection',
  operationId: 'deleteMockMessages',
  summary: 'Empty the mock mailbox',
  security: 'none',
  responses: { 200: { description: 'Emptied', schema: api.Status } },
  async handle({ site }) {
    if (!emailFor(site).mock) throw new ApiError(404, 'NotFound', 'Email is not mocked here.')
    await (await db()).delete(mockMessages).where(eq(mockMessages.tenant, site.tenant))
    return { status: 200, body: success('Emptied the mock mailbox.') }
  },
})

export const sessionRoutes: Route[] = [...accountRoutes, listMockMessages, deleteMockMessages]

