import type { ReactNode } from 'react'
import { Button } from '@fairgarden/design/actions/button'
import { Locale } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/_locales'
import { Page, Stack } from './Page'

/**
 * In place of a page of somebody's account: why it is not there, and a button
 * to sign in for it. Only they press it. Every other page sends them by
 * itself, and would go on doing so for as long as it does not work.
 */
export function NotSignedIn({ why, href, children }: { why: ReactNode; href: string; children: ReactNode }) {
  return (
    <Page title={<Locale.NotSignedIn />} lede={why}>
      <Stack row>
        <Button variant="solid" size="lg" render={<a href={href} />} nativeButton={false}>
          {children}
        </Button>
      </Stack>
    </Page>
  )
}
