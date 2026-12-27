'use client'

import type { Account } from '@fairgarden/id/lib/api/schemas'
import { ApiFailure, type Call } from '@fairgarden/id/lib/client/api'
import { useSession } from '@fairgarden/id/lib/client/session'
import { dropToken, keptToken } from '@fairgarden/id/lib/client/verification'
import { SignedIn } from '@fairgarden/id/lib/ui/SignedIn'
import { VerifySection } from '@fairgarden/id/lib/ui/VerifySection'
import { Locale } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/_locales'
import { ProfileSection, ProfileSkeleton } from './ProfileSection'

const load = async (call: Call, refresh: () => Promise<void>) => {
  // A verification link opened before signing in. If it is for another
  // account, or is too old, the page still says what is left to do; if
  // there was no answer, it is there to try again.
  const token = keptToken()
  if (token) {
    const answered = await call('accounts/me/emailproof', { method: 'POST', body: { spec: { token } } }).then(
      () => true,
      (failure: unknown) => failure instanceof ApiFailure && (failure.code === 403 || failure.code === 410)
    )
    // The session was asked for before that, and every page goes by it. The
    // token stays until it has been told: see `loading` below.
    if (answered) void refresh().finally(dropToken)
  }
  return { account: await call<Account>('accounts/me') }
}

/** Who someone is, as they tell it. Only a service they agree to share it with ever sees it. */
export default function DetailsPage() {
  const { refresh } = useSession()
  return (
    <SignedIn
      page="/account"
      title={<Locale.YourDetails />}
      lede={({ email }) => <span dir="auto">{email}</span>}
      load={load}
      loading={(account, update, changes) => (
        <>
          {/* Not while `load` is proving it with the link they opened: what the session says is about to be wrong. */}
          {account && !(changes.account?.status ?? account).emailVerified && !keptToken() ? (
            <VerifySection
              account={account.name}
              address={(changes.account?.status ?? account).email}
              onChanged={(changed) => {
                update({ account: changed })
                void refresh()
              }}
            />
          ) : null}
          <ProfileSkeleton known={account ?? undefined} />
        </>
      )}
    >
      {({ account }, update) => (
        <>
          {account.status.emailVerified ? null : (
            <VerifySection
              account={account.metadata.name}
              address={account.status.email}
              onChanged={(changed) => {
                update({ account: changed })
                // The menu says the address too.
                void refresh()
              }}
            />
          )}
          <ProfileSection account={account} onSaved={(saved) => update({ account: saved })} />
        </>
      )}
    </SignedIn>
  )
}
