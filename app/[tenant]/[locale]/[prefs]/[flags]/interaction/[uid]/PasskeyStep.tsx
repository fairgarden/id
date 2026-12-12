'use client'

import { useState } from 'react'
import { Alert } from '@fairgarden/design/feedback/alert'
import { Button } from '@fairgarden/design/actions/button'
import type { Interaction, Passkey, PasskeyChallenge } from '@fairgarden/id/lib/api/schemas'
import { useApi, useMessageOf } from '@fairgarden/id/lib/client/api'
import { register, wasCancelled } from '@fairgarden/id/lib/client/passkeys'
import { Panel, Stack } from '@fairgarden/id/lib/ui/Panel'
import { Locale } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/_locales'
import { LocaleInteraction } from './_locales'

/** Offered after signing in by email, until there is a passkey. */
export function PasskeyStep({
  interaction,
  path,
  onDone,
  onSkip,
}: {
  interaction: Interaction
  path: (sub?: string) => string
  onDone: () => Promise<void>
  onSkip: () => void
}) {
  const call = useApi()
  const messageOf = useMessageOf()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string>()

  const add = async () => {
    setError(undefined)
    setBusy(true)
    try {
      const challenge = await call<PasskeyChallenge>(path('passkeychallenge'), {
        method: 'POST',
        body: { spec: { purpose: 'Register' } },
      })
      const credential = await register(challenge.status.options)
      await call<Passkey>(path('passkeys'), { method: 'POST', body: { spec: { credential } } })
      await onDone()
    } catch (failure) {
      if (!wasCancelled(failure)) setError(messageOf(failure))
      setBusy(false)
    }
  }

  return (
    <Panel
      eyebrow={interaction.spec.issuer.name}
      title={<LocaleInteraction.PasskeyTitle />}
      lede={<LocaleInteraction.PasskeyLede />}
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
    </Panel>
  )
}
