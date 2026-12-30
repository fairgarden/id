import type Provider from 'oidc-provider'
import type { AuthenticationResponseJSON, RegistrationResponseJSON } from '@simplewebauthn/server'
import { GROUP_VERSION } from '@fairgarden/id/lib/api/group'
import * as api from '@fairgarden/id/lib/api/schemas'
import { displayNameOf } from '@fairgarden/id/lib/display-name'
import type { LanguageTag } from '@fairgarden/id/lib/languages'
import { nameIn } from '@fairgarden/id/lib/names'
import {
  createAccount,
  deleteUnused,
  findAccount,
  findAccountByEmail,
  isSetUp,
  normalizeEmail,
  proveEmail,
  updateProfile,
  withUsername,
  type Account,
} from './accounts.ts'
import { keepResultWithin, saveGrantWithin } from './adapter.ts'
import { expired, prefersHtml } from './api-http.ts'
import { patchAccount, toApiAccount, toApiLocks, toApiPasskey, toApiUsername, toApiVerified, toIssuer } from './api-resources.ts'
import { defineRoute, type Route, type RouteContext } from './api-route.ts'
import { fetchDelegatedClaims } from './claims.ts'
import type { Service } from './config.ts'
import { clientNameIn } from './clients.ts'
import { db, type Database, type Transaction } from './db.ts'
import { ApiError, invalid } from './errors.ts'
import { logError, withoutValues } from './log.ts'
import { admitAccount, keyAskedAt, standingOf } from './organization.ts'
import {
  anyPasskeyHere,
  authenticationOptions,
  passkeysHere,
  passkeyStands,
  registrationOptions,
  verifyAuthentication,
  verifyRegistration,
} from './passkeys.ts'
import { stillHeld } from './passing.ts'
import { decideRelease, isUnexplained, retentionAt } from './policy.ts'
import { currentSigningKey } from './provider.ts'
import { chosenLocale, forgetGender, localePath, rememberAccount } from './remember.ts'
import { askedIn, isAlwaysShared, isOursById, isShowing, previewOwnScope, scopeInfo } from './scopes.ts'
import { emailFor, type Site } from './site.ts'
import { standing } from './standing.ts'
import {
  pendingEmailChallenge,
  startEmailChallenge,
  startEmailVerification,
  verificationSent,
  verifyEmailCode,
  verifyEmailLink,
} from './sign-in.ts'

/**
 * `interactions`: a sign-in in progress, and everything done to finish it.
 *
 * oidc-provider sends the browser here with a cookie scoped to this path, so
 * the cookie is what proves a request comes from the browser that started
 * the sign-in; knowing its name is not enough.
 */

type OidcInteraction = Awaited<ReturnType<Provider['interactionDetails']>>

const load = async ({ oidc, params, provider }: RouteContext): Promise<OidcInteraction> => {
  let interaction: OidcInteraction
  try {
    interaction = await provider.interactionDetails(oidc.req, oidc.res)
  } catch (error) {
    // oidc-provider's message is the error code; what went wrong is here.
    const description = (error as { error_description?: string }).error_description ?? ''
    if (/cookie not found/.test(description)) {
      throw new ApiError(
        403,
        'Forbidden',
        'Open this in the browser where you started signing in.'
      )
    }
    console.warn('[id] interaction not found:', description || withoutValues(error).message)
    throw expired()
  }
  if (interaction.uid !== params.name) {
    throw new ApiError(404, 'NotFound', 'There is no such sign-in in this browser.', {
      kind: 'Interaction',
      name: params.name,
    })
  }
  return interaction
}

const phaseOf = (interaction: OidcInteraction): api.InteractionPhase => {
  const result = interaction.result ?? {}
  if (result.error) return 'Aborted'
  if (result.restarted) return 'Restarted'
  if (result.consent) return 'Completed'
  if (interaction.prompt.name === 'consent') return 'ConsentRequired'
  return result.login?.accountId ? 'Authenticated' : 'LoginRequired'
}

const clientOf = async (provider: Provider, interaction: OidcInteraction) => {
  const clientId = String(interaction.params.client_id)
  const client = await provider.Client.find(clientId)
  return {
    id: clientId,
    name: client?.clientName ?? clientId,
    uri: client?.clientUri ?? null,
  }
}

