import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { ClientProvider } from '@fairgarden/design/utils/ClientProvider'
import '@fairgarden/design/utils/global.css'
import '@fairgarden/design/utils/fonts'
import { indicators } from '@fairgarden/id/lib/indicators'
import { previewTenantServed } from '@fairgarden/id/lib/server/site'

import { Locale, LocaleProvider } from './_locales'
import './icons.css'
import styles from './layout.module.css'

// Read when the pages are built, so a white-label deployment names itself by
// setting FG_ID_NAME before its build.
const name = process.env.FG_ID_NAME ?? 'FairGarden'

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: { default: name, template: `%s · ${name}` },
    description: await Locale.SiteDescription.text({ name }),
    robots: { index: false, follow: false },
  }
}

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

/**
 * The root layout sits below all three indicator segments so the theme can
 * go on <html>, where the design system reads it: `data-theme` forces a
 * mode, and leaving it off follows the OS.
 */
export default indicators.layout(async ({ children, params, locale, prefs }) => {
  await served(params.tenant)
  return (
    <LocaleProvider.Html locale={locale} data-theme={prefs.theme}>
      <body className={styles.body}>
        <ClientProvider locale={locale}>{children}</ClientProvider>
      </body>
    </LocaleProvider.Html>
  )
})
