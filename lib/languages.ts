/**
 * The languages people can use this service in: English, and New York City's
 * designated citywide languages under Local Law 30 of 2017, Chinese in both
 * its scripts, with Italian and German. Each by its own name, since the person
 * looking for it may read no other.
 *
 * `accepts` matches an `Accept-Language` header whose first choice it is: a
 * hint at what to offer first, never a choice. English has none, as it is
 * offered first anyway.
 *
 * Also imported by `next.config.ts`, so keep this free of anything that only
 * runs in a request.
 */

/** Any region of a language, then the rest of the header. */
const REST = '(?:-[A-Za-z0-9]+)*(?:[,;].*)?'

export const LANGUAGES = [
  { locale: 'en', name: 'English', direction: 'ltr', accepts: undefined },
  { locale: 'es', name: 'Español', direction: 'ltr', accepts: `es${REST}` },
  // Before a region is named, Chinese is taken to be Simplified.
  { locale: 'zh-Hans', name: '简体中文', direction: 'ltr', accepts: `zh(?:-(?:Hans|CN|SG|MY)(?:-[A-Za-z0-9]+)*)?(?:[,;].*)?` },
  { locale: 'zh-Hant', name: '繁體中文', direction: 'ltr', accepts: `zh-(?:Hant|TW|HK|MO)${REST}` },
  { locale: 'ru', name: 'Русский', direction: 'ltr', accepts: `ru${REST}` },
  { locale: 'bn', name: 'বাংলা', direction: 'ltr', accepts: `bn${REST}` },
  { locale: 'ht', name: 'Kreyòl Ayisyen', direction: 'ltr', accepts: `ht${REST}` },
  { locale: 'ko', name: '한국어', direction: 'ltr', accepts: `ko${REST}` },
  { locale: 'ar', name: 'العربية', direction: 'rtl', accepts: `ar${REST}` },
  { locale: 'ur', name: 'اردو', direction: 'rtl', accepts: `ur${REST}` },
  { locale: 'fr', name: 'Français', direction: 'ltr', accepts: `fr${REST}` },
  { locale: 'pl', name: 'Polski', direction: 'ltr', accepts: `pl${REST}` },
  { locale: 'it', name: 'Italiano', direction: 'ltr', accepts: `it${REST}` },
  { locale: 'de', name: 'Deutsch', direction: 'ltr', accepts: `de${REST}` },
] as const

export type Language = (typeof LANGUAGES)[number]
export type LanguageTag = Language['locale']

export const DEFAULT_LANGUAGE = 'en' satisfies LanguageTag

export const LANGUAGE_TAGS = LANGUAGES.map(({ locale }) => locale) as [LanguageTag, ...LanguageTag[]]

export const languageOf = (locale: string | null | undefined): Language | undefined =>
  LANGUAGES.find((language) => language.locale === locale)
