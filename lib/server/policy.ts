import { AsyncLocalStorage } from 'node:async_hooks'
import { and, eq, gt, lt, sql } from 'drizzle-orm'
import {
  BundleRejectedError,
  createPolicy,
  jsonLinesLogger,
  PolicyUnavailableError,
  type DecisionLogger,
  type Disclosure,
  type EngineName,
  type Policy,
  type PolicyOptions,
  type PolicySource,
} from '@fairgarden/policy'
import { drizzleRevisions, toRow } from '@fairgarden/policy/drizzle'
import { colorCalled, type Colored } from '@fairgarden/id/lib/tag/colors'
import { getConfig } from './config.ts'
import { db } from './db.ts'
import { ApiError } from './errors.ts'
import { LIFETIME_DAYS } from './lifetimes.ts'
import { logError, withoutValuesFrom } from './log.ts'
import { policies, receivingAt } from './policy-deliveries.ts'
import { isOfficeByName } from './position-names.ts'
import { grants, policyDecisions, policyRevisions, type VerifiedDetail } from './schema.ts'
import type { Site } from './site.ts'

/**
 * Every authorization decision this service makes, through
 * `@fairgarden/policy`. Two kinds of rule make them.
 *
 * Who may see and change an account is this service's own rule, below, and
 * nobody's policy changes it: only whoever it belongs to. One detail of it, a
 * name or an address, is checked by whoever the organization's documents let,
 * and put right and locked: `mayDo` asks them. See checks.ts.
 *
 * What another service is given from an account is the organization's to say,
 * in its documents: the policy there that answers the standard
 * `accounts.fairgarden.org/policies/sharing` is asked of each thing a service
 * asks for. They decide as they are now, where procedure has delivered them,
 * or else as this service was deployed with them. Where they say nothing of
 * it, it is up to the person alone.
 *
 * Which services may have something sent to somebody is the organization's to
 * say as well: `accounts.fairgarden.org/policies/writing`. The service that
 * delivers for all of them is told how to reach a person, who is not asked,
 * and only where that answers yes: see api-contacts.ts.
 *
 * Which positions there are, and who may write down who holds one, is theirs
 * too: `authorities.fairgarden.org/policies/positions` and `position-keeping`.
 * See position-keeping.ts.
 *
 * Every decision on what is allowed is recorded in `id_policy_decisions` for audits, labelled
 * with the revision that made it, and every revision in
 * `id_policy_revisions`, so the two can be read side by side. That somebody may
 * be written to is in `id_contact_uses` instead, once for each service. If a decision
 * cannot be made, the answer is no.
 */

/**
 * `authz`: may this person do this to this resource? The attributes are a
 * Kubernetes SubjectAccessReview's, so policies written for one read the same.
 */
export interface AuthorizationInput {
  /** The site it is asked on: a tenant's hostname. Its rows are the only ones the request may reach. */
  tenant: string
  user: {
    /** The account ID, or null for someone not signed in. */
    name: string | null
    authenticated: boolean
  }
  verb: 'get' | 'list' | 'create' | 'update' | 'patch' | 'delete' | 'deletecollection'
  resource: {
    group: string
    version: string
    resource: string
    subresource?: string
    name?: string
    /** Whose object it is, where it belongs to someone. */
    owner?: string
  }
}

/**
 * `release`: which of these scopes may this service be given at all, and why
 * not the others? The reasons are shown to the person on the consent screen,
 * so what the policy keeps from a service is never a mystery.
 */
export interface ReleaseInput {
  /** The site the person is signing in on: a tenant's hostname. */
  tenant: string
  user: { name: string }
  client: {
    id: string
    name: string
    /** Whether the organization runs it itself: see `isOurs`. */
    ours: boolean
  }
  scopes: string[]
  /** `Preview` while the consent screen is shown, `Consent` when the answer is recorded, `Release` each time what they agreed to is given out. */
  purpose: 'Preview' | 'Consent' | 'Release'
}

/** What a standard of the organization's documents is asked with. */
interface Asked<Facts> {
  tenant: string
  facts: Facts
}

/** What a policy about somebody's details calls each of them. */
export const CHECKED = { legal_name: 'legal-name', preferred_name: 'preferred-name', mailing_address: 'address', residential_address: 'residence' } as const satisfies Record<VerifiedDetail, string>

