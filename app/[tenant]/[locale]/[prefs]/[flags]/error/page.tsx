'use client'

import { Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import { Alert } from '@fairgarden/design/feedback/alert'
import { Button } from '@fairgarden/design/actions/button'
import { Link } from '@fairgarden/id/lib/link'
import { Page, Stack } from '@fairgarden/id/lib/ui/Page'
import { Locale } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/_locales'

// Where oidc-provider sends an error it cannot hand back to the service, such
// as an unknown client or redirect URI.
function ErrorDetails() {
  const params = useSearchParams()
  const error = params?.get('error')
  const description = params?.get('description')

  return (
    <Page title={<Locale.SomethingWentWrong />} lede={<Locale.ErrorLede />}>
      {error ? (
        <Alert status="danger" statusLabel={<Locale.StatusError />} title={error}>
          {description ?? <Locale.ErrorNoDetail />}
        </Alert>
      ) : null}
      <Stack row>
        <Button render={<Link href="/account" />} nativeButton={false}>
          <Locale.GoToAccount />
        </Button>
      </Stack>
    </Page>
  )
}

export default function ErrorPage() {
  return (
    // Until the browser has read the address: what is the same whatever it says.
    <Suspense fallback={<Page title={<Locale.SomethingWentWrong />} lede={<Locale.ErrorLede />} />}>
      <ErrorDetails />
    </Suspense>
  )
}
