'use client'

import type { ReactNode, Ref } from 'react'
import { Alert } from '@fairgarden/design/feedback/alert'
import { useText } from '@fairgarden/localization/locale'
import { Locale } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/_locales'
import { SignInElsewhere } from './SignInElsewhere'

/**
 * That something they asked for was not done, which is its `title`, and why.
 * Where no answer came, nobody knows whether it was: then what is said of
 * that is all there is. Where they were signed out meanwhile, it has the way
 * to sign in that leaves the page as it is.
 */
export function Failure({ title, ref, children }: { title?: ReactNode; ref?: Ref<HTMLDivElement>; children: ReactNode }) {
  const unanswered = useText(Locale.ErrorUnanswered)
  const signedOut = useText(Locale.ErrorSignedOut)
  return (
    <Alert ref={ref} status="danger" statusLabel={<Locale.StatusError />} title={children === unanswered ? undefined : title}>
      {children}
      {children === signedOut ? (
        <>
          {' '}
          <SignInElsewhere />
        </>
      ) : null}
    </Alert>
  )
}
