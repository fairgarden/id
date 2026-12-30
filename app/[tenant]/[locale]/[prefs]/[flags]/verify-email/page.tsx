'use client'

import { Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { Button } from '@fairgarden/design/actions/button'
import type { Account, Session } from '@fairgarden/id/lib/api/schemas'
import { ApiFailure, isUnsettled, LESS_PATIENCE, useApi, useMessageOf } from '@fairgarden/id/lib/client/api'
import { signInUrl, useSession } from '@fairgarden/id/lib/client/session'
import { dropToken, keepToken, keptToken } from '@fairgarden/id/lib/client/verification'
import { Link } from '@fairgarden/id/lib/link'
import { Failure } from '@fairgarden/id/lib/ui/Failure'
import { Waiting } from '@fairgarden/id/lib/ui/NoScripts'
import { Note, Page, Stack } from '@fairgarden/id/lib/ui/Page'
import { Locale } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/_locales'
import { LocaleVerifyEmail } from './_locales'

type Outcome =
  | { as: 'verified' }
  | { as: 'signed-out'; session: Session }
  | { as: 'another-account'; session: Session }
  /** Nobody knows whether it was: for them to try again. */
  | { as: 'unsettled'; error: string }
  /** By this link it can't be: they send another from their account. */
  | { as: 'failed'; error?: string }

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
  const given = useSearchParams()?.get('token') ?? ''
  /** Kept here once it is out of the address bar: to try again with, or from before they signed in. */
  const token = useRef(given)
  const [outcome, setOutcome] = useState<Outcome>()

  const verify = useCallback(async () => {
    /** Their account as it is now: whatever the session said of it may be from before. */
    const isVerified = () => call<Account>('accounts/me', { patience: LESS_PATIENCE }).then(({ status }) => status.emailVerified)
    const verified = () => {
      dropToken()
      // The pages after this one go by what the session says of them.
      void refresh()
      setOutcome({ as: 'verified' })
    }
    let session: Session | undefined
    try {
      session = await call<Session>('sessions/current')
      if (!session.status.authenticated) {
        if (token.current) keepToken(token.current)
        return setOutcome({ as: 'signed-out', session })
      }
      token.current ||= keptToken() ?? ''
      // Opened again from their history, with nothing left of the link: all there is to say is how it stands.
      if (!token.current) return (await isVerified()) ? verified() : setOutcome({ as: 'failed' })
      // Whatever this account has proven already: the link may be another's.
      await call<Account>('accounts/me/emailproof', { method: 'POST', body: { spec: { token: token.current } } })
      verified()
    } catch (failure) {
      const code = failure instanceof ApiFailure ? failure.code : undefined
      if (session && code === 403) return setOutcome({ as: 'another-account', session })
      // Only the answer was lost, or it was opened twice: used up by this account, which has nothing left to prove.
      const unsettled = isUnsettled(failure)
      if (session?.status.authenticated && (code === 410 || unsettled)) {
        const proven = await isVerified().catch(() => false)
        // Verified before it was opened, so that says nothing of a link which may be another's.
        if (proven && (code === 410 || !session.status.account?.emailVerified)) return verified()
      }
      if (!unsettled) return setOutcome({ as: 'failed', ...(code === 422 ? {} : { error: messageOf(failure) }) })
      // For the account page as well, if that is where they go from here, and for this one loaded again.
      if (token.current) keepToken(token.current)
      setOutcome({ as: 'unsettled', error: messageOf(failure) })
    }
  }, [call, messageOf, refresh])

  const started = useRef(false)
  useEffect(() => {
    if (started.current) return
    started.current = true
    // Out of the address bar and history before anything else happens.
    window.history.replaceState(null, '', window.location.pathname)
    void verify()
  }, [verify])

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
          {outcome.error ? <Failure>{outcome.error}</Failure> : null}
          {toAccount}
        </Page>
      )
    case 'unsettled':
      return (
        <Page title={<LocaleVerifyEmail.VerifyUnsettledTitle />}>
          <Failure>{outcome.error}</Failure>
          <Stack row>
            <Button variant="solid" size="lg" onClick={() => (setOutcome(undefined), void verify())}>
              <Locale.TryAgain />
            </Button>
            <Button variant="text" size="lg" render={<Link href="/account" />} nativeButton={false}>
              <Locale.GoToAccount />
            </Button>
          </Stack>
        </Page>
      )
    default:
      return <Waiting title={<LocaleVerifyEmail.Verifying />} />
  }
}

export default function VerifyEmail() {
  return (
    // Until the browser has read the address: what is the same whatever it says.
    <Suspense fallback={<Waiting title={<LocaleVerifyEmail.Verifying />} />}>
      <Verify />
    </Suspense>
  )
}