/**
 * May whoever is signed in do something to a detail of somebody else's? `user`
 * is who asks, for their log. Whose detail it is, and what it reads, the
 * documents are not told, and it is not kept with the decision.
 */
interface AskedOfDetail<Facts = unknown> extends Asked<{ roles: string[]; 'which-detail': string } & Facts> {
  user: { name: string }
  /** `Show` for which pages to offer, `Read` as a detail is opened, `Act` each time something is done to one. */
  purpose: 'Show' | 'Read' | 'Act'
}
type Permission = { allow?: boolean; reasons?: Record<string, string>; missing?: string[] }

/** Every way there is for something to reach somebody, as a policy names it. */
export type HowItGoes = 'email' | 'mail' | 'certified-mail' | 'in-person'

type IdDecisions = {
  authz: { input: AuthorizationInput; result: { allow: boolean; reason?: string } }
  release: { input: ReleaseInput; result: Release }
  /** May this one detail go to this service, if they agree to it? */
  sharing: {
    input: Asked<{ 'which-detail': string; 'person-agreed': boolean; 'service-is-ours': boolean }>
    result: Permission
  }
  /** May somebody with these roles say that this detail of somebody else's was checked? */
  verifying: { input: AskedOfDetail; result: Permission }
  /** May they put it right, where the person asked about it, and where nobody did? */
  correcting: { input: AskedOfDetail<{ 'person-asked': boolean }>; result: Permission }
  /** May they lock it, so that changing it has to be asked for? */
  locking: { input: AskedOfDetail; result: Permission }
  /** What color is the name tag of somebody with these roles, and for which of them? It is about nobody in particular, as far as this knows. */
  'name-tag': { input: Asked<{ roles: string[] }>; result: { terms?: Record<string, unknown> } }
  /** May this service have something sent to somebody, this way? `user` is who it is for, for the record. */
  writing: {
    input: Asked<{ 'which-service': string; 'how-it-goes': HowItGoes; 'service-is-ours': boolean }> & { user: { name: string } }
    result: Permission
  }
  /** Which positions there are, and who sits on what. */
  positions: { input: Asked<Record<never, never>>; result: { terms?: Record<string, unknown> } }
  bodies: { input: Asked<Record<never, never>>; result: { terms?: Record<string, unknown> } }
  /** May somebody with these roles write down who holds this position, where no meeting says so? */
  'position-keeping': {
    input: Asked<{ roles: string[]; position: { id: string; title: string }; elected: boolean }> & Pick<AskedOfDetail, 'user' | 'purpose'>
    result: Permission
  }
  /** How long what somebody did here is kept. */
  retention: { input: Asked<Record<never, never>>; result: { terms?: Record<string, unknown> } }
}

const STANDARDS = {
  sharing: 'accounts.fairgarden.org/policies/sharing',
  verifying: 'accounts.fairgarden.org/policies/verifying',
  correcting: 'accounts.fairgarden.org/policies/correcting',
  locking: 'accounts.fairgarden.org/policies/locking',
  'name-tag': 'accounts.fairgarden.org/policies/name-tag',
  writing: 'accounts.fairgarden.org/policies/writing',
  retention: 'accounts.fairgarden.org/policies/retention',
  positions: 'authorities.fairgarden.org/policies/positions',
  bodies: 'authorities.fairgarden.org/policies/bodies',
  'position-keeping': 'authorities.fairgarden.org/policies/position-keeping',
} as const

export interface Decision {
  allowed: boolean
  reason?: string
}

export interface Release {
  /** The scopes this service may be offered. */
  scopes: string[]
  /** Why each withheld scope was, in words the person is shown. */
  reasons: Record<string, string>
}

/**
 * What each scope is of somebody, as a policy names it, where that is not the
 * scope's own name: `membership`. A service is given it only where the
 * documents allow every one of them.
 */
const DETAILS: Readonly<Record<string, readonly string[]>> = {
  residential_address: ['residence'],
  // What a service may not have, it may not show.
  email_shown: ['email'],
  phone_shown: ['phone'],
  // Documents from when there was one name know it as part of the profile. Where
  // they name what a service may have and leave the rest unsaid, they answer
  // that something is missing about this word, which is a no: nobody is given
  // it, a service of the organization's own neither, until they say. Where they
  // name only what they keep back, they say yes to it as to any other, so one
  // that keeps the profile from a service keeps this too.
  legal_name: ['profile', 'legal-name'],
}
/** What the documents have a name for: see the standard. */
const NAMED: ReadonlySet<string> = new Set(['email', 'profile', 'legal-name', 'phone', 'address', 'residence', 'membership'])
/** What they call anything else, which a service of the organization's own keeps, where they do not know its name. */
const ANOTHER = 'another'
const detailsOf = (scope: string): readonly string[] => DETAILS[scope] ?? [scope.replaceAll('_', '-')]

