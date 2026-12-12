'use client'

import { useEffect } from 'react'
import type { LanguageTag } from '@fairgarden/id/lib/languages'
import { useChosenLocale, useHref, useLocale } from '@fairgarden/id/lib/link'

/**
 * Whether the language a sign-in is in was picked in that sign-in. That is
 * someone saying what they prefer, so their account keeps it; a language the
 * browser already had may only be what it shows for now.
 *
 * Picking another moves to another page, and the link in an email opens in
 * another tab, so it is kept where both can find it, for the last sign-in.
 */
const KEY = 'fg_id_language_for'

export const rememberPicked = (uid: string, locale: LanguageTag): void => {
  try {
    localStorage.setItem(KEY, JSON.stringify({ uid, locale }))
  } catch {
    // Storage is off: the cookie still has it, for this browser.
  }
}

/** The language picked in this sign-in, if one was. */
export const pickedIn = (uid: string): LanguageTag | undefined => {
  try {
    const kept = JSON.parse(localStorage.getItem(KEY) ?? 'null') as { uid: string; locale: LanguageTag } | null
    return kept?.uid === uid ? kept.locale : undefined
  } catch {
    return undefined
  }
}

/**
 * Move to this page in the language the browser goes by, when it is in
 * another. For where signing in comes back to, whose address was fixed before
 * anyone picked a language.
 */
export const useFollowChosenLocale = (page: string): void => {
  const chosen = useChosenLocale()
  const locale = useLocale()
  const toHref = useHref()
  useEffect(() => {
    if (chosen && chosen !== locale) window.location.replace(toHref(page, chosen))
  }, [chosen, locale, page, toHref])
}
