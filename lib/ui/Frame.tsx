'use client'

import type { ReactNode } from 'react'
import { useSelectedLayoutSegments } from 'next/navigation'
import { ToastProvider } from '@fairgarden/design/feedback/toast'
import { NavigationBar } from '@fairgarden/design/navigation/navigation-bar'
import { SidebarNav, type SidebarNavItem } from '@fairgarden/design/navigation/sidebar-nav'
import { DocsLayout, DocsLayoutDrawer } from '@fairgarden/design/page/docs-layout'
import type { Brand } from '@fairgarden/id/lib/brand'
import { SessionProvider } from '@fairgarden/id/lib/client/session'
import { Link } from '@fairgarden/id/lib/link'
import { useThemeOnPage } from '@fairgarden/id/lib/theme'
import { useText } from '@fairgarden/localization/locale'
import { Locale } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/_locales'
import { AccountMenu } from './AccountMenu'
import { BrandMark } from './BrandMark'
import styles from './frame.module.css'

/** The sidebar: someone's account, and what becomes of it. */
const useNavigation = (): SidebarNavItem[] => [
  {
    title: useText(Locale.YourAccount),
    items: [
      { title: useText(Locale.YourServices), href: '/' },
      { title: useText(Locale.YourDetails), href: '/account' },
      { title: useText(Locale.Passkeys), href: '/account/passkeys' },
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
  const navigation = useNavigation()
  useThemeOnPage()
  const listed = navigation.some(({ items }) => items?.some(({ href }) => href === page))
  // The site, and this service on it, as every app there goes by: “FairGarden Members”.
  const name = `${brand.name} ${useText(Locale.Account)}`
  const home = useText(Locale.SiteHome, { name })
  const menu = useText(Locale.Menu)
  const account = useText(Locale.YourAccount)
  const notifications = useText(Locale.Notifications)
  const renderLink = (href: string) => <Link href={href} />

  return (
    <SessionProvider>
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
        <DocsLayout
          skipLabel={<Locale.SkipToContent />}
          header={
            <NavigationBar
              wide
              skipLabel={null}
              logo={<BrandMark logo={brand.logo} name={name} />}
              logoLabel={home}
              renderLink={renderLink}
              search={listed ? <AccountMenu /> : undefined}
              drawer={
                listed ? (
                  <DocsLayoutDrawer label={menu} closeLabel={<Locale.Close />} />
                ) : undefined
              }
            />
          }
          sidebar={
            listed ? (
              <SidebarNav
                className={styles.sidebar}
                label={account}
                items={navigation}
                currentPath={page}
                renderLink={renderLink}
              />
            ) : undefined
          }
        >
          <div className={listed ? styles.page : styles.step}>{children}</div>
        </DocsLayout>
      </ToastProvider>
    </SessionProvider>
  )
}
