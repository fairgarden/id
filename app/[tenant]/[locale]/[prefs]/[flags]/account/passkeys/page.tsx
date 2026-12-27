'use client'

import type { PasskeyList } from '@fairgarden/id/lib/api/schemas'
import { useApi, type Call } from '@fairgarden/id/lib/client/api'
import { useSession } from '@fairgarden/id/lib/client/session'
import { SignedIn } from '@fairgarden/id/lib/ui/SignedIn'
import { Locale } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/_locales'
import { PasskeysSection, PasskeysSkeleton } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/account/PasskeysSection'
import { SignOutEverywhere } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/account/SignOutEverywhere'

const load = async (call: Call) => ({ passkeys: await call<PasskeyList>('passkeys') })

/** The ways in to their account that need no email; and out of it, wherever they or anybody else came in. */
export default function PasskeysPage() {
  const call = useApi()
  const { refresh } = useSession()
  const changed = async (update: (change: Awaited<ReturnType<typeof load>>) => void) => {
    update(await load(call))
    // The next page goes by what the session says they have.
    void refresh()
  }
  return (
    <SignedIn
      page="/account/passkeys"
      title={<Locale.Passkeys />}
      load={load}
      loading={(account, update, changes) => (
        <>
          {changes.passkeys ? (
            <PasskeysSection passkeys={changes.passkeys.items} onChanged={() => changed(update)} />
          ) : (
            <>
              {/* None is all there is to know of none, so then this is the page. */}
              {account?.passkeys === 0 ? <PasskeysSection passkeys={[]} onChanged={() => changed(update)} /> : null}
              <PasskeysSkeleton count={account?.passkeys ?? 1} elsewhere={account?.passkeysElsewhere ?? 0} />
            </>
          )}
          {/* Once there is as much over it as there will be. */}
          {account ? <SignOutEverywhere passkeys={changes.passkeys?.items.length ?? account.passkeys + account.passkeysElsewhere} /> : null}
        </>
      )}
    >
      {({ passkeys }, update) => (
        <>
          <PasskeysSection passkeys={passkeys.items} onChanged={() => changed(update)} />
          <SignOutEverywhere passkeys={passkeys.items.length} />
        </>
      )}
    </SignedIn>
  )
}