/** What tells a service nothing of somebody but that it is them: signing in, and staying so. */
const NO_DETAIL = ['openid', 'offline_access']

/** Where the documents say no, and not why. */
const UNSAID = 'The organization’s policy does not allow it.'
const UNSETTLED = 'The organization’s policy asks something of it that this site cannot tell.'

/** Whether a reason is only that there is none: for the record, and for a page to say in the language it is in. */
export const isUnexplained = (reason: string | undefined): boolean => reason === UNSAID || reason === UNSETTLED

/** Whether somebody's roles say that they are an officer, by any of the names there are for one: whoever is given the first position is to be able to do what an officer does. */
const isOfficer = ({ facts: { roles } }: { facts: { roles: string[] } }): boolean => roles.some(isOfficeByName)

/**
 * This service's own rules. Anyone may ask who they are and read the mock
 * mailbox (which is only there locally); everything else needs someone signed
 * in, acting on their own things.
 */
const builtIn: PolicyOptions<IdDecisions>['builtIn'] = {
  authz: ({ user, resource }) => {
    if (resource.resource === 'sessions' || resource.resource === 'mockmessages') return { allow: true }
    if (!user.authenticated) return { allow: false, reason: 'Sign in first.' }
    if (resource.owner !== undefined && resource.owner !== user.name) {
      return { allow: false, reason: 'That belongs to someone else.' }
    }
    return { allow: true }
  },
  release: async ({ tenant, client, scopes }, ask) => {
    const released: Release = { scopes: [], reasons: {} }
    // Each asked once, whichever scopes it is part of: every answer is on record.
    const answers = new Map<string, IdDecisions['sharing']['result']>()
    const about = async (detail: string) => {
      const known = answers.get(detail)
      if (known) return known
      // As if they agree to it: nothing goes anywhere until they have.
      const asked = (called: string) => ask('sharing', { tenant, facts: { 'which-detail': called, 'person-agreed': true, 'service-is-ours': client.ours } })
      const byName = await asked(detail)
      const answer = byName.allow !== true && !NAMED.has(detail) && byName.missing?.includes('which-detail') ? await asked(ANOTHER) : byName
      answers.set(detail, answer)
      return answer
    }
    for (const scope of scopes) {
      const refused: IdDecisions['sharing']['result'][] = []
      for (const detail of NO_DETAIL.includes(scope) ? [] : detailsOf(scope)) {
        const answer = await about(detail)
        if (answer.allow !== true) refused.push(answer)
      }
      if (refused.length === 0) released.scopes.push(scope)
      else {
        const reasons = new Set(refused.flatMap(({ reasons = {} }) => Object.values(reasons)))
        released.reasons[scope] = [...reasons].join(' ') || (refused.some(({ missing = [] }) => missing.length > 0) ? UNSETTLED : UNSAID)
      }
    }
    return released
  },
  // Where the documents say nothing.
  sharing: () => ({ allow: true }),
  verifying: (input) => ({ allow: isOfficer(input) }),
  correcting: (input) => ({ allow: isOfficer(input) && input.facts['person-asked'] }),
  locking: () => ({ allow: false }),
  'name-tag': () => ({ terms: {} }),
  writing: () => ({ allow: true }),
  retention: () => ({ terms: {} }),
  positions: () => ({ terms: {} }),
  bodies: () => ({ terms: {} }),
  'position-keeping': (input) => ({ allow: isOfficer(input) }),
}

const revisions = drizzleRevisions(db, policyRevisions)

/** What is read, and decided about nobody. */
const STATEMENTS = ['retention', 'positions', 'bodies']

/**
 * The decision log, with the tenant each decision was made for, which every
 * input here names, so a person's decisions are read back from their own
 * site's alone. How long things are kept is read, and decided about nobody; and
 * which pages to offer somebody opens none of them, and is asked on every one.
 */
