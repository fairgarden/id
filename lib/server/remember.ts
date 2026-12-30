import { preferenceCookies, serializeCookie } from '@fairgarden/indicators/cookies'
import { genderOf } from '@fairgarden/id/lib/gender'
import { indicators } from '@fairgarden/id/lib/indicators'
import { DEFAULT_LANGUAGE, type LanguageTag } from '@fairgarden/id/lib/languages'
import type { Account } from './accounts.ts'
import type { Site } from './site.ts'

/**
 * The language and gender a browser goes by, in cookies every app on the site
 * reads before it renders a page.
 *
 * The account keeps what someone prefers. The language cookie is what this
 * browser shows now, which may be another for a while: to let somebody else
 * read a page, say. So signing in never changes one that is there. Gender is
 * only ever the account's. Pronouns are never here: they are for a sentence
 * about one person, and a page for every set there is would have no end.
 */

/** What a cookie of that name says. */
export const cookieIn = (header: string | null | undefined, name: string): string | undefined => {
  for (const part of header?.split(';') ?? []) {
    const at = part.indexOf('=')
    if (part.slice(0, at).trim() !== name) continue
    try {
      return decodeURIComponent(part.slice(at + 1).trim())
    } catch {
      return undefined
    }
  }
  return undefined
}

/** The language a browser's cookies name, if they name one there is. */
export const chosenLocale = (cookieHeader: string | null | undefined): LanguageTag | undefined => {
  const value = cookieIn(cookieHeader, indicators.config.localeCookie!)
  return indicators.isLocale(value) ? value : undefined
}

/** A path of this service's in a language: the default one has no prefix. */
export const localePath = (locale: LanguageTag | undefined, path: string): string =>
  locale === undefined || locale === DEFAULT_LANGUAGE ? path : `/${locale}${path}`

/**
 * The `Set-Cookie` headers that have a browser go by an account. Written by
 * the server, as one a script writes is gone within a week in Safari.
 *
 * `locale` is for when they have just said which they prefer; otherwise the
 * browser keeps its own, or takes the account's when it has none.
 */
export const rememberAccount = (
  site: Site,
  request: Request,
  account: Account,
  { locale }: { locale?: string | null } = {}
): string[] =>
  preferenceCookies(
    indicators,
    {
      locale: locale ?? chosenLocale(request.headers.get('cookie')) ?? account.locale ?? undefined,
      // None, rather than the last person's, when they have not said.
      prefs: { gender: genderOf(account.gender) ?? null },
    },
    { url: site.origin }
  ).map(serializeCookie)

/**
 * The `Set-Cookie` headers for a browser someone signed out in: the next
 * person there is not addressed as the last one was. The language stays, as
 * the browser had it before anyone signed in.
 */
export const forgetGender = (site: Site): string[] =>
  preferenceCookies(indicators, { prefs: { gender: null } }, { url: site.origin }).map(serializeCookie)
