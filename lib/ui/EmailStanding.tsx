'use client'

import { useState, type ReactNode } from 'react'
import { Button } from '@fairgarden/design/actions/button'
import { Skeleton } from '@fairgarden/design/feedback/skeleton'
import type from '@fairgarden/design/utils/type.module.css'
import type { Account } from '@fairgarden/id/lib/api/schemas'
import { useSession } from '@fairgarden/id/lib/client/session'
import { keptToken } from '@fairgarden/id/lib/client/verification'
import { Locale } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/_locales'
import { Standing, Verified } from './Standing'
import { useProvenElsewhere, VerifySection } from './VerifySection'
import styles from './standing.module.css'

/**
 * Somebody's email address, and beside it whether they have proven it. It is
 * there from the start, as tall as it will be, so that nothing under it moves
 * once it is known; what is left to do about it opens where they ask for it.
 * `note` says more of it, and is known later still: it has its room beside
 * them, or under them in a window too narrow for that, from the start.
 */
export function EmailStanding({ note, onChanged }: { note?: ReactNode; onChanged: (account: Account) => void }) {
  const { session, refresh } = useSession()
  const [open, setOpen] = useState(false)
  const account = session?.status.account
  // While the page proves it with the link they opened, what the session says is about to be wrong.
  const known = account && (account.emailVerified || !keptToken()) ? account : undefined
  const changed = (now: Account) => {
    onChanged(now)
    // The menu says the address too.
    void refresh()
  }
  const unproven = known && !known.emailVerified ? known : undefined
  useProvenElsewhere(open ? undefined : unproven?.name, changed)
  return (
    <div>
      <p className={`${type.typeSmall} ${styles.address}`}>
        {account ? <span dir="auto">{account.email}</span> : <Skeleton width="22ch" />}
      </p>
      <Standing
        action={
          unproven ? (
            <Button variant="text" size="sm" aria-expanded={open} onClick={() => setOpen(!open)}>
              <Locale.VerifyAddress />
            </Button>
          ) : null
        }
        note={note}
      >
        {known ? <Verified verified={known.emailVerified} /> : <Skeleton width="10ch" />}
      </Standing>
      {unproven && open ? <VerifySection account={unproven.name} address={unproven.email} onChanged={changed} /> : null}
    </div>
  )
}
