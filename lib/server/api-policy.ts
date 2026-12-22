import { bundleForAnyone, forAnyone, pagesIn, withLatest, type Disclosure } from '@fairgarden/policy'
import { GROUP_VERSION } from '@fairgarden/id/lib/api/group'
import * as api from '@fairgarden/id/lib/api/schemas'
import { nameIn } from '@fairgarden/id/lib/names'
import { defineRoute, type Route, type RouteContext } from './api-route.ts'
import { ACCOUNT_CLIENT_ID, getConfig } from './config.ts'
import { ApiError } from './errors.ts'
import { LIFETIME_DAYS } from './lifetimes.ts'
import { ABOUT, currentBundle, currentPolicy, latestPolicy, pastPolicy, type PolicyState } from './policy.ts'
import type { Site } from './site.ts'

const UNREADABLE = 'The policy could not be read. Nothing it decides can be done until it can.'

/** What this service decides, and is about, which is what it shows: the rest of the organization's policy is for whoever keeps that to show, and to whom. */
const whomAt = ({ tenant }: Pick<Site, 'tenant'>) => ({ standards: ABOUT, tenant })
const ours = () => [getConfig().policy.package.replaceAll('.', '/')]

/** What a person is owed on what is kept about them, that no rule says: who has it, and for how long. */
const privacyAt = ({ site, services, locale }: Pick<RouteContext, 'site' | 'services' | 'locale'>): NonNullable<api.Policy['spec']['privacy']> => ({
  keeper: nameIn(site, locale),
  signedInDays: LIFETIME_DAYS.session,
  sharedDays: LIFETIME_DAYS.grant,
  decisionsDays: getConfig().policyLog.retentionDays,
  services: services
    .filter(({ id }) => id !== ACCOUNT_CLIENT_ID)
    .map((service) => ({ name: service.id, displayName: nameIn(service, locale), ...(service.url ? { url: service.url } : {}), keepsDetails: Object.keys(service.claims).length > 0 })),
})

/** The policy in force, as the API describes it to anyone. */
export const toApiPolicy = (
  { engine, disclosure: whole, refused, unavailable, firstUsedAt }: PolicyState,
  site: Site,
  name = 'current',
  { latest, past = false, privacy }: { latest?: Disclosure; past?: boolean; privacy?: api.Policy['spec']['privacy'] } = {}
): api.Policy => {
  // The built-in rules are id's own, and say so of themselves.
  const disclosure =
    !whole || whole.revision === 'builtin' ? whole : latest && !past ? withLatest(whole, latest, ours(), whomAt(site)) : forAnyone(whole, ours(), { ...whomAt(site), latest })
  return {
    apiVersion: GROUP_VERSION,
    kind: 'Policy',
    metadata: { name, ...(firstUsedAt ? { creationTimestamp: firstUsedAt.toISOString() } : {}) },
    spec: {
      engine,
      ...(disclosure && disclosure.revision !== 'builtin' ? { revision: disclosure.revision } : {}),
      ...(disclosure?.commit ? { commit: disclosure.commit } : {}),
      organization: disclosure?.organization ?? {},
      layers: disclosure?.layers ?? [],
      packages: disclosure?.packages.map(({ page: _page, ...pkg }) => pkg) ?? [],
      pages: disclosure ? pagesIn(disclosure) : [],
      ...(disclosure?.withheld ? { withheld: disclosure.withheld } : {}),
      settings: disclosure?.data ?? {},
      ...(privacy ? { privacy } : {}),
    },
    status: {
      phase: refused ? 'Refused' : unavailable ? 'Unavailable' : disclosure ? 'Active' : 'Undisclosed',
      ...(refused ? { message: refused } : {}),
      ...(unavailable ? { message: UNREADABLE } : {}),
      signature: disclosure?.signature ?? null,
    },
  }
}

/** The last bundle that was asked for on each site, as anyone may have it: it is taken apart for that once, and not each time. */
const shared = new Map<string, { of: string; file: Uint8Array }>()
const MOST_SHARED = 20

