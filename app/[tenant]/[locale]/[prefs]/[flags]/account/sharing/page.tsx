'use client'

import type { GrantList } from '@fairgarden/id/lib/api/schemas'
import { useApi, type Call } from '@fairgarden/id/lib/client/api'
import { SignedIn } from '@fairgarden/id/lib/ui/SignedIn'
import { Locale } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/_locales'
import { ServicesSection, ServicesSkeleton } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/account/ServicesSection'

const load = async (call: Call) => ({ grants: await call<GrantList>('grants') })

/** What each service they signed in to may see, and the way to take it back. */
export default function SharingPage() {
  const call = useApi()
  return (
    <SignedIn
      page="/account/sharing"
      title={<Locale.WhatYouShare />}
      load={load}
      loading={() => <ServicesSkeleton />}
    >
      {({ grants }, update) => (
        <ServicesSection grants={grants.items} onChanged={async () => update(await load(call))} />
      )}
    </SignedIn>
  )
}
