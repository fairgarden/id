'use client'

import { useEffect, useRef, type ReactNode } from 'react'
import { Locale } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/_locales'
import { Failure } from './Failure'

/**
 * That something was not saved, and why. It goes right over the button for it:
 * the top of a long form is a screen away on a phone, where whoever pressed
 * the button would not see it. Drawn anew for each time that they do.
 */
export function Refused({ children }: { children: ReactNode }) {
  const alert = useRef<HTMLDivElement>(null)
  useEffect(() => {
    // Not what the effect answers with: in newer browsers it is a promise, which React would call as the way to clean up.
    alert.current?.scrollIntoView({ block: 'nearest' })
  }, [])
  return (
    <Failure ref={alert} title={<Locale.SaveFailed />}>
      {children}
    </Failure>
  )
}
