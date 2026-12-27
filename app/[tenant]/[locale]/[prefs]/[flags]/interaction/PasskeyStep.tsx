'use client'

import { useEffect, useRef } from 'react'
import { Button } from '@fairgarden/design/actions/button'
import type { Interaction } from '@fairgarden/id/lib/api/schemas'
import { useAddPasskey } from '@fairgarden/id/lib/client/add-passkey'
import { LESS_PATIENCE, useApi } from '@fairgarden/id/lib/client/api'
import { deviceKeepsPasskeys } from '@fairgarden/id/lib/client/passkeys'
import { Failure } from '@fairgarden/id/lib/ui/Failure'
import { Note, Page, Stack } from '@fairgarden/id/lib/ui/Page'
import { Locale } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/_locales'
import { LocaleInteraction } from './_locales'
import type { GoOn } from './page'
import { SignedInAs, useStartAgain } from './WhoseStep'

/**
 * A passkey for this device, offered each time someone signs in without one:
 * it is how we mean people to sign in, and one on their phone is no help on a
 * laptop. A new account is asked by the device itself right away (`prompt`),
 * where it can keep one; the page behind says what it is asking, and asks
 * again if they like.
 *
 * They can always say not now. An email is how someone signs in on a computer
 * that is not theirs, where adding one would be a mistake.
 */
export function PasskeyStep({
  interaction,
  path,
  onDone,
  onSkip,
  onStarted,
  goOn,
  prompt = false,
}: {
  interaction: Interaction
  path: (sub?: string) => string
  onDone: () => Promise<void>
  onSkip: () => void
  /** Again, as somebody else. */
  onStarted: (interaction: Interaction) => void
  goOn: GoOn
  prompt?: boolean
}) {
  const call = useApi()
  const again = useStartAgain({ path, onStarted, goOn })
  const { account } = interaction.status
  const had = account?.passkeys ?? 0
  const { add, busy, error } = useAddPasskey(
    { challenge: path('passkeychallenge'), passkeys: path('passkeys') },
    {
      onAdded: onDone,
      // Offered to a device that has one, which nothing could have said before.
      onAlready: onDone,
      isThere: async () => ((await call<Interaction>(path(), { patience: LESS_PATIENCE })).status.account?.passkeys ?? 0) > had,
      goOn: async (failure) => Boolean(await goOn(failure)),
    }
  )
  // Proving the address just took away the ones they, or someone, had.
  const removed = account?.passkeysRemoved

  const prompted = useRef(false)
  useEffect(() => {
    if (!prompt || prompted.current) return
    prompted.current = true
    deviceKeepsPasskeys().then((keeps) => {
      if (keeps) void add()
    })
    // Once, as the step appears.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <Page
      title={removed ? <LocaleInteraction.PasskeyRemovedTitle /> : <LocaleInteraction.PasskeyTitle />}
      lede={removed ? <LocaleInteraction.PasskeyRemovedLede /> : <LocaleInteraction.PasskeyLede />}
    >
      {account ? <SignedInAs account={account} again={again} disabled={busy} /> : null}
      {error ? (
        <Failure title={<Locale.AddFailed />}>{error}</Failure>
      ) : null}
      <Stack row>
        <Button variant="solid" size="lg" onClick={add} disabled={busy || again.busy} aria-busy={busy || undefined}>
          {busy ? <Locale.Adding /> : <Locale.AddPasskey />}
        </Button>
        <Button variant="text" size="lg" onClick={onSkip} disabled={busy || again.busy}>
          <LocaleInteraction.NotNow />
        </Button>
      </Stack>
      <Note>
        <LocaleInteraction.PasskeyOwnDevice />
      </Note>
    </Page>
  )
}
