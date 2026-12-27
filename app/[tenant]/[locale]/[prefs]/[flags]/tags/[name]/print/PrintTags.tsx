'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useRouter } from 'next/navigation'
import { Failure } from '@fairgarden/id/lib/ui/Failure'
import { LocaleTags as LocaleBatch } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/tags/[name]/_locales'
import { useStillRight } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/tags/[name]/useStillRight'
import { useWhyNot } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/tags/Download'
import { PrintNow } from './PrintNow'

/**
 * Have name tags printed, `usernames` being whose are on the page: only once
 * it is known that they are still right. Otherwise the page is made anew, with
 * those that are, and this stays to say so when there are none.
 */
export function PrintTags({ batch, usernames }: { batch: string; usernames: readonly string[] }) {
  const router = useRouter()
  const stillRight = useStillRight(batch, () => router.refresh())
  const whyNot = useWhyNot()
  const [busy, setBusy] = useState(false)
  const [said, setSaid] = useState<ReactNode>()
  const saying = useRef<HTMLDivElement>(null)
  const isEmpty = usernames.length === 0
  // The button goes with the last of them, and the keyboard was on that.
  useEffect(() => {
    if (isEmpty) saying.current?.focus()
  }, [isEmpty])

  const print = async () => {
    setBusy(true)
    setSaid(undefined)
    const not = await stillRight(usernames).catch((failure: unknown) => <Failure title={<LocaleBatch.NothingMadeYet />}>{whyNot(failure)}</Failure>)
    setSaid(not)
    setBusy(false)
    if (!not) window.print()
  }
  return (
    <>
      {isEmpty ? null : <PrintNow onPrint={print} busy={busy} />}
      {said ? (
        <div ref={saying} tabIndex={-1}>
          {said}
        </div>
      ) : null}
    </>
  )
}
