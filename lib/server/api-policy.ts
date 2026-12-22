import { bundleForAnyone, forAnyone } from '@fairgarden/policy'
import { GROUP_VERSION } from '@fairgarden/id/lib/api/group'
import * as api from '@fairgarden/id/lib/api/schemas'
import { defineRoute, type Route } from './api-route.ts'
import { getConfig } from './config.ts'
import { ApiError } from './errors.ts'
import { currentBundle, currentPolicy, pastPolicy, type PolicyState } from './policy.ts'

const UNREADABLE = 'The policy could not be read. Nothing it decides can be done until it can.'

/** What this service decides, which is what it shows: the rest of the organization's policy is for whoever keeps that to show, and to whom. */
const ours = () => [getConfig().policy.package.replaceAll('.', '/')]

/** The policy in force, as the API describes it to anyone: the rules this service goes by, and of those, what anybody can read where they are kept. */
export const toApiPolicy = (
  { engine, disclosure: whole, refused, unavailable, firstUsedAt }: PolicyState,
  name = 'current'
): api.Policy => {
  // The built-in rules are id's own, and say so of themselves.
  const disclosure = whole && whole.revision !== 'builtin' ? forAnyone(whole, ours()) : whole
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
      packages: disclosure?.packages ?? [],
      ...(disclosure?.withheld ? { withheld: disclosure.withheld } : {}),
      settings: disclosure?.data ?? {},
    },
    status: {
      phase: refused ? 'Refused' : unavailable ? 'Unavailable' : disclosure ? 'Active' : 'Undisclosed',
      ...(refused ? { message: refused } : {}),
      ...(unavailable ? { message: UNREADABLE } : {}),
      signature: disclosure?.signature ?? null,
    },
  }
}

/** The last bundle that was asked for, as anyone may have it: it is taken apart for that once, and not each time. */
let shared: { revision: string; file: Uint8Array } | undefined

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
    'It is the rules this service decides by, and whatever those go by; the rest of the organization’s policy is not here. Of those, what is kept in a private repository, or was adopted since on a dashboard, is left out, and `spec.withheld` says how much.',
  security: 'none',
  responses: { 200: { description: 'The policy', schema: api.Policy } },
  async handle(context) {
    const name = decoded(context.params.name)
    if (name === 'current') return { status: 200, body: toApiPolicy(await currentPolicy()) }
    const past = await pastPolicy(name)
    if (!past) throw new ApiError(404, 'NotFound', `This service has never run revision ${name}.`)
    // Where it is the one in force, who may read it is as it is now, and not as it was when this service first ran it.
    const now = await currentPolicy()
    return { status: 200, body: toApiPolicy(now.disclosure?.revision === name ? { ...past, disclosure: now.disclosure } : past, name) }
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
    const { disclosure, bundle, refused, unavailable } = await currentBundle()
    if (refused || unavailable) throw new ApiError(503, 'ServiceUnavailable', refused ?? UNREADABLE)
    if (!disclosure || !bundle) throw new ApiError(404, 'NotFound', 'No bundle decides here, so there is none to download.')
    if (name !== 'current' && name !== disclosure.revision) {
      throw new ApiError(404, 'NotFound', `Only the policy in force can be downloaded, and that is revision ${disclosure.revision}.`)
    }
    if (shared?.revision !== disclosure.revision) shared = { revision: disclosure.revision, file: bundleForAnyone(bundle, ours()) }
    return { file: shared.file, contentType: 'application/gzip', filename: `policy-${disclosure.revision}.tar.gz` }
  },
})

export const policyRoutes: Route[] = [readPolicy, readPolicyBundle]
