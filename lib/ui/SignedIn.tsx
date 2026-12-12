'use client'

import { useEffect, useState, type ReactNode } from 'react'
import { Alert } from '@fairgarden/design/feedback/alert'
import { ApiFailure, useApi, useMessageOf, type Call } from '@fairgarden/id/lib/client/api'
import { useFollowChosenLocale } from '@fairgarden/id/lib/client/language'
import { useSession } from '@fairgarden/id/lib/client/session'
import type { AccountPage } from '@fairgarden/id/lib/pages'
import { Locale } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/_locales'
import { Page } from './Page'
import { SignIn } from './SignIn'

/**
 * A page of someone's account: what `load` fetches, once they are signed in,
 * or the way to sign in and come back to it. Its title is there from the
 * start, whatever is still on its way.
 */
export function SignedIn<T>({
  page,
  title,
  lede,
  load,
  children,
}: {
  page: AccountPage
  title: ReactNode
  lede?: ReactNode | ((loaded: T) => ReactNode)
  /** Defined outside the component, so that it is fetched once. */
  load: (call: Call) => Promise<T>
  children: (loaded: T, update: (change: Partial<T>) => void) => ReactNode
}) {
  const call = useApi()
  const messageOf = useMessageOf()
  const { session, error: unknown, refresh } = useSession()
  const [loaded, setLoaded] = useState<T>()
  const [failure, setFailure] = useState<string>()
  const authenticated = session?.status.authenticated
  // Signing in comes back to the page's one address, whatever language was
  // picked on the way.
  useFollowChosenLocale(page)

  useEffect(() => {
    if (!authenticated) return
    let active = true
    load(call).then(
      (answer) => active && setLoaded(answer),
      async (error: unknown) => {
        // Signed out since it was asked, in another tab say: then this is the way back in.
        if (error instanceof ApiFailure && error.code === 401) await refresh()
        if (active) setFailure(messageOf(error))
      }
    )
    return () => {
      active = false
    }
  }, [authenticated, load, call, messageOf, refresh])

  if (authenticated === false) return <SignIn page={page} />
  const error = unknown ?? failure
  const said = typeof lede === 'function' ? (loaded ? lede(loaded) : null) : lede
  return (
    <Page title={title} lede={said}>
      {error ? (
        <Alert status="danger" statusLabel={<Locale.StatusError />} title={<Locale.LoadFailed />}>
          {error}
        </Alert>
      ) : loaded ? (
        children(loaded, (change) => setLoaded((before) => before && { ...before, ...change }))
      ) : null}
    </Page>
  )
}
