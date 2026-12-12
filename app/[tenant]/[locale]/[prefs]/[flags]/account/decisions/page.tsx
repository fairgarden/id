'use client'

import type { PolicyDecisionList } from '@fairgarden/id/lib/api/schemas'
import type { Call } from '@fairgarden/id/lib/client/api'
import { SignedIn } from '@fairgarden/id/lib/ui/SignedIn'
import { Locale } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/_locales'
import { DecisionsSection, DecisionsSkeleton } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/account/DecisionsSection'

// What was decided when each service was answered; the consent screen asks too, while it is shown.
const DECISIONS = 'policydecisions?fieldSelector=spec.decision=release,spec.input.purpose=Consent&limit=10'

const load = async (call: Call) => ({ decisions: await call<PolicyDecisionList>(DECISIONS) })

/** What the organization's rules said of them, each time a service asked. */
export default function DecisionsPage() {
  return (
    <SignedIn
      page="/account/decisions"
      title={<Locale.Decisions />}
      load={load}
      loading={() => <DecisionsSkeleton />}
    >
      {({ decisions }) => <DecisionsSection decisions={decisions.items} />}
    </SignedIn>
  )
}