const decisionLog: DecisionLogger = async (entry) => {
  const { tenant, purpose } = (entry.input ?? {}) as { tenant?: unknown; purpose?: unknown }
  if ((STATEMENTS.some((what) => entry.path.endsWith(`/${what}/decision`)) || purpose === 'Show') && entry.error === undefined) return
  // One for each email there is would bury the rest: when somebody was last written to, and for whom, is kept by itself.
  if (entry.path.endsWith('/writing/decision') && (entry.result as Permission | undefined)?.allow === true) return
  if (typeof tenant !== 'string') throw new Error(`The ${entry.path} decision names no tenant`)
  await (await db()).insert(policyDecisions).values({ ...toRow(entry), tenant })
}

/**
 * The color of a name tag lets nobody do anything, and is asked with the roles
 * of somebody else, which are kept nowhere here: that is in no log.
 */
const butColors =
  (log: DecisionLogger): DecisionLogger =>
  (entry) =>
    entry.path.endsWith('/name-tag/decision') ? undefined : log(entry)

/** What was decided and is not on record yet, by what puts it there. */
const unsettled = new AsyncLocalStorage<(() => unknown)[]>()

/**
 * Decide what is for something that may still not come about, which is then
 * tried again: with `keep`, once it has, what was decided goes on record. One
 * that could not be made is there at once.
 */
export const decidedFor = async <T>(decide: () => Promise<T>): Promise<{ result: T; keep: () => Promise<void> }> => {
  const waiting: (() => unknown)[] = []
  const result = await unsettled.run(waiting, decide)
  return {
    result,
    keep: async () => {
      for (const one of await Promise.allSettled(waiting.map(async (log) => log()))) if (one.status === 'rejected') logError('[id] a decision could not be put on record', one.reason)
    },
  }
}
const onceSettled =
  (logger: DecisionLogger): DecisionLogger =>
  (entry) => {
    const waiting = unsettled.getStore()
    if (!waiting || entry.error !== undefined) return logger(entry)
    waiting.push(() => logger(entry))
  }

const policyFrom = (source: PolicySource | undefined): Policy<IdDecisions> => {
  const { policyLog } = getConfig()
  return createPolicy<IdDecisions>({
    name: 'fairgarden/id',
    standards: STANDARDS,
    source,
    builtIn,
    loggers: [withoutValuesFrom(decisionLog), ...(policyLog.stdout ? [jsonLinesLogger()] : [])]
      .map(onceSettled)
      .map(butColors),
    onRevision: withoutValuesFrom(revisions.record),
    labels: { service: 'id' },
  })
}

let deployed: Policy<IdDecisions> | undefined
/** What this service was deployed with. */
const asDeployed = (): Policy<IdDecisions> => (deployed ??= policyFrom(getConfig().policy.source))

const delivered = new WeakMap<PolicySource, Policy<IdDecisions>>()

/** What a site goes by: the organization's documents as they are now, where procedure has delivered them since this service was deployed. */
const policyAt = async (site: Site): Promise<Policy<IdDecisions>> => {
  const source = await policies.sourceFor(receivingAt(site))
  if (!source) return asDeployed()
  const policy = delivered.get(source) ?? policyFrom(source)
  delivered.set(source, policy)
  return policy
}

const deciding = async <T>(decision: Promise<T>): Promise<T> => {
  try {
    return await decision
  } catch (error) {
    if (!(error instanceof PolicyUnavailableError)) throw error
    logError('[id] policy could not be evaluated', error.cause)
    throw new ApiError(503, 'ServiceUnavailable', 'Authorization is unavailable. Try again shortly.')
  }
}

export const authorize = async (input: AuthorizationInput): Promise<Decision> => {
  const { allow, reason } = await deciding(asDeployed().decide('authz', input))
  return { allowed: allow, ...(reason ? { reason } : {}) }
}

export const decideRelease = async (site: Site, input: Omit<ReleaseInput, 'tenant'>): Promise<Release> => {
  const policy = await policyAt(site)
  const released = await deciding(policy.decide('release', { tenant: site.tenant, ...input }))
  if (Date.now() - (swept.get(site.tenant) ?? 0) >= DAY_MS) {
    swept.set(site.tenant, Date.now())
    sweep(site).catch((error: unknown) => logError('[id] sweeping old decisions failed', error))
  }
  return released
}

