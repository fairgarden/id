import type { ReactNode } from 'react'
import { EmptyState, EmptyStateHeading, EmptyStateText } from '@fairgarden/design/content/empty-state'
import { Locale } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/_locales'
import { Page } from './Page'
import styles from './page.module.css'

/**
 * What to do about a page that its scripts make, for somebody whose browser
 * runs none: in place of what would otherwise stand there as if it were on its
 * way. `children` is what there is to do without them. With scripts there is
 * nothing here, from the start.
 */
export function NoScripts({ children }: { children?: ReactNode }) {
  return (
    <noscript>
      <EmptyState>
        <EmptyStateHeading render={<h2 />}>
          <Locale.NoScriptsTitle />
        </EmptyStateHeading>
        <EmptyStateText>
          <Locale.NoScriptsNote />
        </EmptyStateText>
      </EmptyState>
      {children}
    </noscript>
  )
}

/** A page while it finds out what else to say. Its title says what is being done, and is gone where there are no scripts to do it. */
export function Waiting({ title }: { title: ReactNode }) {
  return (
    <>
      <div className={styles.waiting}>
        <Page title={title} />
      </div>
      <noscript>
        <Page title={<Locale.NoScriptsTitle />} lede={<Locale.NoScriptsNote />} />
      </noscript>
    </>
  )
}
