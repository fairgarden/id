'use client'

import { useEffect, useState } from 'react'
import { Alert } from '@fairgarden/design/feedback/alert'
import { Checkbox } from '@fairgarden/design/forms/checkbox'
import type { Session, Status } from '@fairgarden/id/lib/api/schemas'
import { LESS_PATIENCE, sendAndLook, useApi, useMessageOf } from '@fairgarden/id/lib/client/api'
import { useHref } from '@fairgarden/id/lib/link'
import { Failure } from '@fairgarden/id/lib/ui/Failure'
import { Note, Section, Stack } from '@fairgarden/id/lib/ui/Page'
import { RemoveDialog } from '@fairgarden/id/lib/ui/RemoveDialog'
import { Locale } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/_locales'
import { LocaleAccount } from './_locales'

/** What a link to it ends in. */
const SIGN_OUT_EVERYWHERE = 'sign-out-everywhere'

/** Being signed out of this account in every browser, by choice all but this one, and of every service. Whoever has passkeys is told that one on a lost device still signs in. */
export function SignOutEverywhere({ passkeys }: { passkeys: number }) {
  const call = useApi()
  const toHref = useHref()
  const messageOf = useMessageOf()
  const [stay, setStay] = useState(false)
  const [done, setDone] = useState(false)
  const [error, setError] = useState<string>()
  // It is not there yet as the browser looks for what a link leads to.
  useEffect(() => {
    if (window.location.hash === `#${SIGN_OUT_EVERYWHERE}`) document.getElementById(SIGN_OUT_EVERYWHERE)?.scrollIntoView()
  }, [])

  const signOut = async () => {
    setDone(false)
    setError(undefined)
    try {
      // The session that asks is `current`, whichever it is.
      await sendAndLook<unknown>(
        () => call<Status>(`sessions${stay ? `?${new URLSearchParams({ fieldSelector: 'metadata.name!=current' })}` : ''}`, { method: 'DELETE' }),
        async () => {
          const { status } = await call<Session>('sessions/current', { patience: LESS_PATIENCE })
          return status.authenticated ? undefined : status
        }
      )
      if (stay) return setDone(true)
      window.location.assign(toHref('/signed-out/everywhere'))
      // Until that page is there, this one is still on its way out.
      await new Promise(() => undefined)
    } catch (failure) {
      setError(messageOf(failure))
    }
  }

  return (
    <Section id={SIGN_OUT_EVERYWHERE} title={<Locale.SignOutEverywhere />}>
      <Note>
        <LocaleAccount.SignOutEverywhereNote />
      </Note>
      {passkeys > 0 ? (
        <Note>
          <Locale.LostDevice />
        </Note>
      ) : null}
      {done ? (
        <Alert status="success" statusLabel={<Locale.StatusSuccess />}>
          <LocaleAccount.SignedOutElsewhere />
        </Alert>
      ) : null}
      {error ? <Failure>{error}</Failure> : null}
      <Stack row>
        <RemoveDialog
          variant="outline"
          title={<LocaleAccount.SignOutEverywhereTitle />}
          note={<LocaleAccount.SignOutEverywhereAfter />}
          choice={
            <Checkbox checked={stay} onCheckedChange={(checked) => setStay(checked === true)}>
              <LocaleAccount.SignOutEverywhereStay />
            </Checkbox>
          }
          remove={<LocaleAccount.SignOutEverywhere />}
          removing={<LocaleAccount.SigningOut />}
          keep={<Locale.Cancel />}
          onRemove={signOut}
        >
          <LocaleAccount.SignOutEverywhere />
        </RemoveDialog>
      </Stack>
    </Section>
  )
}
