'use client'

import { Alert } from '@fairgarden/design/feedback/alert'
import { Button } from '@fairgarden/design/actions/button'
import { signInUrl, useSession } from '@fairgarden/id/lib/client/session'
import type { AccountPage } from '@fairgarden/id/lib/pages'
import { Note, Page, Stack } from '@fairgarden/id/lib/ui/Page'
import { Locale } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/_locales'

/**
 * Send someone to sign in to their account here, and back to `page`. Signing
 * in is an OIDC interaction like any service's, so there is only one way to
 * do it.
 */
export function SignIn({ page }: { page: AccountPage }) {
  const { session, error } = useSession()

  if (error) {
    return (
      <Page title={<Locale.SignInLoading />}>
        <Alert status="danger" statusLabel={<Locale.StatusError />} title={<Locale.LoadFailed />}>
          {error}
        </Alert>
      </Page>
    )
  }

  return (
    <Page title={<Locale.SignInTitle />} lede={<Locale.SignInLede />}>
      <Stack row>
        <Button
          variant="solid"
          size="lg"
          disabled={!session}
          render={<a href={session && signInUrl(session, page)} />}
          nativeButton={false}
        >
          <Locale.SignIn />
        </Button>
      </Stack>
      <Note>
        <Locale.SignInNote />
      </Note>
    </Page>
  )
}
