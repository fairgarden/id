'use client'

import type { ReactNode } from 'react'
import { useSelectedLayoutSegments } from 'next/navigation'
import { ToastProvider } from '@fairgarden/design/feedback/toast'
import { NavigationBar } from '@fairgarden/design/navigation/navigation-bar'
import { SidebarNav, type SidebarNavItem } from '@fairgarden/design/navigation/sidebar-nav'
import { AppLayout, AppLayoutDrawer } from '@fairgarden/design/page/app-layout'
import type { Brand } from '@fairgarden/id/lib/brand'
import { CheckingProvider, useChecking } from '@fairgarden/id/lib/client/checking'
import { SessionProvider } from '@fairgarden/id/lib/client/session'
import { Link } from '@fairgarden/id/lib/link'
import { ACCOUNT_PAGES } from '@fairgarden/id/lib/pages'
import { useThemeOnPage } from '@fairgarden/id/lib/theme'
import { useText } from '@fairgarden/localization/locale'
import { Locale } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/_locales'
import { AccountMenu } from './AccountMenu'
import { BrandMark } from './BrandMark'

/** The sidebar: someone's account, and what becomes of it. */
const useNavigation = (): SidebarNavItem[] => [
  {
    title: useText(Locale.YourAccount),
    items: [
      { title: useText(Locale.YourServices), href: '/' },
      { title: useText(Locale.YourDetails), href: '/account' },
      { title: useText(Locale.Passkeys), href: '/account/passkeys' },
      { title: useText(Locale.ChecksDone), href: '/account/checks' },
    ],
  },
  {
    title: useText(Locale.Privacy),
    items: [
      { title: useText(Locale.WhatYouShare), href: '/account/sharing' },
      { title: useText(Locale.Decisions), href: '/account/decisions' },
      { title: useText(Locale.Policy), href: '/policy' },
    ],
  },
]

/** Every page beside the sidebar, whether or not it is offered there. */
const LISTED: readonly string[] = [...ACCOUNT_PAGES, '/policy', '/checks/request', '/positions']

/** The one it is offered under, where it is itself: one of the name tags that were made, a tray, or a position is not. */
const listedAs = (page: string): string => (page === '/checks/request' ? '/checks' : page.startsWith('/tags/') ? '/tags' : page.startsWith('/positions/') ? '/positions' : page)

const renderLink = (href: string) => <Link href={href} />

/**
 * The sidebar, with the pages for checking other people's details at its end,
 * and the one for who holds which position, for whoever may, once that is
 * known: nothing over them moves.
 */
function Sidebar({ page }: { page: string }) {
  const may = useChecking()
  const account = useText(Locale.YourAccount)
  const title = useText(Locale.CheckingDetails)
  const [checks, person, locked, tags] = [useText(Locale.Checks), useText(Locale.ChecksPerson), useText(Locale.ChecksLocked), useText(Locale.NameTags)]
  const waiting = useText(Locale.ChecksWaiting, { count: may?.waiting ?? 0 })
  const [organization, positions] = [useText(Locale.Organization), useText(Locale.Positions)]
  const items = [
    ...(may?.verify.length ? [{ title: checks, href: '/checks', count: may.waiting }] : []),
    ...(may?.correct.length ? [{ title: person, href: '/checks/person' }] : []),
    ...(may?.unlock.length ? [{ title: locked, href: '/checks/locked' }] : []),
    ...(may?.nameTags ? [{ title: tags, href: '/tags' }] : []),
  ]
  const navigation = [
    ...useNavigation(),
    ...(items.length > 0 ? [{ title, items }] : []),
    ...(may?.positions ? [{ title: organization, items: [{ title: positions, href: '/positions' }] }] : []),
  ]
  return <SidebarNav label={account} items={navigation} currentPath={listedAs(page)} countLabel={() => waiting} renderLink={renderLink} />
}

/**
 * The bar over every page, the one at its foot that says something was done,
 * and the sidebar beside the pages it lists. Any
 * other page is a step on the way somewhere — signing in, agreeing to share,
 * signing out — and gets the bar alone, and a column in the middle: nothing
 * to wander off to.
 */
export function Frame({ brand, children }: { brand: Brand; children: ReactNode }) {
  // From the route, not the address: a rewrite makes those two, and only the
  // browser knows the second.
  const page = `/${(useSelectedLayoutSegments() ?? []).join('/')}`
  useThemeOnPage()
  const listed = LISTED.includes(listedAs(page))
  // The site, and this service on it, as every app there goes by: “FairGarden Members”.
  const name = `${brand.name} ${useText(Locale.Account)}`
  const home = useText(Locale.SiteHome, { name })
  const menu = useText(Locale.Menu)
  const notifications = useText(Locale.Notifications)

  return (
    <SessionProvider>
      <CheckingProvider>
        <ToastProvider
          label={notifications}
          closeLabel={<Locale.Close />}
          statusLabels={{
            info: <Locale.StatusInformation />,
            success: <Locale.StatusSuccess />,
            warning: <Locale.StatusWarning />,
            danger: <Locale.StatusError />,
          }}
        >
          <AppLayout
            width={listed ? 'text' : 'step'}
            skipLabel={<Locale.SkipToContent />}
            header={
              <NavigationBar
                wide
                skipLabel={null}
                logo={<BrandMark logo={brand.logo} name={name} />}
                logoLabel={home}
                renderLink={renderLink}
                search={listed ? <AccountMenu /> : undefined}
                drawer={listed ? <AppLayoutDrawer label={menu} closeLabel={<Locale.Close />} /> : undefined}
              />
            }
            sidebar={listed ? <Sidebar page={page} /> : undefined}
          >
            {children}
          </AppLayout>
        </ToastProvider>
      </CheckingProvider>
    </SessionProvider>
  )
}
