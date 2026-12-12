import { DEFAULT_LANGUAGE, LANGUAGE_TAGS } from './languages.ts'

/**
 * What a site or a service is called, and what else it is called in other
 * languages, for one that is. Most names are the same in all of them, so
 * having another is up to whoever is named.
 *
 * Loaded natively by the CLI as well, so it keeps to syntax Node can strip.
 */
export interface Name {
  /** Where there is none for a language: the English one, where they differ. */
  name: string
  names: Names
}

/** By language, for the ones where it is not `name`. */
export type Names = Partial<Record<string, string>>

/** What it is called in a language. */
export const nameIn = ({ name, names }: { name: string; names?: Names }, locale: string | undefined): string =>
  (locale !== undefined ? names?.[locale] : undefined) ?? name

/**
 * A name as it is given: plain text, or each language's, as an object or the
 * JSON of one: `{"en": "Members", "es": "Miembros"}`. English is always there,
 * for the languages that are not. `what` is whose it is, for the error.
 */
export const parseName = (given: unknown, what: string): Name => {
  const wrong = (why: string) =>
    new Error(`${what} ${why}: give a name, or one for each language that has another, as {"en": "Members", "es": "Miembros"}`)
  let value = given
  if (typeof value === 'string' && value.trim().startsWith('{')) {
    try {
      value = JSON.parse(value)
    } catch {
      throw wrong('is not JSON')
    }
  }
  if (typeof value === 'string' && value.trim()) return { name: value.trim(), names: {} }
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw wrong('is not a name')

  const names: Names = {}
  for (const [locale, name] of Object.entries(value)) {
    if (!(LANGUAGE_TAGS as readonly string[]).includes(locale)) {
      throw wrong(`has a name in ${JSON.stringify(locale)}, which is none of ${LANGUAGE_TAGS.join(', ')}`)
    }
    if (typeof name !== 'string' || !name.trim()) throw wrong(`has no name in ${locale}`)
    names[locale] = name.trim()
  }
  const { [DEFAULT_LANGUAGE]: name, ...others } = names
  if (!name) throw wrong(`has no name in ${DEFAULT_LANGUAGE}`)
  return { name, names: others }
}