const accountOf = async (database: Database, tenant: string, interaction: OidcInteraction) => {
  const accountId =
    interaction.result?.login?.accountId ??
    (interaction.prompt.name === 'consent' ? interaction.session?.accountId : undefined)
  const account = accountId ? await findAccount(database, tenant, accountId) : undefined
  return account && withUsername(database, account)
}

/** A delegated claim, as lines of text: for `preview`. The page says it in the reader’s own language, from `supplied`: see `lib/supplied.ts`. */
const describe = (value: unknown): string[] => {
  if (value === null || value === undefined) return []
  if (Array.isArray(value)) return [value.length ? value.map(String).join(', ') : 'none']
  if (typeof value === 'object') {
    return Object.entries(value).flatMap(([key, inner]) =>
      describe(inner).map((line) => `${key}: ${line}`)
    )
  }
  return [String(value)]
}

/** What the person answered last time, scope by scope. */
const previousAnswers = async (provider: Provider, interaction: OidcInteraction) => {
  const grant = interaction.grantId ? await provider.Grant.find(interaction.grantId) : undefined
  const answers = new Map<string, 'granted' | 'refused'>()
  for (const scope of grant?.getRejectedOIDCScope().split(' ') ?? []) if (scope) answers.set(scope, 'refused')
  for (const scope of grant?.getOIDCScope().split(' ') ?? []) if (scope) answers.set(scope, 'granted')
  return answers
}

const requestedScopes = (interaction: OidcInteraction): string[] => String(interaction.params.scope ?? '').split(' ').filter(Boolean)

/**
 * The scopes to ask about: those not answered yet — or, when the service asks
 * for consent again (`prompt=consent`), everything it asked for, so the person
 * can share what they declined before, or stop sharing something. What it may
 * show others is only ever asked about by itself: see `askedIn`. Such a
 * request says no more of who they are, where the service was told.
 */
const scopesToAsk = async (provider: Provider, interaction: OidcInteraction): Promise<string[]> => {
  const missing = (interaction.prompt.details as { missingOIDCScope?: string[] }).missingOIDCScope ?? []
  if (!interaction.prompt.reasons.includes('consent_prompt')) return missing
  const requested = requestedScopes(interaction)
  const asked = [...new Set([...askedIn(requested), ...missing])]
  if (!isShowing(requested)) return asked
  const known = (await previousAnswers(provider, interaction)).get('openid') === 'granted'
  return asked.filter((scope) => scope !== 'openid' || !known)
}

/** What becomes of their legal name with this service, for a page that offers another to go by. */
const legalNameIn = (scopes: api.ScopeRequest[], previously: ReadonlyMap<string, 'granted' | 'refused'>): NonNullable<api.Interaction['status']['consent']>['legalName'] => {
  const asked = scopes.find(({ name }) => name === 'legal_name')
  // Not asked this time, whether or not this request lists it: what they said before is what holds.
  if (!asked) return previously.get('legal_name') === 'granted' ? 'Allowed' : 'Private'
  return !asked.available ? 'Private' : asked.required ? 'Required' : 'Asked'
}

