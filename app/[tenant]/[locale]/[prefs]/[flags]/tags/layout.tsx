import type { ReactNode } from 'react'
import { pageSite } from '@fairgarden/id/lib/server/brand'
import { titled } from '@fairgarden/id/lib/titled'
import { Locale } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/_locales'
import { OrganizationProvider } from './Organization'

export const generateMetadata = titled(Locale.NameTags)

/** What a tag has of the organization is its own name and logo, and not this service's. */
export default async function Layout({ params, children }: { params: Promise<{ tenant: string; locale: string }>; children: ReactNode }) {
  const { tenant, locale } = await params
  return <OrganizationProvider organization={await pageSite(tenant, locale)}>{children}</OrganizationProvider>
}
