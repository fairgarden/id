import ThemeToggle from '@fairgarden/id/lib/theme'
import { titled } from '@fairgarden/id/lib/titled'
import { Page } from '@fairgarden/id/lib/ui/Page'
import { Locale } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/_locales'

export const generateMetadata = titled(Locale.Appearance)

/** How this browser shows the site: nothing kept in the account, so nobody has to be signed in. */
export default function AppearancePage() {
  return (
    <Page title={<Locale.Appearance />}>
      <ThemeToggle />
    </Page>
  )
}
