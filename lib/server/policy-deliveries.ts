import { deliveredPolicies as delivered, receivePolicy } from '@fairgarden/policy/delivery'
import { drizzleDeliveries } from '@fairgarden/policy/drizzle'
import { env, getConfig, mountedApps, PROCEDURE_PACKAGE, publicUrl, trimSlash } from './config.ts'
import { db } from './db.ts'
import { deliveredPolicies } from './schema.ts'
import { appUrl, type Site } from './site.ts'

/**
 * The organization's policy as its documents have it now, not only as they
 * were when this service was deployed. Procedure, where they are drafted and
 * adopted, says when there is another version, in a request signed with its
 * own keys. This service sends back what it was deployed with, is given that
 * with the documents in force put into it, and keeps it: what it needs to
 * decide, and the whole of it to show. So it decides by itself, whether or
 * not procedure can be reached then. The contract is `@fairgarden/policy`'s:
 * see its `delivery.ts`.
 *
 * Nothing here decides by it yet: `policy.ts` still runs what the service was
 * deployed with. `policies.sourceFor(receivingAt(site))` is what it would run.
 */

/**
 * Procedure's URL for a site. `FG_ID_PROCEDURE_URL` says, with `{tenant}`
 * standing for the tenant's hostname where each has its own; or it is mounted
 * beside this one in a monolith, where it is as it works that out itself.
 * Undefined where there is none, and nothing is ever delivered.
 */
const procedureUrl = (site: Site): string | undefined => {
  const configured = env('FG_ID_PROCEDURE_URL')
  if (configured) return trimSlash(configured.replaceAll('{tenant}', site.tenant))
  const procedure = mountedApps()[PROCEDURE_PACKAGE]
  if (!procedure) return undefined
  return site.single ? `${trimSlash(env('FG_PROCEDURE_URL') ?? publicUrl())}${procedure.mount}` : appUrl(site, procedure.mount, procedure.tenant === true)
}

export const receivingAt = (site: Site) => ({ tenant: site.tenant, audience: site.issuer, issuer: procedureUrl(site) })

const store = drizzleDeliveries(db, deliveredPolicies)

export const policies = delivered({ store })

/** `POST /api/v1alpha1/policydeliveries`: procedure saying which version is in force. */
export const takeDelivery = async (site: Site, request: Request): Promise<Response> =>
  receivePolicy(request, { ...receivingAt(site), only: [getConfig().policy.package], store })
