'use client'

import { useId, useState, type ReactNode } from 'react'
import { Button } from '@fairgarden/design/actions/button'
import { ApiFailure, useMessageOf } from '@fairgarden/id/lib/client/api'
import { Failure } from '@fairgarden/id/lib/ui/Failure'
import { Locale } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/_locales'
import { LocaleTags } from './_locales'
import { notKnown } from './People'
import { NOT_KNOWN } from './Unknown'
import styles from './tags.module.css'

/** Why something was not made, in words: what can't be found out now, what the API says, or that something went wrong here. */
export const useWhyNot = (): ((failure: unknown) => ReactNode) => {
  const messageOf = useMessageOf()
  return function whyNot(failure) {
    if (!(failure instanceof ApiFailure)) return <Locale.ErrorUnknown />
    const unknown = notKnown(failure)
    return unknown ? NOT_KNOWN[unknown] : messageOf(failure)
  }
}

/**
 * A button that has a file made, which takes a while for many. Where there is
 * a reason not to, `make` answers with what is said in place of that. One `of`
 * a picture, by its id, is small and under that, and is called what both say.
 */
export function Download({ make, solid = false, of, children }: { make: () => Promise<ReactNode | void>; solid?: boolean; of?: string; children: ReactNode }) {
  const id = useId()
  const [busy, setBusy] = useState(false)
  const [said, setSaid] = useState<ReactNode>()
  const whyNot = useWhyNot()
  return (
    <>
      <Button
        variant={solid ? 'solid' : 'outline'}
        size={of ? 'sm' : 'md'}
        id={id}
        aria-labelledby={of && `${id} ${of}`}
        disabled={busy}
        focusableWhenDisabled
        aria-busy={busy || undefined}
        onClick={async () => {
          setBusy(true)
          setSaid(undefined)
          setSaid((await make().catch((failure: unknown) => <Failure title={<LocaleTags.NotDrawn />}>{whyNot(failure)}</Failure>)) ?? undefined)
          setBusy(false)
        }}
      >
        {busy ? <LocaleTags.Drawing /> : children}
      </Button>
      {said ? <div className={styles.instead}>{said}</div> : null}
    </>
  )
}
