'use client'

import { Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import { Button } from '@fairgarden/design/actions/button'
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
  return (
    <Suspense>
      <Done />
    </Suspense>
  )
}
