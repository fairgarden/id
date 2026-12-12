'use client'

import { Alert } from '@fairgarden/design/feedback/alert'
import { Button } from '@fairgarden/design/actions/button'
import { useAddPasskey } from '@fairgarden/id/lib/client/add-passkey'
import { usePasskeySupport } from '@fairgarden/id/lib/client/passkeys'
import { Stack } from '@fairgarden/id/lib/ui/Panel'
import { Locale } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/_locales'
import { LocaleAccount } from './_locales'

/** For an account with no passkey, near the top: the way to sign in we mean people to have. */
export function PasskeyAlert({ onAdded }: { onAdded: () => Promise<void> }) {
  const supported = usePasskeySupport()
  const { add, busy, error } = useAddPasskey({ challenge: 'passkeychallenges', passkeys: 'passkeys' }, onAdded)
  if (!supported) return null

  return (
    <>
      <Alert
        status="info"
        statusLabel={<Locale.StatusInformation />}
        title={<LocaleAccount.PasskeyMissingTitle />}
      >
        <LocaleAccount.PasskeyMissingNote />
      </Alert>
      {error ? (
        <Alert status="danger" statusLabel={<Locale.StatusError />} title={<Locale.AddFailed />}>
          {error}
        </Alert>
      ) : null}
      <Stack row>
        <Button variant="solid" onClick={add} disabled={busy} aria-busy={busy || undefined}>
          {busy ? <Locale.Adding /> : <Locale.AddPasskey />}
        </Button>
      </Stack>
    </>
  )
}
