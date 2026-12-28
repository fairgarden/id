import { bundleForAnyone, forAnyone, pagesIn, type Disclosure } from '@fairgarden/policy'
import { GROUP_VERSION } from '@fairgarden/id/lib/api/group'
import * as api from '@fairgarden/id/lib/api/schemas'
import { nameIn } from '@fairgarden/id/lib/names'
import { defineRoute, type Route, type RouteContext } from './api-route.ts'
import { ACCOUNT_CLIENT_ID } from './config.ts'
import { ApiError } from './errors.ts'
import { LIFETIME_DAYS } from './lifetimes.ts'
import { ABOUT, currentBundle, currentPolicy, OURS, OWN, pastPolicy, retentionAt, type PolicyState } from './policy.ts'
import { deliveryServiceOf } from './service-token.ts'
import { procedureUrl, type Site } from './site.ts'

const UNREADABLE = 'The policy could not be read. Nothing it decides can be done until it can.'

/** What this service decides, and is about, which is what it shows: the rest of the organization's policy is for whoever keeps that to show, and to whom. */
const whomAt = ({ tenant }: Pick<Site, 'tenant'>) => ({ standards: ABOUT, tenant })

/** What a person is owed on what is kept about them, that no rule says: who has it, and for how long. */
const privacyAt = async ({ site, services, locale }: Pick<RouteContext, 'site' | 'services' | 'locale'>): Promise<NonNullable<api.Policy['spec']['privacy']>> => ({
  keeper: nameIn(site, locale),
  signedInDays: LIFETIME_DAYS.session,
  ...(await retentionAt(site)),
  services: services
    .filter(({ id }) => id !== ACCOUNT_CLIENT_ID)
    .map((service) => ({ name: service.id, displayName: nameIn(service, locale), ...(service.url ? { url: service.url } : {}), keepsDetails: Object.keys(service.claims).length > 0, delivers: service === deliveryServiceOf(site, services) })),
})

/** The policy in force, as the API describes it to anyone. */
export const toApiPolicy = (
  { engine, disclosure: whole, refused, unavailable, firstUsedAt }: PolicyState,
  site: Site,
  name = 'current',
  { latest, privacy }: { /** What is in force, beside a past one: what nobody outside is to read any more. */ latest?: Disclosure; privacy?: api.Policy['spec']['privacy'] } = {}
): api.Policy => {
  // The built-in rules are id's own, and say so of themselves.
  const disclosure = !whole || whole.revision === 'builtin' ? whole : forAnyone(whole, OURS, { ...whomAt(site), latest })
  const documents = procedureUrl(site)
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
      packages: disclosure ? [OWN, ...disclosure.packages.filter(({ name }) => name !== OWN.name).map(({ page: _page, ...pkg }) => pkg)] : [],
      pages: disclosure ? pagesIn(disclosure) : [],
      ...(disclosure?.withheld ? { withheld: disclosure.withheld } : {}),
      settings: disclosure?.data ?? {},
      ...(privacy ? { privacy } : {}),
      ...(documents ? { documents } : {}),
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
    'It is what this service decides, and the organization’s policies on accounts and on what is known of people, marked `about`, as they are now: whatever was adopted since this service was deployed. What it gives another service goes by those. The rest of the organization’s policy is not here. What these go by besides is left out where it is not public, and `spec.withheld` says how much. ' +
    '`current` also says what is kept about people here, for how long, and which services sign them in, in `spec.privacy`.',
  security: 'none',
  responses: { 200: { description: 'The policy', schema: api.Policy } },
  async handle(context) {
    const name = decoded(context.params.name)
    const { site } = context
    if (name === 'current') {
      const [policy, privacy] = await Promise.all([currentPolicy(site), privacyAt(context)])
      return { status: 200, body: toApiPolicy(policy, site, name, { privacy }) }
    }
    const [past, now] = await Promise.all([pastPolicy(site, name), currentPolicy(site)])
    if (!past) throw new ApiError(404, 'NotFound', `This service has never decided anything here by revision ${name}.`)
    // Who may read it is as it is now, and not as it was when this service first ran it.
    const latest = now.disclosure && now.disclosure.revision !== 'builtin' ? now.disclosure : undefined
    return { status: 200, body: toApiPolicy(latest?.revision === name ? { ...past, disclosure: latest } : past, site, name, { latest }) }
  },
})

export const readPolicyBundle = defineRoute({
  method: 'GET',
  path: 'policies/{name}/bundle',
  verb: 'get',
  operationId: 'readPolicyBundle',
  summary: 'Download the policy in force',
  description:
    'What of the organization’s policy this service goes by, as an Open Policy Agent bundle: any `opa` reads it, so anyone can check a decision for themselves. ' +
    'It is the source of them, as `policies/{name}` shows it, without the signature that was on the whole of the organization’s policy. Where that has nothing else in it, and all of it is public, it is the bundle its distribution built. ' +
    '`current`, or the revision in force. There is none for the built-in rules, for an OPA server’s, or for a revision that has been replaced.',
  security: 'none',
  responses: { 200: { description: 'The bundle', contentType: 'application/gzip' } },
  async handle(context) {
    const name = decoded(context.params.name)
    const { disclosure, bundle, refused, unavailable } = await currentBundle(context.site)
    if (refused || unavailable) throw new ApiError(503, 'ServiceUnavailable', refused ?? UNREADABLE)
    if (!disclosure || !bundle) throw new ApiError(404, 'NotFound', 'No bundle decides here, so there is none to download.')
    if (name !== 'current' && name !== disclosure.revision) {
      throw new ApiError(404, 'NotFound', `Only the policy in force can be downloaded, and that is revision ${disclosure.revision}.`)
    }
    const { tenant } = context.site
    let copy = shared.get(tenant)
    if (copy?.of !== disclosure.revision) {
      copy = { of: disclosure.revision, file: bundleForAnyone(bundle, OURS, whomAt(context.site)) }
      if (shared.size >= MOST_SHARED) shared.clear()
      shared.set(tenant, copy)
    }
    return { file: copy.file, contentType: 'application/gzip', filename: `policy-${disclosure.revision}.tar.gz` }
  },
})

export const policyRoutes: Route[] = [readPolicy, readPolicyBundle]