const consentOf = async (
  { provider, site, services, locale }: RouteContext,
  interaction: OidcInteraction,
  account: Account,
  client: { id: string; name: string }
): Promise<NonNullable<api.Interaction['status']['consent']>> => {
  const missing = await scopesToAsk(provider, interaction)
  const previously = await previousAnswers(provider, interaction)
  const release = await decideRelease(site, {
    user: { name: account.id },
    client: { ...client, ours: isOursById(site, services, client.id) },
    scopes: missing,
    purpose: 'Preview',
  })
  const available = new Set(release.scopes)

  // What the other services would share, so the person sees it before agreeing.
  const delegatedScopes = missing.filter((scope) => available.has(scope) && scopeInfo(services, scope).source)
  const delegated = delegatedScopes.length
    ? await fetchDelegatedClaims({
        site,
        services,
        subject: account.id,
        client,
        scopes: new Set(delegatedScopes),
        purpose: 'Preview',
        signingJwk: await currentSigningKey(site),
      })
    : { claims: {}, reasons: {}, unanswered: [] }

  const scopes = missing.map((name): api.ScopeRequest => {
    const info = scopeInfo(services, name)
    // What another service would share, and what its own policy keeps back.
    const supplied = info.source ? Object.fromEntries(info.claims.filter((claim) => Object.hasOwn(delegated.claims, claim)).map((claim) => [claim, delegated.claims[claim]])) : null
    const reasons = info.source ? Object.entries(delegated.reasons).filter(([what]) => info.claims.some((claim) => what === claim || what.startsWith(`${claim}.`))) : []
    const preview = supplied
      ? [...Object.values(supplied).flatMap(describe), ...reasons.map(([, reason]) => `Not shared: ${reason}`)]
      : (previewOwnScope(name, account) ?? null)
    return {
      name,
      title: info.title,
      description: info.description,
      claims: info.claims,
      sensitive: info.sensitive,
      required: isAlwaysShared(services, client.id, name, available),
      source: info.source ? nameIn(info.source, locale) : null,
      available: available.has(name),
      // Where the policy gives none, the page says so in its own language.
      reason: available.has(name) || isUnexplained(release.reasons[name]) ? null : (release.reasons[name] ?? null),
      preview,
      supplied,
      // Said by that service, so it is whatever that service sent. What it gives no words for is kept back all the same.
      withheld: reasons.map(([claim, reason]) => ({ claim, reason: typeof reason === 'string' && reason.trim() !== '' ? reason : null })),
      ...(info.source ? { unanswered: delegated.unanswered.includes(name) } : {}),
      previously: previously.get(name) ?? null,
    }
  })
  return { showing: isShowing(requestedScopes(interaction)), legalName: legalNameIn(scopes, previously), scopes }
}

/** How they signed in, from what `signIn` recorded; null for an account just made, and before signing in. */
const signedInWith = (interaction: OidcInteraction): 'Passkey' | 'Email' | null => {
  const amr = interaction.result?.login?.amr
  return amr?.includes('pop') ? 'Passkey' : amr?.includes('otp') ? 'Email' : null
}

/** How far along the site is, and whether a new account takes the key it is opened with. */
const stageAt = async (database: Database, site: Site): Promise<api.Interaction['status']['site']> => {
  const standing = await standingOf(database, site.tenant)
  return { stage: standing.stage, setupKey: await keyAskedAt(database, site, standing) }
}

const toInteraction = async (
  context: RouteContext,
  interaction: OidcInteraction
): Promise<api.Interaction> => {
  const { provider, site } = context
  const database = await db()
  const phase = phaseOf(interaction)
  const client = await clientOf(provider, interaction)
  const account = await accountOf(database, site.tenant, interaction)
  const pending =
    phase === 'LoginRequired' ? await pendingEmailChallenge(database, site.tenant, interaction.uid) : undefined

  return {
    apiVersion: GROUP_VERSION,
    kind: 'Interaction',
    metadata: {
      name: interaction.uid,
      creationTimestamp: new Date(interaction.iat! * 1000).toISOString(),
    },
    spec: {
      prompt: interaction.prompt.name === 'consent' ? 'consent' : 'login',
      issuer: toIssuer(site, context.locale),
      // Named for the person; what is decided and recorded below goes by the one name.
      client: { ...client, name: clientNameIn(context, client.id), ours: isOursById(site, context.services, client.id) },
      loginHint: typeof interaction.params.login_hint === 'string' ? interaction.params.login_hint : null,
      scopes: requestedScopes(interaction),
    },
    status: {
      phase,
      passkeySignIn: phase === 'LoginRequired' && (await anyPasskeyHere(database, site)),
      site: phase === 'LoginRequired' ? await stageAt(database, site) : { stage: 'SetUp', setupKey: 'NotAsked' },
      account: account
        ? {
            name: account.id,
            email: account.email,
            emailVerified: account.emailVerified,
            legalName: toApiAccount(account).spec.legalName,
            preferredName: toApiAccount(account).spec.preferredName,
            displayName: displayNameOf(account),
            ...toApiUsername(account),
            ...toApiVerified(account),
            locks: toApiLocks(account),
            phoneNumber: account.phoneNumber,
            gender: toApiAccount(account).spec.gender,
            pronouns: account.pronouns,
            locale: toApiAccount(account).spec.locale,
            passkeys: (await passkeysHere(database, site, account.id)).length,
            signedInWith: signedInWith(interaction),
            passkeysRemoved: interaction.result?.passkeysRemoved === true,
          }
        : null,
      emailChallenge: pending
        ? {
            email: pending.email,
            expiresTimestamp: pending.expiresAt.toISOString(),
            resendAfterTimestamp: pending.resendAfter.toISOString(),
            mockMailbox: emailFor(site).mock ? `${site.basePath}/dev/mailbox` : null,
          }
        : null,
      consent:
        phase === 'ConsentRequired' && account
          ? await consentOf(context, interaction, account, client)
          : null,
      returnTo: ['Authenticated', 'Completed', 'Aborted', 'Restarted'].includes(phase)
        ? interaction.returnTo
        : null,
    },
  }
}