/** What may be done to somebody else's detail, by whoever is signed in. */
export interface DetailQuestion {
  user: string
  roles: string[]
  detail: VerifiedDetail
  purpose: AskedOfDetail['purpose']
  /** Whether whose detail it is asked for this. */
  personAsked?: boolean
}

/** Asked of the organization's documents again each time, as who they leave it to can be another by then. */
export const mayDo = async (site: Site, act: 'verifying' | 'correcting' | 'locking', { user, roles, detail, purpose, personAsked = false }: DetailQuestion): Promise<boolean> => {
  const asked = { tenant: site.tenant, user: { name: user }, purpose }
  const facts = { roles, 'which-detail': CHECKED[detail] }
  const policy = await policyAt(site)
  const { allow } = await deciding(
    act === 'correcting' ? policy.decide('correcting', { ...asked, facts: { ...facts, 'person-asked': personAsked } }) : policy.decide(act, { ...asked, facts })
  )
  return allow === true
}

/** Whether a service may have something sent to somebody, by the organization's documents as they are now, and why not. */
export const mayWrite = async (site: Site, { account, service, how, ours }: { account: string; service: string; how: HowItGoes; ours: boolean }): Promise<Decision> => {
  const { allow, reasons = {} } = await deciding((await policyAt(site)).decide('writing', { tenant: site.tenant, user: { name: account }, facts: { 'which-service': service, 'how-it-goes': how, 'service-is-ours': ours } }))
  return allow === true ? { allowed: true } : { allowed: false, reason: Object.values(reasons).join(' ') || UNSAID }
}

/**
 * The color of the name tag of somebody with these roles, by the
 * organization's documents as they are now: white where they say nothing, or
 * something that isn't known here. White is for no role. Undefined where the documents could
 * not be asked, for nobody to be given a tag in the wrong color.
 */
export const tagColorFor = async (site: Site, roles: string[]): Promise<Colored | undefined> => {
  try {
    const { terms = {} } = await (await policyAt(site)).decide('name-tag', { tenant: site.tenant, facts: { roles } })
    const color = colorCalled(terms.color)
    const role = typeof terms.role === 'string' ? terms.role.replace(/\s+/g, ' ').trim() : ''
    return { color, role: color === 'White' ? null : role || null }
  } catch (error) {
    if (!(error instanceof PolicyUnavailableError)) throw error
    logError('[id] the color of a name tag could not be decided', error.cause)
    return undefined
  }
}

/** A position as the organization's documents have it. */
export interface SaidPosition {
  id: string
  title: string
  /** Whether somebody is elected to it. */
  elected: boolean
  /** What it sits on, by the names that `bodies` has. */
  on: string[]
  /** For how many years. */
  term?: number
  /** How many there are of it, where they say. */
  seats?: number
}
/** Something people sit on, and what it is called. */
export interface SaidBody {
  id: string
  name: string
}

const text = (value: unknown): string | undefined => (typeof value === 'string' && value.trim() !== '' && value.length <= 200 ? value.replace(/\s+/g, ' ').trim() : undefined)
const number = (value: unknown): number | undefined => (typeof value === 'number' && value > 0 ? value : undefined)

/** Every position the documents have, in their order: none where they say nothing of any, or there are none. */
export const positionsSaid = async (site: Site): Promise<SaidPosition[]> => {
  const { terms = {} } = await deciding((await policyAt(site)).decide('positions', { tenant: site.tenant, facts: {} }))
  if (!Array.isArray(terms.positions)) return []
  return (terms.positions as Record<string, unknown>[]).flatMap((said) => {
    const [id, title, term, seats] = [text(said?.id), text(said?.title), number(said?.term), number(said?.seats)]
    if (id === undefined || title === undefined) return []
    const on = Array.isArray(said.on) ? said.on.filter((body): body is string => typeof body === 'string') : []
    return [{ id, title, elected: said.elected === true, on, ...(term === undefined ? {} : { term }), ...(seats === undefined ? {} : { seats }) }]
  })
}

/** What the documents call everything that people sit on. */
export const bodiesSaid = async (site: Site): Promise<SaidBody[]> => {
  const { terms = {} } = await deciding((await policyAt(site)).decide('bodies', { tenant: site.tenant, facts: {} }))
  if (!Array.isArray(terms.bodies)) return []
  return (terms.bodies as Record<string, unknown>[]).flatMap((said) => {
    const [id, name] = [text(said?.id), text(said?.name)]
    return id === undefined || name === undefined ? [] : [{ id, name }]
  })
}

