'use client'

import { useId, useState, type ReactNode } from 'react'
import { Button } from '@fairgarden/design/actions/button'
import { Failure } from '@fairgarden/id/lib/ui/Failure'
import { Locale } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/_locales'
import { LocaleTags } from './_locales'

/** A button that has a file made, which takes a while for many. One `of` a picture, by its id, is small and under that, and is called what both say. */
export function Download({ make, solid = false, of, children }: { make: () => Promise<void>; solid?: boolean; of?: string; children: ReactNode }) {
  const id = useId()
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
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
          setFailed(false)
          await make().catch(() => setFailed(true))
          setBusy(false)
        }}
      >
        {busy ? <LocaleTags.Drawing /> : children}
      </Button>
      {failed ? (
        <Failure title={<LocaleTags.NotDrawn />}>
          <Locale.ErrorUnknown />
        </Failure>
      ) : null}
    </>
  )
}