const requirePhase = (interaction: OidcInteraction, ...phases: api.InteractionPhase[]) => {
  const phase = phaseOf(interaction)
  if (!phases.includes(phase)) {
    // Somebody may read this, where the page can't find out how it stands either.
    throw new ApiError(409, 'Conflict', 'This sign-in went on meanwhile, so that cannot be done now.', {
      kind: 'Interaction',
      name: interaction.uid,
      causes: [{ field: 'status.phase', message: `It is ${phase}.` }],
    })
  }
}

const authenticatedAccount = async ({ site }: RouteContext, interaction: OidcInteraction): Promise<Account> => {
  requirePhase(interaction, 'Authenticated')
  const account = await findAccount(await db(), site.tenant, interaction.result!.login!.accountId)
  if (!account) throw new ApiError(410, 'Gone', 'That account no longer exists.')
  return withUsername(await db(), account)
}

/** The language the browser making a request goes by. */
const localeOf = ({ request }: RouteContext): LanguageTag | undefined => chosenLocale(request.headers.get('cookie'))

/**
 * Record who signed in, where nobody has yet; the page then offers the rest of
 * setting up. `amr` says how they proved it, and is left out for a new
 * account, where there was nothing to prove. `passkeysRemoved` is for the page
 * to say why it asks for another; both are kept with the sign-in, so a reload,
 * or the emailed link opening another tab, finds them.
 */
const signIn = async (
  tx: Transaction,
  { site }: RouteContext,
  interaction: OidcInteraction,
  accountId: string,
  { amr, passkeysRemoved = false }: { amr?: string[]; passkeysRemoved?: boolean } = {}
): Promise<void> => {
  await keepResultWithin(tx, site.tenant, interaction, {
    login: { accountId, ...(amr ? { amr } : {}), remember: true },
    ...(passkeysRemoved ? { passkeysRemoved } : {}),
  })
}

/**
 * The answer to signing in: the interaction as it is now, and cookies that
 * have the browser go by the account. The language they picked on the way in
 * is the one they prefer; an account that has none yet takes the browser's.
 */
const signedIn = async (context: RouteContext, account: Account, chosen?: LanguageTag) => {
  const { oidc, provider, request, site } = context
  const locale = chosen ?? (account.locale ? undefined : localeOf(context))
  const current =
    locale && locale !== account.locale
      ? await standing(await db(), account, { type: 'Interaction', id: context.params.name }, (tx) => updateProfile(tx, site.tenant, account.id, { locale }))
      : account
  return {
    status: 200,
    body: await toInteraction(context, await provider.interactionDetails(oidc.req, oidc.res)),
    cookies: rememberAccount(site, request, current, { locale: chosen }),
  }
}

const interactionResponses = {
  200: { description: 'The interaction', schema: api.Interaction },
}

export const readInteraction = defineRoute({
  method: 'GET',
  path: 'interactions/{name}',
  verb: 'get',
  operationId: 'readInteraction',
  summary: 'Read a sign-in in progress',
  description: 'Opened in a browser (`Accept: text/html`), redirects to the sign-in page.',
  security: 'interaction',
  responses: { ...interactionResponses, 303: { description: 'To the sign-in page' } },
  async handle(context) {
    if (prefersHtml(context.request)) {
      const page = localePath(localeOf(context), `/interaction/${context.params.name}`)
      return { redirect: `${context.site.basePath}${page}` }
    }
    return { status: 200, body: await toInteraction(context, await load(context)) }
  },
})

