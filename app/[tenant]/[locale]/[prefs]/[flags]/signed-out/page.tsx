'use client'

import { Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import { Button } from '@fairgarden/design/actions/button'
import { Skeleton } from '@fairgarden/design/feedback/skeleton'
import { Link, useIndicators } from '@fairgarden/id/lib/link'
import { Page, Stack } from '@fairgarden/id/lib/ui/Page'
import { Locale } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/_locales'

function Done() {
  const client = useSearchParams()?.get('client')
  const gender = useIndicators().prefs.gender ?? 'other'
  return (
    <Page
      title={<Locale.SignedOutTitle gender={gender} />}
      lede={client ? <Locale.SignedOutOfLede client={client} /> : <Locale.SignedOutLede />}
    >
      <Stack row>
        <Button render={<Link href="/account" />} nativeButton={false}>
          <Locale.SignInAgain />
        </Button>
      </Stack>
    </Page>
  )
}

export default function SignedOut() {
  const gender = useIndicators().prefs.gender ?? 'other'
  return (
    // Until the browser has read the address: what is the same whatever it says.
    <Suspense
      fallback={<Page title={<Locale.SignedOutTitle gender={gender} />} lede={<Skeleton width="24ch" />} />}
    >
      <Done />
    </Suspense>
  )
}
