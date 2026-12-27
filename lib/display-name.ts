/**
 * What somebody is called here. They have a legal name, and may have one they
 * prefer: that is then what everything shows and every service is told, and
 * the legal one goes nowhere but where they agree to share it as that.
 */
export interface PersonNames {
  legalName: string | null
  preferredName: string | null
}

/** Something there is to see: spaces, controls, marks with nothing to be on, and letters made to be blank are not. */
const VISIBLE = /[^\p{White_Space}\p{Z}\p{Cc}\p{Cf}\p{Cs}\p{M}\p{Default_Ignorable_Code_Point}\u2800]/u
/**
 * What is there and cannot be seen, or only turns the words after it around.
 * Not the joiners and the marks for another form of a letter, which Persian,
 * the scripts of India and Mongolian, and some Japanese names are written with.
 */
const UNSEEN = /(?![\u200c\u200d\u180b-\u180d\u180f\ufe00-\ufe0f\u{e0100}-\u{e01ef}])\p{Default_Ignorable_Code_Point}/gu

/** A name as it is kept, or null for one with nothing in it to see, which is none. */
export const nameFrom = (given: unknown): string | null => {
  if (typeof given !== 'string') return null
  const name = given.replace(UNSEEN, '').trim()
  return VISIBLE.test(name) ? name : null
}

/** The name they are shown by: the one they prefer, or else their legal one. */
export const displayNameOf = ({ legalName, preferredName }: PersonNames): string | null => nameFrom(preferredName) ?? nameFrom(legalName)

/** Whether two names are the same, letter for letter: however wide the spaces are, and however each letter is encoded. */
export const sameLetters = (one: string, other: string): boolean => {
  const letters = (name: string) => name.normalize('NFKC').replace(/\s+/g, ' ').trim()
  return letters(one) === letters(other)
}

/**
 * Whether one name tells the other: the same words, whatever their capitals,
 * spaces, order and encoding. For what is said of a legal name being kept, and
 * no reason to refuse one: people go by their names in another order, and
 * write in small letters what an official document has in capitals.
 */
export const sameName = (one: string, other: string): boolean => {
  const words = (name: string) => name.normalize('NFKC').toLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu) ?? [name]
  const [mine, theirs] = [words(one), words(other)]
  return mine.join('') === theirs.join('') || mine.sort().join(' ') === theirs.sort().join(' ')
}

/** Whether being shown by that name says their legal one: they gave no other, or the same again. */
export const showsLegalName = (names: PersonNames): boolean => {
  const [shown, legal] = [displayNameOf(names), nameFrom(names.legalName)]
  return shown === legal || (shown !== null && legal !== null && sameName(shown, legal))
}