export const deleteInteraction = defineRoute({
  method: 'DELETE',
  path: 'interactions/{name}',
  verb: 'delete',
  operationId: 'deleteInteraction',
  summary: 'Cancel signing in',
  description:
    'The service is told the person declined. One that is over already, as they had said yes, stays as it is, which the answer says. Follow `status.returnTo`.',
  security: 'interaction',
  responses: interactionResponses,
  async handle(context) {
    return { status: 200, body: await toInteraction(context, await cancelled(context)) }
  },
})

/** A sign-in once it is cancelled, or as it was where it is over: something that came to it meanwhile is no reason to do neither. */
const cancelled = async (context: RouteContext): Promise<OidcInteraction> => {
  const interaction = await load(context)
  if (['Completed', 'Aborted', 'Restarted'].includes(phaseOf(interaction))) return interaction
  await (await db())
    .transaction((tx) =>
      keepResultWithin(tx, context.site.tenant, interaction, { error: 'access_denied', error_description: 'The person cancelled signing in.' })
    )
    .catch((error: unknown) => {
      if (!(error instanceof ApiError && error.code === 409)) throw error
    })
  // Once more at most for each thing that can become of one: it only ever goes on.
  return cancelled(context)
}

export const createInteractionIdentification = defineRoute({
  method: 'POST',
  path: 'interactions/{name}/identification',
  verb: 'create',
  operationId: 'createInteractionIdentification',
  summary: 'Say who is signing in',
  description:
    'Asks for a passkey where the account has one that works on this domain, and emails a code where it has none. An address with no account gets one, signed in to right away: the address is proven later, when they have time, and no service is told it until then. On a site nobody has opened yet, the first takes `spec.setupKey`, and the rest are refused until it is set up. Until whoever opened it has verified their address, the key opens it again.',
  security: 'interaction',
  body: api.IdentificationCreate,
  responses: {
    201: { description: 'What to do next', schema: api.Identification },
    403: { description: 'The site is not set up yet, and this is not the key it is opened with', schema: api.Status },
    409: { description: 'Somebody has signed in to it already, maybe with another address: read it to see who', schema: api.Status },
    429: { description: 'A code was sent too recently, or too often', schema: api.Status },
  },
  async handle(context, body) {
    const interaction = await load(context)
    requirePhase(interaction, 'LoginRequired')
    const database = await db()
    const { site, request } = context
    const email = normalizeEmail(body.spec.email)
    if (!email) throw invalid('spec.email', 'Enter an email address, like name@example.com.')
    const answer = (next: api.Identification['status']['next'], resendAfter?: Date): api.Identification => ({
      apiVersion: GROUP_VERSION,
      kind: 'Identification',
      metadata: { name: interaction.uid, creationTimestamp: new Date().toISOString() },
      spec: { email },
      status: { next, resendAfterTimestamp: resendAfter?.toISOString() ?? null },
    })

    const known = await findAccountByEmail(database, site.tenant, email)
    const created = known
      ? undefined
      : await database.transaction(async (tx) => {
          const admitted = await admitAccount(tx, site, { key: body.spec.setupKey, services: context.services })
          const account = await createAccount(tx, site.tenant, { email, locale: localeOf(context) })
          if (!account) return undefined
          await admitted(account.id)
          // Together, or an address given up on would have an account that nobody is in.
          await signIn(tx, context, interaction, account.id)
          return account
        })
    if (created) return { status: 201, body: answer('SetUp'), cookies: rememberAccount(site, request, created) }
    if (known && (await passkeysHere(database, site, known.id)).length > 0) {
      return { status: 201, body: answer('Passkey') }
    }
    const { resendAfter } = await startEmailChallenge(database, site, interaction.uid, email, localeOf(context))
    return { status: 201, body: answer('EmailCode', resendAfter) }
  },
})

