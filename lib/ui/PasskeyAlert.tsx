'use client'

import { Alert } from '@fairgarden/design/feedback/alert'
import { Button } from '@fairgarden/design/actions/button'
import type { PasskeyList } from '@fairgarden/id/lib/api/schemas'
import { LESS_PATIENCE, useApi } from '@fairgarden/id/lib/client/api'
import { useAddPasskey } from '@fairgarden/id/lib/client/add-passkey'
import { usePasskeySupport } from '@fairgarden/id/lib/client/passkeys'
import { useSession } from '@fairgarden/id/lib/client/session'
import { Failure } from '@fairgarden/id/lib/ui/Failure'
import { Stack } from '@fairgarden/id/lib/ui/Page'
import { Locale } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/_locales'

/** For an account with no passkey, after its services: the way to sign in we mean people to have. */
export function PasskeyAlert({ onAdded }: { onAdded: (passkeys: PasskeyList) => void }) {
  const supported = usePasskeySupport()
  const { session } = useSession()
  const call = useApi()
  const show = async () => onAdded(await call<PasskeyList>('passkeys'))
  const { add, busy, error } = useAddPasskey(
    { challenge: 'passkeychallenges', passkeys: 'passkeys' },
    // Of an account that had none: so any there is by now is the one.
    { onAdded: show, onAlready: show, isThere: async () => (await call<PasskeyList>('passkeys', { patience: LESS_PATIENCE })).items.length > 0 }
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
        <Failure title={<Locale.AddFailed />}>{error}</Failure>
      ) : null}
      <Stack row>
        <Button variant="solid" onClick={add} disabled={busy} aria-busy={busy || undefined}>
          {busy ? <Locale.Adding /> : <Locale.AddPasskey />}
        </Button>
      </Stack>
    </Stack>
  )
}
