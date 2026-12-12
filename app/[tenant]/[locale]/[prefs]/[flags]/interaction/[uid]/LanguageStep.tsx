'use client'

import { useState } from 'react'
import { Button } from '@fairgarden/design/actions/button'
import { rememberPicked } from '@fairgarden/id/lib/client/language'
import { DEFAULT_LANGUAGE, LANGUAGES, type LanguageTag } from '@fairgarden/id/lib/languages'
import { useIndicators, useSetLocale } from '@fairgarden/id/lib/link'
import { Panel } from '@fairgarden/id/lib/ui/Panel'
import { LocaleInteraction, LocaleInteractionProvider } from './_locales'
import styles from './language.module.css'

/** The browser's own language first, when there is one, then English, then the rest as they are listed. */
const inOrder = (suggested: LanguageTag | undefined) => {
  const first = [suggested, DEFAULT_LANGUAGE].filter((locale) => locale !== undefined)
  return [
    ...first.map((locale) => LANGUAGES.find((language) => language.locale === locale)!),
    ...LANGUAGES.filter(({ locale }) => !first.includes(locale)),
  ]
}

/**
 * Which language to go on in, before anything that has to be read. Asked of
 * a browser that has not been told: what it says it prefers may be whatever
 * it came with, so it decides what is offered first and nothing more.
 *
 * Each button is in its own language, and nothing else on the page is in any:
 * the heading is the service's name.
 */
export function LanguageStep({
  uid,
  title,
  onMove,
  onChosen,
}: {
  uid: string
  title: string
  /** They chose another language than the page's, so it is about to be another page. */
  onMove: () => void
  /** What to do about it before going on. */
  onChosen: (locale: LanguageTag) => Promise<void>
}) {
  const { flags, locale: page } = useIndicators()
  const setLocale = useSetLocale()
  const [busy, setBusy] = useState<LanguageTag>()

  const choose = async (locale: LanguageTag) => {
    setBusy(locale)
    rememberPicked(uid, locale)
    if (locale !== page) onMove()
    await onChosen(locale)
    // The cookie, then this page in that language.
    setLocale(locale)
  }

  return (
    <Panel title={title}>
      <ul className={styles.list}>
        {inOrder(flags.lang).map(({ locale, direction }, index) => (
          <li key={locale} lang={locale} dir={direction}>
            <LocaleInteractionProvider locale={locale}>
              <Button
                className={styles.choice}
                size="lg"
                variant={index === 0 ? 'solid' : 'outline'}
                onClick={() => choose(locale)}
                disabled={busy !== undefined}
                aria-busy={busy === locale || undefined}
              >
                <LocaleInteraction.PreferLanguage />
              </Button>
            </LocaleInteractionProvider>
          </li>
        ))}
      </ul>
    </Panel>
  )
}
