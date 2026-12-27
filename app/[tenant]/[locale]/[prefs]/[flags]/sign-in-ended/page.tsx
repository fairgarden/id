'use client'

import { Page } from '@fairgarden/id/lib/ui/Page'
import { Locale } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/_locales'

// Where oidc-provider sends a sign-in that it has no more of, as a tab that
// was left open goes on with it: see `renderError` in lib/server/provider.ts.
export default function SignInEnded() {
  return <Page title={<Locale.SignInEnded />} lede={<Locale.SignInEndedLede />} />
}
