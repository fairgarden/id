'use client'

import { Link as TextLink } from '@fairgarden/design/actions/link'
import { signInUrl, useSession } from '@fairgarden/id/lib/client/session'
import { Locale } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/_locales'

/** The way to sign in that leaves this page as it is, with what is typed on it. */
export function SignInElsewhere() {
  const { session } = useSession()
  return session ? (
    <TextLink href={signInUrl(session, '/account')} target="_blank">
      <Locale.SignInElsewhere />
    </TextLink>
  ) : null
}
