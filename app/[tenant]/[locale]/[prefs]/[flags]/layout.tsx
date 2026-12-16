import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
// Before any component: it says which of their cascade layers comes first.
import '@fairgarden/design/utils/global.css'
import '@fairgarden/design/utils/fonts'
import { Ground } from '@fairgarden/design/foundations/ground'
import { ClientProvider } from '@fairgarden/design/utils/ClientProvider'
import { DocumentHead } from '@fairgarden/design/utils/document'
import { indicators } from '@fairgarden/id/lib/indicators'
import { pageBrand } from '@fairgarden/id/lib/server/brand'
import { previewTenantServed } from '@fairgarden/id/lib/server/site'
import { Frame } from '@fairgarden/id/lib/ui/Frame'

import { Locale, LocaleProvider } from './_locales'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ tenant: string; locale: string }>
}): Promise<Metadata> {
  const { tenant, locale } = await params
  const { name } = await pageBrand(tenant, locale)
  const title = `${name} ${await Locale.Account.text()}`
  return {
    // Each page under it says which it is: see `lib/titled.ts`.
    title: { default: title, template: `%s · ${title}` },
    description: await Locale.SiteDescription.text({ name }),
    robots: { index: false, follow: false },
  }
}

/**
 * The design system's viewport: as wide as the device, at `initial-scale=1`,
 * so a page that runs wider than the screen in large text scrolls sideways
 * rather than zooming out and undoing the reader's text size.
 */
export { viewport } from '@fairgarden/design/utils/document'

// Every locale, theme and flag combination, so each variant of every page
// below is prerendered — for the one tenant a deployment serves, when it
// serves one. Anything else renders on demand and is cached.
export const generateStaticParams = indicators.generateStaticParams

// Cached pages are made again after a minute: a preview's tenant refused
// before it was added is then found, rather than refused until the next deploy.
export const revalidate = 60

/**
 * A deployment serving many tenants serves only those it was told to: on a
 * preview, a tenant nobody added is not found, rather than a site anyone
 * could conjure — and have cached — by naming a hostname in its path. A
 * tenant's own domain reaches this deployment only once pointed at it. (The
 * API refuses an unknown tenant on any host, which is what keeps data out of
 * reach; these pages hold none.) Only the hostname is needed, so the pages
 * stay cacheable: nothing here reads the request.
 */
const served = async (segment: unknown): Promise<void> => {
  if (!(await previewTenantServed(segment))) notFound()
}

/** Every page is on this one: what tells this app from the others on its site. */
const GROUND = 'rose'

/**
 * The root layout sits below all three indicator segments so the theme can
 * go on <html>, where the design system reads it: `data-theme` forces a
 * mode, and leaving it off follows the OS.
 */
export default indicators.layout(async ({ children, params, locale, prefs }) => {
  await served(params.tenant)
  return (
    // The ground is on <html> too, for what is outside the body: the gutter
    // the scrollbar has to itself, and past the end of the page.
    <LocaleProvider.Html locale={locale} data-theme={prefs.theme} data-ground={GROUND} data-scroll-behavior="smooth">
      <head>
        {/* Text is as large as the device is set to make it, Apple's included. */}
        <DocumentHead />
      </head>
      <Ground preset={GROUND} render={<body />}>
        <ClientProvider locale={locale}>
          <Frame brand={await pageBrand(params.tenant, locale)}>{children}</Frame>
        </ClientProvider>
      </Ground>
    </LocaleProvider.Html>
  )
})