/** Whether somebody with these roles may write down who holds a position, by the documents as they are now. */
export const mayKeepPosition = async (
  site: Site,
  { user, roles, position, elected, purpose }: { user: string; roles: string[]; position: { id: string; title: string }; elected: boolean; purpose: AskedOfDetail['purpose'] }
): Promise<Decision> => {
  const { allow, reasons = {} } = await deciding((await policyAt(site)).decide('position-keeping', { tenant: site.tenant, user: { name: user }, purpose, facts: { roles, position: { id: position.id, title: position.title }, elected } }))
  return allow === true ? { allowed: true } : { allowed: false, reason: Object.values(reasons).join(' ') || UNSAID }
}

/**
 * Which of what somebody agreed to a service is given now: they may have
 * agreed before the organization's documents said otherwise. Where that
 * cannot be decided it is told who they are and no more, so they can still
 * sign in.
 */
export const stillReleased = async (site: Site, input: Omit<ReleaseInput, 'tenant' | 'purpose'>): Promise<string[]> => {
  const details = input.scopes.filter((scope) => !NO_DETAIL.includes(scope))
  if (details.length === 0) return input.scopes
  try {
    return (await decideRelease(site, { ...input, purpose: 'Release' })).scopes
  } catch (error) {
    if (!(error instanceof ApiError)) throw error
    return input.scopes.filter((scope) => NO_DETAIL.includes(scope))
  }
}

export interface Retention {
  /** What they let a service have. */
  sharedDays: number
  /** What was decided about their account. */
  decisionsDays: number
}

const settled = new Map<string, Retention>()

/** How long things are kept on a site, as this service last worked that out: for where nothing can be waited for. */
export const retentionLast = (tenant: string): Retention => settled.get(tenant) ?? { sharedDays: LIFETIME_DAYS.grant, decisionsDays: getConfig().policyLog.retentionDays }

/**
 * How long things are kept on a site: as long as this service would, and no
 * longer than the organization's documents say. Where those cannot be read,
 * no longer than they last said.
 */
export const retentionAt = async (site: Site): Promise<Retention> => {
  const { tenant } = site
  try {
    const { terms = {} } = await (await policyAt(site)).decide('retention', { tenant, facts: {} })
    const within = (days: number, said: unknown) => (typeof said === 'number' && said > 0 ? Math.min(days, said) : days)
    const retention = {
      sharedDays: within(LIFETIME_DAYS.grant, terms['sharing-days']),
      decisionsDays: within(getConfig().policyLog.retentionDays, terms['decision-days']),
    }
    settled.set(tenant, retention)
    return retention
  } catch (error) {
    if (!(error instanceof PolicyUnavailableError)) throw error
    return retentionLast(tenant)
  }
}

const DAY_MS = 24 * 60 * 60 * 1000
const swept = new Map<string, number>()

/**
 * With the first decision here and then once a day, forget what was decided
 * longer ago than a site keeps it, and end what was shared for longer than it
 * is kept now: it was agreed to before the documents said so. The rest is
 * swept with everything else that is over: see `adapter.ts`.
 */
export const sweep = async (site: Site): Promise<void> => {
  const { tenant } = site
  const { decisionsDays, sharedDays } = await retentionAt(site)
  const database = await db()
  await database.delete(policyDecisions).where(and(eq(policyDecisions.tenant, tenant), lt(policyDecisions.decidedAt, sql`now() - ${decisionsDays} * interval '1 day'`)))
  const end = sql`${grants.issuedAt} + ${sharedDays} * interval '1 day'`
  await database.update(grants).set({ expiresAt: end }).where(and(eq(grants.tenant, tenant), gt(grants.expiresAt, end)))
}

/** This service's own rules, described as an organization's policy describes its own. */
export const OWN: Disclosure['packages'][number] = {
  name: 'fairgarden.id',
  title: 'Your account',
  description: 'Who may see and change an account, and what each service may be offered from it when you sign in.',
  related: [],
  decisions: [
    {
      name: 'authz',
      path: 'fairgarden/id/authz',
      title: 'Who may see and change an account',
      description: 'Only you can see or change your account, your passkeys and the services you share with. Somebody who may check details here sees one that you ask about, and changes one only where the organization’s own policy lets them.',
      related: [],
    },
    {
      name: 'release',
      path: 'fairgarden/id/release',
      title: 'What a service may ask you for',
      description: 'A service is offered everything it asks for that the organization’s own policy allows. You choose what to share.',
      related: [],
    },
  ],
  sources: [],
}