export const createInteractionEmailChallenge = defineRoute({
  method: 'POST',
  path: 'interactions/{name}/emailchallenge',
  verb: 'create',
  operationId: 'createInteractionEmailChallenge',
  summary: 'Email a sign-in code and link',
  description:
    'For someone whose account has no passkey, or who cannot use the one it has.',
  security: 'interaction',
  body: api.EmailChallengeCreate,
  responses: {
    201: { description: 'Sent', schema: api.EmailChallenge },
    429: { description: 'Sent too recently, or too often', schema: api.Status },
  },
  async handle(context, body) {
    const interaction = await load(context)
    requirePhase(interaction, 'LoginRequired')
    const email = normalizeEmail(body.spec.email)
    if (!email) throw invalid('spec.email', 'Enter an email address, like name@example.com.')
    const { expiresAt, resendAfter } = await startEmailChallenge(
      await db(),
      context.site,
      interaction.uid,
      email,
      localeOf(context)
    )
    const challenge: api.EmailChallenge = {
      apiVersion: GROUP_VERSION,
      kind: 'EmailChallenge',
      metadata: { name: interaction.uid, creationTimestamp: new Date().toISOString() },
      spec: { email },
      status: {
        expiresTimestamp: expiresAt.toISOString(),
        resendAfterTimestamp: resendAfter.toISOString(),
      },
    }
    return { status: 201, body: challenge }
  },
})

export const createInteractionPasskeyChallenge = defineRoute({
  method: 'POST',
  path: 'interactions/{name}/passkeychallenge',
  verb: 'create',
  operationId: 'createInteractionPasskeyChallenge',
  summary: 'Start signing in with a passkey, or adding one',
  description:
    '`Authenticate` before signing in; `Register` once signed in, to add a passkey for next time.',
  security: 'interaction',
  body: api.PasskeyChallengeCreate,
  responses: { 201: { description: 'Options for the browser', schema: api.PasskeyChallenge } },
  async handle(context, body) {
    const interaction = await load(context)
    const database = await db()
    const { purpose } = body.spec
    const key = `interaction:${interaction.uid}:${purpose.toLowerCase()}`
    let result
    if (purpose === 'Authenticate') {
      requirePhase(interaction, 'LoginRequired')
      result = await authenticationOptions(database, context.site, key)
    } else {
      result = await registrationOptions(database, context.site, key, await authenticatedAccount(context, interaction))
    }
    const challenge: api.PasskeyChallenge = {
      apiVersion: GROUP_VERSION,
      kind: 'PasskeyChallenge',
      metadata: { name: key, creationTimestamp: new Date().toISOString() },
      spec: { purpose },
      status: {
        options: result.options as unknown as Record<string, unknown>,
        expiresTimestamp: result.expiresAt.toISOString(),
      },
    }
    return { status: 201, body: challenge }
  },
})

export const createInteractionLogin = defineRoute({
  method: 'POST',
  path: 'interactions/{name}/login',
  verb: 'create',
  operationId: 'createInteractionLogin',
  summary: 'Sign in',
  description:
    'With the emailed code, the emailed link’s token, or a passkey answering an `Authenticate` challenge. The code or the link proves the address: an account nobody had proven it for is theirs from then on, its passkeys and everything signed in to it removed, which `status.account.passkeysRemoved` says.',
  security: 'interaction',
  body: api.LoginCreate,
  responses: interactionResponses,
  async handle(context, body) {
    const interaction = await load(context)
    requirePhase(interaction, 'LoginRequired')
    const database = await db()
    const { spec } = body

    if (spec.method === 'Passkey') {
      const { tenant } = context.site
      const { passkey, userVerified } = await verifyAuthentication(
        database,
        context.site,
        `interaction:${interaction.uid}:authenticate`,
        spec.credential as unknown as AuthenticationResponseJSON
      )
      // It may have been taken away while this was checking it, by whoever the
      // account's address turned out to belong to: then it opens nothing. So
      // both are held until the sign-in is kept, and it is not kept before.
      const account = await database.transaction(async (tx) => {
        if (!(await stillHeld(tx, tenant, passkey.accountId)) || !(await passkeyStands(tx, tenant, passkey.id))) return undefined
        await signIn(tx, context, interaction, passkey.accountId, { amr: userVerified ? ['pop', 'mfa'] : ['pop'] })
        return findAccount(tx, tenant, passkey.accountId)
      })
      if (!account) {
        throw new ApiError(410, 'Gone', 'That passkey was removed. Sign in with email instead.', {
          // Which of the things that can be gone it is: the page has the browser forget it.
          kind: 'Passkey',
          name: passkey.id,
        })
      }
      return signedIn(context, account, spec.locale)
    }

    const { tenant } = context.site
    const email =
      spec.method === 'EmailCode'
        ? await verifyEmailCode(database, tenant, interaction.uid, spec.code)
        : await verifyEmailLink(database, tenant, interaction.uid, spec.token)
    const { account, passkeysRemoved } = await proveEmail(database, tenant, email, {
      holder: interaction.session?.accountId,
      locale: spec.locale ?? localeOf(context),
      admit: (tx) => admitAccount(tx, context.site, { services: context.services }),
    })
    await database.transaction((tx) => signIn(tx, context, interaction, account.id, { amr: ['otp'], passkeysRemoved }))
    return signedIn(context, account, spec.locale)
  },
})

