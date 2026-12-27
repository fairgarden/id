'use client'

import type { Account, DetailRequestList } from '@fairgarden/id/lib/api/schemas'
import type { Call } from '@fairgarden/id/lib/client/api'
import { useChecking } from '@fairgarden/id/lib/client/checking'
import { dropToken, keptToken } from '@fairgarden/id/lib/client/verification'
import { SignedIn } from '@fairgarden/id/lib/ui/SignedIn'
import { InRoom, Said } from '@fairgarden/id/lib/ui/Standing'
import { Locale } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/_locales'
import { ProfileSection, ProfileSkeleton } from './ProfileSection'

const load = async (call: Call, refresh: () => Promise<void>) => {
  // A verification link opened before signing in, or not answered for yet. If
  // it is for another account, too old, or there is no answer again, the page
  // still says what is left to do.
  const token = keptToken()
  if (token) await call('accounts/me/emailproof', { method: 'POST', body: { spec: { token } } }).catch(() => undefined)
  const [account, requests] = await Promise.all([call<Account>('accounts/me'), call<DetailRequestList>('detailrequests')])
  // The session was asked for before that, and every page goes by it. The
  // token stays until it has been told: see `loading` below.
  if (token) void refresh().finally(dropToken)
  return { account, requests: requests.items }
}

/** Why somebody who would check other people's details can't yet, beside the address they have yet to prove. The sidebar has it asked, which may take a while, and nothing waits for it. */
function WhyNotYet() {
  return (
    <InRoom so={useChecking()?.unproven ?? false}>
      <Said>
        <Locale.ChecksUnproven />
      </Said>
    </InRoom>
  )
}

/** Who someone is, as they tell it, and which of it somebody has checked. Only a service they agree to share it with ever sees it. */
export default function DetailsPage() {
  return (
    <SignedIn page="/account" title={<Locale.YourDetails />} address={(account) => ({ account })} addressNote={<WhyNotYet />} load={load} loading={() => <ProfileSkeleton />}>
      {({ account, requests }, update) => <ProfileSection account={account} requests={requests} onChanged={update} />}
    </SignedIn>
  )
}
