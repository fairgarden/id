'use client'

import { useEffect, useState } from 'react'
import { Alert } from '@fairgarden/design/feedback/alert'
import { Button } from '@fairgarden/design/actions/button'
import type { Session } from '@fairgarden/id/lib/api/schemas'
import { useApi, useMessageOf } from '@fairgarden/id/lib/client/api'
import { useHref } from '@fairgarden/id/lib/link'
import { Note, Panel, Stack } from '@fairgarden/id/lib/ui/Panel'
import { Locale } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/_locales'

/**
 * Send someone to sign in to their account here, or to the account page if
 * they already are. Signing in is an OIDC interaction like any service's,
 * so there is only one way to do it.
 */
export function SignIn({ session: given }: { session?: Session }) {
  const toHref = useHref()
  const call = useApi()
  const messageOf = useMessageOf()
  const [session, setSession] = useState<Session | undefined>(given)
  const [error, setError] = useState<string>()

  useEffect(() => {
    if (given) return
    call<Session>('sessions/current')
      .then((current) => {
        if (current.status.authenticated) window.location.replace(toHref('/account'))
        else setSession(current)
      })
      .catch((failure: unknown) => setError(messageOf(failure)))
  }, [given, toHref, call, messageOf])

  if (error) {
    return (
      <Panel title={<Locale.SignInLoading />}>
        <Alert status="danger" statusLabel={<Locale.StatusError />} title={<Locale.LoadFailed />}>
          {error}
        </Alert>
      </Panel>
    )
  }

  return (
    <Panel
      eyebrow={session?.status.issuer.name}
      title={<Locale.SignInTitle />}
      lede={<Locale.SignInLede />}
    >
      <Stack row>
        <Button
          variant="solid"
          size="lg"
          disabled={!session}
          render={<a href={session?.status.signInUrl} />}
          nativeButton={false}
        >
          <Locale.SignIn />
        </Button>
      </Stack>
      <Note>
        <Locale.SignInNote />
      </Note>
    </Panel>
  )
}