export const deleteInteractionLogin = defineRoute({
  method: 'DELETE',
  path: 'interactions/{name}/login',
  verb: 'delete',
  operationId: 'deleteInteractionLogin',
  summary: 'Start signing in again',
  description:
    'For somebody who mistyped their address, or found another person signed in to it. Nobody is any more, and who is signing in is asked again in another sign-in, for the same request: follow `status.returnTo`. An account that was made in this one is deleted, with all that was entered into it, unless its address was proven or somebody has ever signed in to it elsewhere. Any other account stays as it is.',
  security: 'interaction',
  responses: interactionResponses,
  async handle(context) {
    const { site } = context
    const interaction = await load(context)
    requirePhase(interaction, 'Authenticated', 'Restarted')
    const { login } = interaction.result ?? {}
    // It is the end of this one, rather than back to its beginning: another tab
    // may show the account it had, and nothing done there may reach the next.
    if (login) {
      await standing(await db(), { tenant: site.tenant, id: login.accountId }, { type: 'Interaction', id: interaction.uid }, async (tx) => {
        await keepResultWithin(tx, site.tenant, interaction, { restarted: true })
        // Signed in to with nothing proven, so made here: see `signIn`.
        if (!login.amr) await deleteUnused(tx, site.tenant, login.accountId)
      })
    }
    return { status: 200, body: await toInteraction(context, await load(context)), cookies: forgetGender(site) }
  },
})

export const readInteractionAccount = defineRoute({
  method: 'GET',
  path: 'interactions/{name}/account',
  verb: 'get',
  operationId: 'readInteractionAccount',
  summary: 'Read the account that just signed in',
  security: 'interaction',
  responses: { 200: { description: 'The account', schema: api.Account } },
  async handle(context) {
    const account = await authenticatedAccount(context, await load(context))
    return { status: 200, body: toApiAccount(account) }
  },
})

export const patchInteractionAccount = defineRoute({
  method: 'PATCH',
  path: 'interactions/{name}/account',
  verb: 'patch',
  operationId: 'patchInteractionAccount',
  summary: 'Finish setting up the account that just signed in',
  security: 'interaction',
  body: api.AccountPatch,
  contentTypes: ['application/merge-patch+json', 'application/json'],
  responses: { 200: { description: 'The account', schema: api.Account } },
  async handle(context, body) {
    const { site, request } = context
    const database = await db()
    const interaction = await load(context)
    const before = await authenticatedAccount(context, interaction)
    const account = await standing(database, before, { type: 'Interaction', id: interaction.uid }, (tx) => patchAccount(tx, before, body))
    // Done setting up: ask them to prove their address, when they get to it.
    // They can ask for it again from their account, so it stops nobody here.
    if (!account.emailVerified && isSetUp(account) && !(await verificationSent(database, site.tenant, account.id))) {
      await startEmailVerification(database, site, account.id, { locale: localeOf(context) }).catch((error: unknown) =>
        logError('[id] could not send the verification email', error)
      )
    }
    return { status: 200, body: toApiAccount(account), cookies: rememberAccount(site, request, account) }
  },
})

