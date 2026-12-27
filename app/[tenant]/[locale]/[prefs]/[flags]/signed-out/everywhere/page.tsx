'use client'

import { Button } from '@fairgarden/design/actions/button'
import { Link as TextLink } from '@fairgarden/design/actions/link'
import { Link, useIndicators } from '@fairgarden/id/lib/link'
import { Note, Page, Stack } from '@fairgarden/id/lib/ui/Page'
import { Locale } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/_locales'

// Where “Sign Out Everywhere” leaves whoever did not stay signed in here.
export default function SignedOutEverywhere() {
  const gender = useIndicators().prefs.gender ?? 'other'
  return (
    <Page title={<Locale.SignedOutTitle gender={gender} />} lede={<Locale.SignedOutEverywhereLede />}>
      <Stack row>
        <Button render={<Link href="/account" />} nativeButton={false}>
          <Locale.SignInAgain />
        </Button>
      </Stack>
      <Note>
        <Locale.LostDevice />{' '}
        <TextLink render={<Link href="/account/passkeys" />}>
          <Locale.Passkeys />
        </TextLink>
      </Note>
    </Page>
  )
}
