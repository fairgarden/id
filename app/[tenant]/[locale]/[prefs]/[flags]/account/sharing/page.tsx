'use client'

import type { ContactUseList, GrantList } from '@fairgarden/id/lib/api/schemas'
import { useApi, type Call } from '@fairgarden/id/lib/client/api'
import { SignedIn } from '@fairgarden/id/lib/ui/SignedIn'
import { Locale } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/_locales'
import { WrittenSection } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/account/WrittenSection'
import { ServicesSection, ServicesSkeleton } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/account/ServicesSection'

const load = async (call: Call) => {
  const [grants, uses] = await Promise.all([
    call<GrantList>('grants'),
    // What they share is what they came for, and it is all there without this.
    call<ContactUseList>('contactuses').catch(() => undefined),
  ])
  return { grants, uses }
}

/** What each service they signed in to may see, with the way to take it back, and which had something sent to them. */
export default function SharingPage() {
  const call = useApi()
  return (
    <SignedIn
      page="/account/sharing"
      title={<Locale.WhatYouShare />}
      load={load}
      loading={() => <ServicesSkeleton />}
    >
      {({ grants, uses }, update) => (
        <>
          <ServicesSection grants={grants.items} onChanged={async () => update(await load(call))} />
          <WrittenSection uses={uses?.items ?? []} />
        </>
      )}
    </SignedIn>
  )
}