const BUILT_IN: Disclosure = { revision: 'builtin', organization: {}, layers: [], data: {}, packages: [OWN] }

/**
 * The organization's policies this service is about, wherever they are kept:
 * what an account is, and what is done with what is known of somebody. Its
 * page says them with what the service keeps, and is a privacy policy,
 * whatever it is called here.
 */
export const ABOUT = ['accounts.fairgarden.org/policies/', 'documents.fairgarden.org/policies/personal-information', 'documents.fairgarden.org/policies/membership-list'] as const

/** What it asks of the organization's policy, and the name a policy says it is shown by. */
export const OURS = ['fairgarden/id', ...Object.values(STANDARDS).map((standard) => `org/fairgarden/${standard.split('.')[0]}/policies/${standard.split('/').pop()}`)]

export interface PolicyState {
  engine: EngineName
  /** When this service first ran it; only for a past revision. */
  firstUsedAt?: Date
  /** What it decides, and the rules; absent when an OPA server holds them, or the bundle was refused. */
  disclosure?: Disclosure
  /** Why the organization's bundle is not being run: unsigned, or not signed by the organization. */
  refused?: string
  /**
   * It could not be read at all — unreachable, missing, corrupt. What went
   * wrong is logged here, not told to whoever asks: it can name private paths
   * and URLs.
   */
  unavailable?: true
}

/**
 * The policy in force, for showing to the people it governs. Reading it asks
 * nothing of the policy, so it can be read even when the policy is refused
 * and nothing else can be decided.
 */
export const currentPolicy = async (site: Site): Promise<PolicyState> => stateOf(await policyAt(site))

const stateOf = async (running: Policy<IdDecisions>): Promise<PolicyState> => {
  if (running.engine === 'builtin') return { engine: 'builtin', disclosure: BUILT_IN }
  try {
    const disclosure = await running.disclose()
    return { engine: running.engine, disclosure }
  } catch (error) {
    return { engine: running.engine, ...whyNotRead(error) }
  }
}

/**
 * The same with its bundle: the whole of the organization's policy in the
 * file its distribution built, which any opa reads. There is one wherever a
 * bundle decides, and none for the built-in rules or an OPA server.
 */
export const currentBundle = async (site: Site): Promise<PolicyState & { bundle?: Uint8Array }> => {
  const running = await policyAt(site)
  const state = await stateOf(running)
  if (state.engine !== 'bundle' || !state.disclosure) return state
  try {
    return { ...state, bundle: await running.bundle() }
  } catch (error) {
    return { engine: state.engine, ...whyNotRead(error) }
  }
}

const hasDecidedBy = async (tenant: string, revision: string): Promise<boolean> => {
  const [one] = await (await db())
    .select({ id: policyDecisions.id })
    .from(policyDecisions)
    .where(and(eq(policyDecisions.tenant, tenant), sql`${policyDecisions.labels} ->> 'revision' = ${revision}`))
    .limit(1)
  return one !== undefined
}

const whyNotRead = (error: unknown): Pick<PolicyState, 'refused' | 'unavailable'> => {
  // Refusing it is the organization's key speaking, which anyone may hear.
  if (error instanceof BundleRejectedError) return { refused: error.message }
  logError('[id] the policy could not be read', error)
  return { unavailable: true }
}

/**
 * A revision of the organization's policy this service has run, for reading
 * a past decision beside the rules that made it. Each is kept as soon as it
 * is first loaded. Where a deployment serves several sites, it is one that has
 * decided something on this one: what another organization adopted is not this
 * one's to show.
 */
export const pastPolicy = async (site: Pick<Site, 'tenant' | 'single'>, revision: string): Promise<PolicyState | undefined> => {
  if (revision === 'builtin') return { engine: 'builtin', disclosure: BUILT_IN }
  if (!site.single && !(await hasDecidedBy(site.tenant, revision))) return undefined
  const found = await revisions.find(revision)
  if (!found) return undefined
  const { firstUsedAt, ...disclosure } = found
  return { engine: 'bundle', disclosure, firstUsedAt }
}
