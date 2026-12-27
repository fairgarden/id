'use client'

import { Button } from '@fairgarden/design/actions/button'
import { LocaleTags } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/tags/_locales'
import styles from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/tags/tags.module.css'

/** Have the page printed, or how to without JavaScript. */
export function PrintNow({ onPrint = () => window.print(), busy = false }: { onPrint?: () => void; busy?: boolean }) {
  return (
    <>
      <div className={styles.scripted}>
        <Button variant="solid" onClick={onPrint} disabled={busy} focusableWhenDisabled aria-busy={busy || undefined}>
          <LocaleTags.PrintNow />
        </Button>
      </div>
      <p className={styles.unscripted}>
        <LocaleTags.PrintByMenu />
      </p>
    </>
  )
}
