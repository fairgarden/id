'use client'

import { Suspense, useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { Alert } from '@fairgarden/design/feedback/alert'
import { Button } from '@fairgarden/design/actions/button'
import type { Account, Session } from '@fairgarden/id/lib/api/schemas'
import { ApiFailure, useApi, useMessageOf } from '@fairgarden/id/lib/client/api'
import { signInUrl, useSession } from '@fairgarden/id/lib/client/session'
import { keepToken } from '@fairgarden/id/lib/client/verification'
import { Link } from '@fairgarden/id/lib/link'
import { Note, Page, Stack } from '@fairgarden/id/lib/ui/Page'
import { Locale } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/_locales'
import { LocaleVerifyEmail } from './_locales'

type Outcome =
  | { as: 'verified' }
  | { as: 'signed-out'; session: Session }
  | { as: 'another-account'; session: Session }
  | { as: 'failed'; error: string }

/**
 * Where the link in a verification email goes. Only someone signed in to the
 * account it was sent for can use it: an address belongs to whoever reads its
 * mail, and the account to whoever made it, and this is what says they are the
 * same person.
 */
function Verify() {
  const call = useApi()
  const messageOf = useMessageOf()
  const { refresh } = useSession()
  const token = useSearchParams()?.get('token') ?? ''
  const [outcome, setOutcome] = useState<Outcome>()
  const started = useRef(false)

  useEffect(() => {
    if (started.current) return
    started.current = true
    // Out of the address bar and history before anything else happens.
    window.history.replaceState(null, '', window.location.pathname)
    ;(async () => {
      let session: Session | undefined
      try {
        session = await call<Session>('sessions/current')
        if (!session.status.authenticated) {
          keepToken(token)
          return setOutcome({ as: 'signed-out', session })
        }
        // Whatever this account has proven already: the link may be another's.
        await call<Account>('accounts/me/emailproof', { method: 'POST', body: { spec: { token } } })
        // The pages after this one go by what the session says of them.
        void refresh()
        setOutcome({ as: 'verified' })
      } catch (failure) {
        const code = failure instanceof ApiFailure ? failure.code : undefined
        if (session && code === 403) return setOutcome({ as: 'another-account', session })
        // Opened twice: used up by this account, which has nothing left to prove.
        if (code === 410 && session?.status.account?.emailVerified) return setOutcome({ as: 'verified' })
        setOutcome({ as: 'failed', error: messageOf(failure) })
      }
    })()
    // Once, for the token in the address bar.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const toAccount = (
    <Stack row>
      <Button variant="solid" size="lg" render={<Link href="/account" />} nativeButton={false}>
        <Locale.GoToAccount />
      </Button>
    </Stack>
  )

  switch (outcome?.as) {
    case 'verified':
      return (
        <Page title={<LocaleVerifyEmail.VerifiedTitle />} lede={<LocaleVerifyEmail.VerifiedLede />}>
          {toAccount}
        </Page>
      )
    case 'signed-out':
      return (
        <Page
          title={<LocaleVerifyEmail.VerifySignInTitle />}
          lede={<LocaleVerifyEmail.VerifySignInLede />}
        >
          <Stack row>
            <Button
              variant="solid"
              size="lg"
              // Back to their details, which is where the link kept is put to use.
              render={<a href={signInUrl(outcome.session, '/account')} />}
              nativeButton={false}
            >
              <Locale.SignIn />
            </Button>
          </Stack>
          <Note>
            <LocaleVerifyEmail.VerifySignInNote />
          </Note>
        </Page>
      )
    case 'another-account':
      return (
        <Page
          title={<LocaleVerifyEmail.VerifyOtherTitle />}
          lede={<LocaleVerifyEmail.VerifyOtherLede />}
        >
          <Stack row>
            <Button
              variant="solid"
              size="lg"
              render={<a href={outcome.session.status.signOutUrl ?? undefined} />}
              nativeButton={false}
            >
              <Locale.SignOut />
            </Button>
            <Button variant="text" size="lg" render={<Link href="/account" />} nativeButton={false}>
              <Locale.GoToAccount />
            </Button>
          </Stack>
        </Page>
      )
    case 'failed':
      return (
        <Page title={<LocaleVerifyEmail.VerifyFailedTitle />} lede={<LocaleVerifyEmail.VerifyFailedNote />}>
          <Alert status="danger" statusLabel={<Locale.StatusError />}>
            {outcome.error}
          </Alert>
          {toAccount}
        </Page>
      )
    default:
      return <Page title={<LocaleVerifyEmail.Verifying />} />
  }
}

export default function VerifyEmail() {
  return (
    // Until the browser has read the address: what is the same whatever it says.
    <Suspense fallback={<Page title={<LocaleVerifyEmail.Verifying />} />}>
      <Verify />
    </Suspense>
  )
}
