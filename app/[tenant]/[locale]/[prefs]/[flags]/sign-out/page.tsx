'use client'

import { Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import { Button } from '@fairgarden/design/actions/button'
import { Link as TextLink } from '@fairgarden/design/actions/link'
import { Skeleton } from '@fairgarden/design/feedback/skeleton'
import { Link, useHref, useIndicators } from '@fairgarden/id/lib/link'
import { Note, Page, Stack } from '@fairgarden/id/lib/ui/Page'
import { Locale } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/_locales'

// oidc-provider asks here before ending a session: a service can send someone
// to sign out, but only they can confirm it. The form posts the token it was
// given back to oidc-provider.
function Confirm() {
  const toHref = useHref()
  const gender = useIndicators().prefs.gender ?? 'other'
  const params = useSearchParams()
  const xsrf = params?.get('xsrf') ?? ''
  const client = params?.get('client')

  return (
    <Page
      title={<Locale.SignOutTitle />}
      lede={client ? <Locale.SignOutAskedLede client={client} /> : <Locale.SignOutLede />}
    >
      <form method="post" action={toHref('/oidc/session/end/confirm')}>
        <input type="hidden" name="xsrf" value={xsrf} />
        <Stack row>
          <Button type="submit" variant="solid" size="lg" name="logout" value="yes" autoFocus>
            <Locale.SignOut />
          </Button>
          <Button type="submit" size="lg">
            <Locale.StaySignedIn gender={gender} />
          </Button>
        </Stack>
      </form>
      <Note>
        <TextLink render={<Link href="/account/passkeys#sign-out-everywhere" />}>
          <Locale.SignOutEverywhere />
        </TextLink>
      </Note>
    </Page>
  )
}

export default function SignOut() {
  return (
    // Until the browser has read the address: what is the same whatever it says.
    <Suspense fallback={<Page title={<Locale.SignOutTitle />} lede={<Skeleton width="24ch" />} />}>
      <Confirm />
    </Suspense>
  )
}
