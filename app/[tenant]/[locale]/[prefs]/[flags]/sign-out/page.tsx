'use client'

import { Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import { Button } from '@fairgarden/design/actions/button'
import { useHref, useIndicators } from '@fairgarden/id/lib/link'
import { Panel, Stack } from '@fairgarden/id/lib/ui/Panel'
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
    <Panel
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
    </Panel>
  )
}

export default function SignOut() {
  return (
    <Suspense>
      <Confirm />
    </Suspense>
  )
}
