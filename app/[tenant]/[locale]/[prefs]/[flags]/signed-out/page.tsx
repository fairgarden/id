import { Button } from '@fairgarden/design/actions/button'
import { indicators } from '@fairgarden/id/lib/indicators'
import { Link } from '@fairgarden/id/lib/link'
import { serviceOf } from '@fairgarden/id/lib/server/for-page'
import { Page, Stack } from '@fairgarden/id/lib/ui/Page'
import { Locale } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/_locales'

// The address says which service it was, and the page is there without JavaScript.
export const dynamic = 'force-dynamic'

/**
 * Where signing out ends. A service is only named and led back to where the
 * site has one by that client ID, whatever the address says.
 */
export default async function SignedOut({
  params,
  searchParams,
}: {
  params: Promise<{ tenant: string; locale: string }>
  searchParams: Promise<{ client?: string | string[] }>
}) {
  const { tenant, locale } = await params
  const [{ prefs }, service] = [await indicators.read(params), await serviceOf(tenant, locale, (await searchParams).client)]
  return (
    <Page
      title={<Locale.SignedOutTitle gender={prefs.gender ?? 'other'} />}
      lede={service ? <Locale.SignedOutOfLede client={service.name} /> : <Locale.SignedOutLede />}
    >
      <Stack row>
        <Button render={service?.url ? <a href={service.url} /> : <Link href="/account" />} nativeButton={false}>
          <Locale.SignInAgain />
        </Button>
      </Stack>
    </Page>
  )
}
