import { headers } from 'next/headers'
import { Button } from '@fairgarden/design/actions/button'
import { Link as TextLink } from '@fairgarden/design/actions/link'
import { indicators } from '@fairgarden/id/lib/indicators'
import { Link } from '@fairgarden/id/lib/link'
import { serviceOf } from '@fairgarden/id/lib/server/for-page'
import { requireSite } from '@fairgarden/id/lib/server/site'
import { Note, Page, Stack } from '@fairgarden/id/lib/ui/Page'
import { Locale } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/_locales'

// The address says which service asked, and the page is there without JavaScript.
export const dynamic = 'force-dynamic'

/**
 * oidc-provider asks here before ending a session: a service can send someone
 * to sign out, but only they can confirm it. The form posts the token it was
 * given back to oidc-provider.
 */
export default async function SignOut({
  params,
  searchParams,
}: {
  params: Promise<{ tenant: string; locale: string }>
  searchParams: Promise<{ xsrf?: string | string[]; client?: string | string[] }>
}) {
  const [{ tenant, locale }, { xsrf, client }] = [await params, await searchParams]
  const [{ prefs }, service] = [await indicators.read(params), await serviceOf(tenant, locale, client)]
  const { basePath } = await requireSite(tenant, await headers())
  return (
    <Page
      title={<Locale.SignOutTitle />}
      lede={service ? <Locale.SignOutAskedLede client={service.name} /> : <Locale.SignOutLede />}
    >
      <form method="post" action={`${basePath}/oidc/session/end/confirm`}>
        <input type="hidden" name="xsrf" value={xsrf} />
        <Stack row>
          <Button type="submit" variant="solid" size="lg" name="logout" value="yes" autoFocus>
            <Locale.SignOut />
          </Button>
          <Button type="submit" size="lg">
            <Locale.StaySignedIn gender={prefs.gender ?? 'other'} />
          </Button>
        </Stack>
      </form>
      <Note>
        <TextLink render={<Link href="/account/passkeys#sign-out-everywhere" />}>
          <Locale.SignOutEverywhere />
        </TextLink>
      </Note>
    </Page>
  )
}
