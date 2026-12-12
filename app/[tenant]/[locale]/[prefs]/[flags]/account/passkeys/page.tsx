'use client'

import type { PasskeyList } from '@fairgarden/id/lib/api/schemas'
import { useApi, type Call } from '@fairgarden/id/lib/client/api'
import { SignedIn } from '@fairgarden/id/lib/ui/SignedIn'
import { Locale } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/_locales'
import { PasskeysSection } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/account/PasskeysSection'

const load = async (call: Call) => ({ passkeys: await call<PasskeyList>('passkeys') })

/** The ways in to their account that need no email. */
export default function PasskeysPage() {
  const call = useApi()
  return (
    <SignedIn page="/account/passkeys" title={<Locale.Passkeys />} load={load}>
      {({ passkeys }, update) => (
        <PasskeysSection passkeys={passkeys.items} onChanged={async () => update(await load(call))} />
      )}
    </SignedIn>
  )
}
