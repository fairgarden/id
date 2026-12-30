/**
 * What positions are called: for an organization whose documents have none, and
 * to tell whether two names are of one position. English names alone. Free of
 * anything that only runs on the server.
 *
 * "Secretary", "secretary" and "The Secretary" are one, as every service here
 * reads them (`nameOf`). Here they are one without their accents too
 * (`plainOf`), so that nobody makes a second one of a position by how they
 * write it.
 */

/** A name in small letters with a hyphen between two words, and no "the" before it. */
export const nameOf = (words: string): string =>
  words
    .normalize('NFKC')
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, '-')
    .replace(/^-|-$/g, '')
    .replace(/^the-(?=.)/, '')

/** The most letters that somebody can call a position. */
export const MOST_LETTERS = 100

/** Marks that somebody may leave out: accents, and the vowels over and under Arabic letters. In Hindi or Bengali a mark is a vowel of its own, and makes another word. */
const ACCENTS = /[\u0300-\u036f\u0610-\u061a\u064b-\u065f\u0670]/g
/** Letters with a stroke, which are no letter with a mark to Unicode. */
const STROKES: Readonly<Record<string, string>> = { ł: 'l', đ: 'd', ø: 'o', æ: 'a', œ: 'o' }

/**
 * The same for two ways to write one name: without capitals and accents, as
 * each language has them. `Geschäftsführer` is GESCHÄFTSFÜHRER,
 * `Geschaeftsfuehrer` and `Geschaftsfuhrer`; `ß` is SS. For comparing, and
 * never for what a position goes by.
 */
export const plainOf = (words: string): string =>
  nameOf(
    words
      .normalize('NFKD')
      .replace(ACCENTS, '')
      .replace(/[‘’ʼ′`´]/g, "'")
      // Up first: some small letters have a capital that is another's too.
      .toUpperCase()
      .toLowerCase()
      .replace(ACCENTS, '')
      .replace(/[łđøæœ]/g, (letter) => STROKES[letter])
      .replace(/([aou])e/g, '$1')
  )

/**
 * Which of these positions somebody can mean, by the name it goes by and by
 * what it is called: the one that goes by that very name, or any that goes by
 * it written another way. And any that is called the same, where that name is
 * no more than the title: `tool-committee-chair` is not just any "Chair".
 */
export const namedSo = <One extends { id: string; title: string }>(all: readonly One[], { id, title }: { id: string; title: string }): One[] => {
  const exact = all.find((one) => one.id === id)
  if (exact) return [exact]
  const isTitle = id === nameOf(title) || plainOf(id) === plainOf(title)
  return all.filter((one) => plainOf(one.id) === plainOf(id) || (isTitle && plainOf(one.title) === plainOf(title)))
}
/** The one of these that it is, where it can be no other. */
export const sameIn = <One extends { id: string; title: string }>(all: readonly One[], position: { id: string; title: string }): One | undefined => {
  const those = namedSo(all, position)
  return those.length === 1 ? those[0] : undefined
}

/** As Robert's Rules have the officers of a society: somebody presides, somebody stands in for them, somebody writes, and somebody keeps the money. */
const OFFICES = /^(?:co-|vice-|first-vice-|second-vice-)?(?:president|chair|chairperson|chairman|chairwoman)$|^(?:co-|recording-|corresponding-)?secretary$|^(?:co-|assistant-)?treasurer$|^officers?$/
const BOARD = /^(?:board|board-members?|members?-of-the-board|directors?|trustees?)$/

/** Whether somebody is an officer by what their role is called. */
export const isOfficeByName = (role: string): boolean => OFFICES.test(nameOf(role))
/** Whether somebody is elected to it, where nothing says otherwise: an officer is, and a director. */
export const isElectedByName = (role: string): boolean => isOfficeByName(role) || BOARD.test(nameOf(role))

/** Titles that say no more than that somebody is an officer or on the board, for one who has no position by name. */
export const isOfNoName = (role: string): boolean => /^officers?$/.test(nameOf(role)) || BOARD.test(nameOf(role))
