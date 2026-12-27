import { displayNameOf, nameFrom, type PersonNames } from '@fairgarden/id/lib/display-name'

/**
 * How somebody whose username is taken can go by a name that makes another:
 * with a middle initial, or with more of their last name. It is their
 * preferred name that changes, so that a list, a name tag and an address all
 * say the same. What they are shown to begin with is from their legal name,
 * for them to change, and nothing of it is used until they save it.
 */

/** Written in letters that names are shortened to, one with a dot. */
const SHORTENS = /^[\p{Script=Latin}\p{Script=Cyrillic}\p{Script=Greek}\p{Script=Armenian}\p{M}\p{P}\p{N}\s]+$/u
/** Han, kana and Hangul: a name is not divided into words, and none of it is left out. */
const WHOLE = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u

const wordsOf = (name: string | null): string[] => (name ?? '').split(/\s+/).filter(Boolean)
const plain = (word: string): string => word.normalize('NFD').replace(/[\p{M}.]/gu, '').toLowerCase()
/** What somebody would call the letters of a word: with its vowels and marks, where a script writes those by themselves. */
const lettersOf = (word: string): string[] => [...new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(word)].map(({ segment }) => segment)

/** The first letter of their middle name, if the legal one has any, for them to go on from. Undefined where an initial would not do: in another script, or beside one that is there already. */
export const initialFor = (names: PersonNames): string | undefined => {
  const goesBy = displayNameOf(names)
  const words = wordsOf(goesBy)
  if (!goesBy || !SHORTENS.test(goesBy) || words.length === 0 || words.length > 2) return undefined
  const [first, middle, last] = wordsOf(nameFrom(names.legalName))
  // Of what they go by, a legal name in other words says nothing.
  return last && plain(first) === plain(words[0]) && SHORTENS.test(middle) ? lettersOf(middle)[0].toUpperCase() : ''
}

/** Their name with that in it, before the last word: “Maya J. O.” After the only one there is: “Maya J.” Null while it is no letter. */
export const withInitial = (names: PersonNames, typed: string): string | null => {
  const words = wordsOf(displayNameOf(names))
  const letter = lettersOf(typed.trim())[0]?.toUpperCase()
  if (!letter || !/\p{L}/u.test(letter)) return null
  // As they write their own: “Maya O” has no dots.
  const dot = words.slice(1).some((word) => /^\p{L}\p{M}*$/u.test(word)) ? '' : '.'
  return (words.length > 1 ? [...words.slice(0, -1), `${letter}${dot}`, words.at(-1)] : [...words, `${letter}${dot}`]).join(' ')
}

/** Their last name, as far as the legal one tells it, and how much of it they go by. */
const lastOf = (names: PersonNames): { rest: string[]; has: string; whole?: string } => {
  const words = wordsOf(nameFrom(names.preferredName))
  const [rest, has] = words.length > 1 ? [words.slice(0, -1), words.at(-1)!.replace(/\.$/, '')] : [words, '']
  const legal = wordsOf(nameFrom(names.legalName))
  const others = legal.filter((word) => !rest.some((mine) => plain(mine) === plain(word)))
  return { rest, has, whole: others.findLast((word) => plain(word).startsWith(plain(has))) }
}

/** One letter more of their last name than they go by, for them to go on from. Undefined where there is no more of it to say, or where names are not shortened like that. */
export const lastNameFor = (names: PersonNames): string | undefined => {
  const { rest, has, whole } = lastOf(names)
  if (rest.length === 0 || WHOLE.test(rest.join('') + has)) return undefined
  if (whole) {
    const letters = lettersOf(whole)
    const next = letters.findIndex((letter, at) => at >= lettersOf(has).length && /\p{L}/u.test(letter))
    return next < 0 ? undefined : letters.slice(0, next + 1).join('')
  }
  // Not known: what they go by has a letter of it, or nothing.
  return lettersOf(has).length < 2 ? '' : undefined
}

/** Their name with as much of the last one as they typed: “Maya Or.”, or “Maya Ortiz” with all of it. Null while it is none. */
export const withLastName = (names: PersonNames, typed: string): string | null => {
  const { rest, whole } = lastOf(names)
  const last = typed.trim()
  if (!/\p{L}/u.test(last)) return null
  const isShort = !last.endsWith('.') && SHORTENS.test(last) && (whole ? plain(whole).startsWith(plain(last)) && plain(whole) !== plain(last) : lettersOf(last).length === 1)
  return [...rest, `${last}${isShort ? '.' : ''}`].join(' ')
}
