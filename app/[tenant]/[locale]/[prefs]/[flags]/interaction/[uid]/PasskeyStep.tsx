'use client'

import { useEffect, useRef } from 'react'
import { Alert } from '@fairgarden/design/feedback/alert'
import { Button } from '@fairgarden/design/actions/button'
import type { Interaction } from '@fairgarden/id/lib/api/schemas'
import { useAddPasskey } from '@fairgarden/id/lib/client/add-passkey'
import { deviceKeepsPasskeys } from '@fairgarden/id/lib/client/passkeys'
import { Note, Panel, Stack } from '@fairgarden/id/lib/ui/Panel'
import { Locale } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/_locales'
import { LocaleInteraction } from './_locales'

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
  prompt = false,
}: {
  interaction: Interaction
  path: (sub?: string) => string
  onDone: () => Promise<void>
  onSkip: () => void
  prompt?: boolean
}) {
  const { add, busy, error } = useAddPasskey(
    { challenge: path('passkeychallenge'), passkeys: path('passkeys') },
    onDone,
    // Offered to a device that has one, which nothing could have said before.
    onDone
  )
  // Proving the address just took away the ones they, or someone, had.
  const removed = interaction.status.account?.passkeysRemoved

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
    <Panel
      eyebrow={interaction.spec.issuer.name}
      title={removed ? <LocaleInteraction.PasskeyRemovedTitle /> : <LocaleInteraction.PasskeyTitle />}
      lede={removed ? <LocaleInteraction.PasskeyRemovedLede /> : <LocaleInteraction.PasskeyLede />}
    >
      {error ? (
        <Alert status="danger" statusLabel={<Locale.StatusError />} title={<Locale.AddFailed />}>
          {error}
        </Alert>
      ) : null}
      <Stack row>
        <Button variant="solid" size="lg" onClick={add} disabled={busy} aria-busy={busy || undefined}>
          {busy ? <Locale.Adding /> : <Locale.AddPasskey />}
        </Button>
        <Button variant="text" size="lg" onClick={onSkip} disabled={busy}>
          <LocaleInteraction.NotNow />
        </Button>
      </Stack>
      <Note>
        <LocaleInteraction.PasskeyOwnDevice />
      </Note>
    </Panel>
  )
}