export const createInteractionPasskey = defineRoute({
  method: 'POST',
  path: 'interactions/{name}/passkeys',
  verb: 'create',
  operationId: 'createInteractionPasskey',
  summary: 'Add a passkey for the account that just signed in',
  security: 'interaction',
  body: api.PasskeyCreate,
  responses: { 201: { description: 'The passkey', schema: api.Passkey } },
  async handle(context, body) {
    const interaction = await load(context)
    const account = await authenticatedAccount(context, interaction)
    const passkey = await verifyRegistration(
      await db(),
      context.site,
      `interaction:${interaction.uid}:register`,
      account,
      body.spec.credential as unknown as RegistrationResponseJSON,
      {
        displayName: body.spec.displayName,
        userAgent: context.request.headers.get('user-agent') ?? undefined,
        by: { type: 'Interaction', id: interaction.uid },
      }
    )
    return { status: 201, body: toApiPasskey(context.site, passkey) }
  },
})

export const createInteractionConsent = defineRoute({
  method: 'POST',
  path: 'interactions/{name}/consent',
  verb: 'create',
  operationId: 'createInteractionConsent',
  summary: 'Agree to share some of what a service asked for',
  description:
    'Scopes left out are refused, but for those it always shares (`required`), and the service is not given them until it asks for consent again (`prompt=consent`), or the person removes its access and signs in again. Follow `status.returnTo`.',
  security: 'interaction',
  body: api.ConsentCreate,
  responses: interactionResponses,
  async handle(context, body) {
    const { provider, site, services } = context
    const interaction = await load(context)
    requirePhase(interaction, 'ConsentRequired')
    const accountId = interaction.session!.accountId!
    const client = await clientOf(provider, interaction)

    const missing = await scopesToAsk(provider, interaction)
    const available = new Set(
      (
        await decideRelease(site, {
          user: { name: accountId },
          client: { ...client, ours: isOursById(site, services, client.id) },
          scopes: missing,
          purpose: 'Consent',
        })
      ).scopes
    )
    const chosen = new Set(body.spec.scopes)
    const granted = missing.filter(
      (scope) => isAlwaysShared(services, client.id, scope, available) || (available.has(scope) && chosen.has(scope))
    )
    const refused = missing.filter((scope) => !granted.includes(scope))

    const grant = interaction.grantId
      ? await provider.Grant.find(interaction.grantId)
      : new provider.Grant({ accountId, clientId: client.id })
    if (!grant) throw new ApiError(410, 'Gone', 'This sign-in has expired. Start again.')
    if (granted.length) grant.addOIDCScope(granted.join(' '))
    // Asked again: what they share now is no longer refused.
    const stillRefused = grant
      .getRejectedOIDCScope()
      .split(' ')
      .filter((scope) => scope && !granted.includes(scope))
    ;(grant as { rejected?: unknown }).rejected = undefined
    const rejected = [...new Set([...stillRefused, ...refused])]
    if (rejected.length) grant.rejectOIDCScope(rejected.join(' '))
    // For as long as what they share is kept here: see `ttl` in provider.ts.
    await retentionAt(site)
    // Their yes, and nobody else's: none is kept once the account is somebody's who never gave it.
    // With the sign-in it was given in: one that was cancelled first leaves none behind.
    await standing(await db(), { tenant: site.tenant, id: accountId }, { type: 'Interaction', id: interaction.uid }, async (tx) => {
      const grantId = await saveGrantWithin(tx, site.tenant, grant)
      await keepResultWithin(tx, site.tenant, interaction, { ...interaction.lastSubmission, consent: { grantId } })
    })
    return {
      status: 200,
      body: await toInteraction(context, await load(context)),
    }
  },
})

export const interactionRoutes: Route[] = [
  readInteraction,
  deleteInteraction,
  createInteractionIdentification,
  createInteractionEmailChallenge,
  createInteractionPasskeyChallenge,
  createInteractionLogin,
  deleteInteractionLogin,
  readInteractionAccount,
  patchInteractionAccount,
  createInteractionPasskey,
  createInteractionConsent,
]
