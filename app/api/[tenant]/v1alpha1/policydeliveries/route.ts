import { takeDelivery } from '@fairgarden/id/lib/server/policy-deliveries'
import { atSite } from '@fairgarden/id/lib/server/site'

/** Long enough for procedure to compile the policy meanwhile. */
export const maxDuration = 60

// Procedure says here which version of the organization's policy is in force:
// see lib/server/policy-deliveries.ts.
export const POST = atSite(takeDelivery)
