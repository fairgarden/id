import { sameLetters } from '@fairgarden/id/lib/display-name'

/**
 * What a preferred name has to be: a name people read, and call somebody by.
 *
 * No program can tell a made-up name from an unusual one. So what is plainly
 * no name is refused, what may not be one is asked about and taken if they say
 * so again, and the rest is theirs to say. A legal name is never looked at
 * like this: some are a single letter. The API and the pages go by the same
 * rules; the API has nobody to ask.
 */

/** How long either name may be. */
export const NAME_LENGTH = 200

/** What is wrong with one: too long, only initials, two or three of them that may be what people say, not in letters, or their legal name again. */
export type NameFault = 'TooLong' | 'Initials' | 'Dotted' | 'Letters' | 'Legal'

/** But for the two symbols that people type for an apostrophe. */
const NOT_IN_A_NAME = /[@_/]|(?![`´])\p{S}|\p{Extended_Pictographic}|\u20e3/u
/** “T.J.”: no spaces, or they are the initials of a name rather than one. */
const DOTTED = /^(?:\p{Lu}\p{M}*\.){1,2}\p{Lu}\p{M}*\.?$/u
/** The parts of a Korean syllable. By themselves they are what initials are elsewhere. */
const PARTS = /[\u1100-\u11ff\u3130-\u318f\ua960-\ua97f\ud7b0-\ud7ff]/gu
/** What divides words: anything but a letter, what is written on one, a digit, or an apostrophe. */
const BETWEEN_WORDS = /[^\p{L}\p{M}\p{N}'’‘ʼʻ`´]+/u

const wordsOf = (name: string): string[] => name.normalize('NFKC').split(BETWEEN_WORDS).filter(Boolean)
// A letter that only changes another, as an apostrophe that is one does, is no letter of its own.
const lettersOf = (word: string): string[] => word.replace(PARTS, '').match(/[\p{Lu}\p{Ll}\p{Lt}\p{Lo}]/gu) ?? []
/** Whether its script has capitals. In one that has none, a single character can be a whole name. */
const hasCapitals = (letter: string): boolean => letter.toLowerCase() !== letter.toUpperCase()

const isOnlyInitials = (name: string): boolean => {
  const words = wordsOf(name).map(lettersOf)
  return words.every((letters) => letters.length < 2) && words.flat().every(hasCapitals)
}

/** Why a name cannot be one to go by; undefined for one that can. `legalName` is what it is given beside. */
export const faultIn = (name: string, legalName: string | null): NameFault | undefined => {
  if (name.length > NAME_LENGTH) return 'TooLong'
  // As typed, and as what it stands for: “™” is letters by then, and a wide “＠” only then an @.
  if (!/\p{L}/u.test(name) || [name, name.normalize('NFKC')].some((form) => NOT_IN_A_NAME.test(form))) return 'Letters'
  if (isOnlyInitials(name)) return DOTTED.test(name.normalize('NFKC')) ? 'Dotted' : 'Initials'
  if (legalName !== null && sameLetters(name, legalName)) return 'Legal'
  return undefined
}

/** Whether to ask if people call them that: “MO” may be initials, and many people are called TJ. */
export const isUnsure = (name: string): boolean => {
  if (/\p{Nd}/u.test(name)) return true
  const words = wordsOf(name).map(lettersOf)
  const [letters] = words
  return words.length === 1 && letters.length >= 2 && letters.length <= 3 && letters.every((letter) => hasCapitals(letter) && letter === letter.toUpperCase())
}