/**
 * Next decodes route params already; a name that still decodes was sent
 * encoded twice. One that does not — a stray `%` — is taken as it is.
 */
const decoded = (name: string) => {
  try {
    return decodeURIComponent(name)
  } catch {
    return name
  }
}

export const readPolicy = defineRoute({
  method: 'GET',
  path: 'policies/{name}',
  verb: 'get',
  operationId: 'readPolicy',
  summary: 'Read the policy in force, or one that was',
  description:
    '`current`, or a revision this service has run — the `revision` label on a PolicyDecision — to read a past decision beside the rules that made it. ' +
    'Anyone may read either, without asking the policy: it can be read even when it is refused, and it cannot hide itself. ' +
    'It is the rules this service decides by, and the organization’s policies on what is known of people, marked `about`: those are as they are now, whatever was adopted since this service was deployed. The rest of the organization’s policy is not here. What these go by besides is left out where it is not public, and `spec.withheld` says how much. ' +
    '`current` also says what is kept about people here, for how long, and which services sign them in, in `spec.privacy`.',
  security: 'none',
  responses: { 200: { description: 'The policy', schema: api.Policy } },
  async handle(context) {
    const name = decoded(context.params.name)
    const { site } = context
    if (name === 'current') {
      const [policy, latest] = await Promise.all([currentPolicy(), latestPolicy(site)])
      return { status: 200, body: toApiPolicy(policy, site, name, { latest, privacy: privacyAt(context) }) }
    }
    const [past, latest] = await Promise.all([pastPolicy(name), latestPolicy(site)])
    if (!past) throw new ApiError(404, 'NotFound', `This service has never run revision ${name}.`)
    // Where it is the one in force, who may read it is as it is now, and not as it was when this service first ran it.
    const now = await currentPolicy()
    return { status: 200, body: toApiPolicy(now.disclosure?.revision === name ? { ...past, disclosure: now.disclosure } : past, site, name, { latest, past: true }) }
  },
})

export const readPolicyBundle = defineRoute({
  method: 'GET',
  path: 'policies/{name}/bundle',
  verb: 'get',
  operationId: 'readPolicyBundle',
  summary: 'Download the policy in force',
  description:
    'The rules this service decides by, as an Open Policy Agent bundle: any `opa` reads it, so anyone can check a decision for themselves. ' +
    'It is the source of them, as `policies/{name}` shows it, without the signature that was on the whole of the organization’s policy. Where that has nothing else in it, and all of it is public, it is the bundle its distribution built. ' +
    '`current`, or the revision in force. There is none for the built-in rules, for an OPA server’s, or for a revision that has been replaced.',
  security: 'none',
  responses: { 200: { description: 'The bundle', contentType: 'application/gzip' } },
  async handle(context) {
    const name = decoded(context.params.name)
    const [{ disclosure, bundle, refused, unavailable }, latest] = await Promise.all([currentBundle(), latestPolicy(context.site)])
    if (refused || unavailable) throw new ApiError(503, 'ServiceUnavailable', refused ?? UNREADABLE)
    if (!disclosure || !bundle) throw new ApiError(404, 'NotFound', 'No bundle decides here, so there is none to download.')
    if (name !== 'current' && name !== disclosure.revision) {
      throw new ApiError(404, 'NotFound', `Only the policy in force can be downloaded, and that is revision ${disclosure.revision}.`)
    }
    const { tenant } = context.site
    // Who may read what in it is as it is now.
    const of = `${disclosure.revision} ${latest?.revision ?? ''}`
    let copy = shared.get(tenant)
    if (copy?.of !== of) {
      copy = { of, file: bundleForAnyone(bundle, ours(), { ...whomAt(context.site), latest }) }
      if (shared.size >= MOST_SHARED) shared.clear()
      shared.set(tenant, copy)
    }
    return { file: copy.file, contentType: 'application/gzip', filename: `policy-${disclosure.revision}.tar.gz` }
  },
})

export const policyRoutes: Route[] = [readPolicy, readPolicyBundle]
