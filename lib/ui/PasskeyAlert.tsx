'use client'

import { Alert } from '@fairgarden/design/feedback/alert'
import { Button } from '@fairgarden/design/actions/button'
import type { PasskeyList } from '@fairgarden/id/lib/api/schemas'
import { useApi } from '@fairgarden/id/lib/client/api'
import { useAddPasskey } from '@fairgarden/id/lib/client/add-passkey'
import { usePasskeySupport } from '@fairgarden/id/lib/client/passkeys'
import { useSession } from '@fairgarden/id/lib/client/session'
import { Stack } from '@fairgarden/id/lib/ui/Page'
import { Locale } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/_locales'

/** For an account with no passkey, after its services: the way to sign in we mean people to have. */
export function PasskeyAlert({ onAdded }: { onAdded: (passkeys: PasskeyList) => void }) {
  const supported = usePasskeySupport()
  const { session } = useSession()
  const call = useApi()
  const { add, busy, error } = useAddPasskey({ challenge: 'passkeychallenges', passkeys: 'passkeys' }, async () =>
    onAdded(await call<PasskeyList>('passkeys'))
  )
  // Nor on a preview, whose domain goes away: the passkeys page still adds one.
  if (!supported || !session || session.status.issuer.preview) return null

  return (
    <Stack tight>
      <Alert
        status="info"
        statusLabel={<Locale.StatusInformation />}
        title={<Locale.PasskeyMissingTitle />}
      >
        <Locale.PasskeyMissingNote />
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
    </Stack>
  )
}
