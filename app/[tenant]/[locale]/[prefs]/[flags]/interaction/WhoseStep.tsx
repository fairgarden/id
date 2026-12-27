'use client'

import { useState } from 'react'
import { Button } from '@fairgarden/design/actions/button'
import type { Interaction } from '@fairgarden/id/lib/api/schemas'
import { useApi, useMessageOf } from '@fairgarden/id/lib/client/api'
import { genderOf } from '@fairgarden/id/lib/gender'
import { Failure } from '@fairgarden/id/lib/ui/Failure'
import { Note, Page, Stack } from '@fairgarden/id/lib/ui/Page'
import styles from '@fairgarden/id/lib/ui/page.module.css'
import { LocaleInteraction } from './_locales'
import type { GoOn } from './page'

type Account = NonNullable<Interaction['status']['account']>

/**
 * Start again, for whoever a sign-in turned out not to be for. Another takes
 * its place, so that nothing done in this one can reach whoever is next, and
 * what they entered in it is gone with it.
 */
export const useStartAgain = ({
  path,
  onStarted,
  goOn,
}: {
  path: (sub?: string) => string
  onStarted: (interaction: Interaction) => void
  goOn: GoOn
}) => {
  const call = useApi()
  const messageOf = useMessageOf()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string>()
  const startAgain = async () => {
    setError(undefined)
    setBusy(true)
    try {
      onStarted(await call<Interaction>(path('login'), { method: 'DELETE' }))
    } catch (failure) {
      if (await goOn(failure)) return
      setError(messageOf(failure))
      setBusy(false)
    }
  }
  return { startAgain, busy, error }
}

type Again = ReturnType<typeof useStartAgain>

const NotStarted = ({ error }: Pick<Again, 'error'>) =>
  error ? <Failure title={<LocaleInteraction.SignInFailed />}>{error}</Failure> : null

/** Whose sign-in it is, over each page that goes on with it, and the way out for whoever it is not. */
export function SignedInAs({ account, again, disabled }: { account: Account; again: Again; disabled: boolean }) {
  return (
    <>
      <NotStarted error={again.error} />
      <Stack row>
        <p className={styles.wraps}>
          <LocaleInteraction.SignedInAs email={account.email} gender={genderOf(account.gender) ?? 'other'} />
        </p>
        <Button variant="text" onClick={again.startAgain} disabled={disabled || again.busy} aria-busy={again.busy || undefined}>
          <LocaleInteraction.UseDifferentEmail />
        </Button>
      </Stack>
    </>
  )
}

/**
 * Somebody is signed in to it who may not be the person asking: the address
 * they gave (`typed`) is not the one it is for, or nothing says whether it is.
 * That comes of a slip of the keyboard whose answer was lost, or of another
 * person in another tab. Whoever holds this browser gave either address, so
 * both can be told here; and it is for them to say who goes on.
 */
export function WhoseStep({
  account: { email },
  typed,
  onGoOn,
  ...rest
}: Parameters<typeof useStartAgain>[0] & { account: Account; typed?: string; onGoOn: () => void }) {
  const again = useStartAgain(rest)
  const goOn = (
    <Button key="on" variant={typed ? 'outline' : 'solid'} size="lg" className={styles.wrapsLabel} onClick={onGoOn} disabled={again.busy}>
      <LocaleInteraction.GoOnAs email={email} />
    </Button>
  )
  const startAgain = (
    <Button
      key="again"
      variant={typed ? 'solid' : 'outline'}
      size="lg"
      onClick={again.startAgain}
      disabled={again.busy}
      aria-busy={again.busy || undefined}
    >
      <LocaleInteraction.StartAgain />
    </Button>
  )
  return (
    <Page
      title={<LocaleInteraction.WhoseTitle />}
      lede={
        <span className={styles.wraps}>
          {typed ? <LocaleInteraction.WhoseLedeTyped typed={typed} email={email} /> : <LocaleInteraction.WhoseLede email={email} />}
        </span>
      }
    >
      <NotStarted error={again.error} />
      <Stack row>{typed ? [startAgain, goOn] : [goOn, startAgain]}</Stack>
      <Note>
        <LocaleInteraction.WhoseNote />
      </Note>
    </Page>
  )
}
