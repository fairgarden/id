'use client'

import { useRouter } from 'next/navigation'
import { useSession } from '@fairgarden/id/lib/client/session'
import { VerifySection } from '@fairgarden/id/lib/ui/VerifySection'

/** What is left to do about somebody's own address, as on the page of their details. This one is made for whoever asks, so it is asked for again once that is done, or the address is another. */
export function ProveFirst({ account, address }: { account: string; address: string }) {
  const router = useRouter()
  const { refresh } = useSession()
  return (
    <VerifySection
      account={account}
      address={address}
      onChanged={() => {
        // The menu says the address too, and offers what they may.
        void refresh()
        router.refresh()
      }}
    />
  )
}
