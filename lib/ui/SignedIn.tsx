'use client'

import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { Alert } from '@fairgarden/design/feedback/alert'
import { Skeleton } from '@fairgarden/design/feedback/skeleton'
import type { Account, Session } from '@fairgarden/id/lib/api/schemas'
import { ApiFailure, useApi, useMessageOf, type Call } from '@fairgarden/id/lib/client/api'
import { useFollowChosenLocale } from '@fairgarden/id/lib/client/language'
import { signInUrl, useSession } from '@fairgarden/id/lib/client/session'
import { returnPageOf, type AccountPage } from '@fairgarden/id/lib/pages'
import { Locale } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/_locales'
import { EmailStanding } from './EmailStanding'
import { NoScripts } from './NoScripts'
import { NotSignedIn } from './NotSignedIn'
import { Page } from './Page'

type SessionAccount = NonNullable<Session['status']['account']>

/**
 * A page of someone's account: what `load` fetches, once they are signed in.
 * Whoever is not goes to sign in at once, and comes back to it: the server
 * sends them where it can tell (see `next.config.ts`), and this where only the
 * API could. Its title is there from the start, and the room for the rest of
 * it.
 */
export function SignedIn<T>({
  page,
  at = page,
  title,
  lede,
  address,
  addressNote,
  load,
  loading,
  without,
  children,
}: {
  page: AccountPage
  /** Where it is itself, where that is no page of everybody's. Signing in comes back there where it can, and to `page` where not. */
  at?: string
  title: ReactNode
  /** From who is signed in, which is known before the rest: as many lines as it takes, from then on. */
  lede?: ReactNode | ((account: SessionAccount) => ReactNode)
  /** Say their address under that, and whether it is proven: with what a change to it changes of what `load` fetched. */
  address?: (account: Account) => Partial<T>
  /** Beside that: see `EmailStanding`. */
  addressNote?: ReactNode
  /**
   * The same function each time, so that it is fetched once: another fetches
   * again. Where what it does changes what the session says of them, it has
   * that asked again.
   */
  load: (call: Call, refresh: () => Promise<void>) => Promise<T>
  /**
   * The page as it will be, with Skeletons for what `load` has yet to say.
   * Who is signed in is known first, and tells how much of it there will be.
   * What they change by then is kept over what `load` says, which is older,
   * and is in `changes` until it has.
   */
  loading: (
    account: SessionAccount | null | undefined,
    update: (change: Partial<T>) => void,
    changes: Partial<T>
  ) => ReactNode
  /** What there is to do without JavaScript, which the page itself needs. */
  without?: ReactNode
  children: (loaded: T, update: (change: Partial<T>) => void) => ReactNode
}) {
  const call = useApi()
  const messageOf = useMessageOf()
  const { session, error: unknown, refresh } = useSession()
  const [answer, setAnswer] = useState<T>()
  /** What has been changed here, which may be before the answer asked for first arrives. */
  const [changes, setChanges] = useState<Partial<T>>({})
  const [failure, setFailure] = useState<string>()
  const authenticated = session?.status.authenticated
  const update = useCallback((change: Partial<T>) => setChanges((before) => ({ ...before, ...change })), [])
  // Signing in comes back to the page's one address, whatever language was
  // picked on the way.
  useFollowChosenLocale(at)

  useEffect(() => {
    if (!authenticated) return
    let active = true
    load(call, refresh).then(
      (loaded) => active && setAnswer(loaded),
      async (error: unknown) => {
        // Signed out since it was asked, in another tab say: then this says so.
        if (error instanceof ApiFailure && error.code === 401) await refresh()
        if (active) setFailure(messageOf(error))
      }
    )
    return () => {
      active = false
    }
  }, [authenticated, load, call, messageOf, refresh])

  // Nothing of theirs is on the page yet, so nothing is lost by leaving it.
  const [isOut, isEmpty] = [authenticated === false, answer === undefined]
  const signIn = session && signInUrl(session, returnPageOf(at) ?? page)
  useEffect(() => {
    if (isOut && isEmpty && signIn) window.location.replace(signIn)
  }, [isOut, isEmpty, signIn])

  if (isOut && !isEmpty) {
    return (
      <NotSignedIn why={<Locale.NotSignedInSince />} href={signIn!}>
        <Locale.SignIn />
      </NotSignedIn>
    )
  }
  const error = isOut ? undefined : (unknown ?? failure)
  const account = session?.status.account
  const said = typeof lede !== 'function' ? lede : account ? lede(account) : error ? null : <Skeleton width="22ch" />
  return (
    <Page scripted title={title} lede={said}>
      <NoScripts>{without}</NoScripts>
      {address && (account || !error) ? <EmailStanding note={addressNote} onChanged={(changed) => update(address(changed))} /> : null}
      {error ? (
        <Alert status="danger" statusLabel={<Locale.StatusError />} title={<Locale.LoadFailed />}>
          {error}
        </Alert>
      ) : answer ? (
        children({ ...answer, ...changes }, update)
      ) : (
        loading(account, update, changes)
      )}
    </Page>
  )
}
