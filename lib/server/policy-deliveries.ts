import { createHash } from 'node:crypto'
import { deliveredPolicies as delivered, receivePolicy, type DeliveryStore } from '@fairgarden/policy/delivery'
import { drizzleDeliveries } from '@fairgarden/policy/drizzle'
import { and, eq, lt } from 'drizzle-orm'
import { db } from './db.ts'
import { withoutValuesFromEach } from './log.ts'
import { deliveredPolicies } from './schema.ts'
import { procedureUrl, type Site } from './site.ts'
import { PACKAGES } from './standards.ts'

/**
 * The organization's policy as its documents have it now, not only as they
 * were when this service was deployed. Procedure, where they are drafted and
 * adopted, says when there is another version, in a request signed with its
 * own keys. This service sends back what it was deployed with, is given that
 * with the documents in force put into it, and keeps it: what it needs to
 * decide, and the whole of it to show. So it decides by itself, whether or
 * not procedure can be reached then. The contract is `@fairgarden/policy`'s:
 * see its `delivery.ts`.
 * `policies.sourceFor(receivingAt(site))` is what `policy.ts` goes by.
 */

export const receivingAt = (site: Site) => ({ tenant: site.tenant, audience: site.issuer, issuer: procedureUrl(site) })

/** What a delivery is kept under: what it was built on, and what was asked for of it. */
const ASKED = `#${createHash('sha256').update(JSON.stringify([...PACKAGES].sort())).digest('base64url').slice(0, 16)}`

/** What is kept, and a way to be rid of what is no longer in force. */
interface Kept extends DeliveryStore {
  /** Forget what a site was given that was adopted before this. */
  forget(tenant: string, before: Date): Promise<void>
}

/** What decides here though it was built on another policy than this service was deployed with, by the bytes of it. */
const onAnother = new WeakSet<Uint8Array>()

/**
 * What decides in a delivered policy has only what this service asked for as
 * it came. Another release can ask more, and be deployed with the same policy
 * as the one before it. Kept by that policy alone, nothing would be fetched
 * again, and what it asks besides could not be decided for as long as the
 * documents stay as they are. So a delivery is kept by what was asked for, too.
 *
 * What was adopted last is in force, whichever release or deployment it was
 * given to. So where another was given something newer, as after going back to
 * an older release and forward again, this one's own is as good as none: that
 * one decides, and procedure is asked for this one's as soon as a request
 * comes.
 *
 * What an older release was given decides by the whole of it. That has the
 * documents in force. Where it was deployed with an older policy, it has only
 * the rules of that one: a question that is newer has none there, and this
 * service's own rule answers it. See `isWithoutNewer`. What this service was
 * deployed with has them, and can be from before the documents were adopted.
 */
const keptByWhatIsAsked = (kept: Kept): DeliveryStore => {
  /** This release's own, where nothing newer was given to another. */
  const own = async (tenant: string, base: string) => {
    const [here, last] = [await kept.peek(tenant, base + ASKED), await kept.last(tenant)]
    return here && last && last.adoptedAt > here.adoptedAt ? { last } : { here, last }
  }
  const newest = async (tenant: string, base: string) => {
    const { here, last } = await own(tenant, base)
    return here ? kept.find(tenant, base + ASKED) : last && kept.find(tenant, last.base)
  }
  /** What this service was deployed with: only ever that is peeked at, and before anything is read. */
  let deployed: string | undefined
  return {
    peek: async (tenant, base) => {
      deployed = base
      return (await own(tenant, base)).here
    },
    find: async (tenant, base) => {
      // Another process can keep something newer, and forget this one, between finding out which it is and reading it.
      const found = (await newest(tenant, base)) ?? (await newest(tenant, base))
      if (!found?.whole || found.base.endsWith(ASKED)) return found
      if (found.base.split('#')[0] !== deployed) onAnother.add(found.whole)
      return { ...found, minified: found.whole }
    },
    last: (tenant) => kept.last(tenant),
    keep: async (given) => {
      await kept.keep({ ...given, base: given.base + ASKED })
      // An older release goes by its own for as long as it has one, and can be brought back. Only what is older than this one goes: this can be late itself, and something newer be there.
      await kept.forget(given.tenant, given.adoptedAt)
    },
  }
}

const store = keptByWhatIsAsked(
  withoutValuesFromEach({
    ...drizzleDeliveries(db, deliveredPolicies),
    forget: async (tenant: string, before: Date) => {
      await (await db()).delete(deliveredPolicies).where(and(eq(deliveredPolicies.tenant, tenant), lt(deliveredPolicies.adoptedAt, before)))
    },
  })
)

export const policies = delivered({ store })

/**
 * Whether what decides for a site can be without the rules for something that
 * is asked since an older release: from an upgrade until procedure has
 * delivered the documents for this one. Until then nobody can tell documents
 * that say nothing of it from rules that aren't there, so nothing may be done
 * for good by their saying nothing.
 */
export const isWithoutNewer = async (site: Site): Promise<boolean> => {
  const source = await policies.sourceFor(receivingAt(site))
  return source?.engine === 'bundle' && source.source instanceof Uint8Array && onAnother.has(source.source)
}

/** `POST /api/v1alpha1/policydeliveries`: procedure saying which version is in force. */
export const takeDelivery = async (site: Site, request: Request): Promise<Response> =>
  receivePolicy(request, { ...receivingAt(site), only: PACKAGES, store })
