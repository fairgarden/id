/** Words on a name tag: on which lines, and how large, so that all of them are read from as far away as they can be. */

/**
 * How wide letters are, as a part of how tall they are written. Which font a
 * tag is printed in is the browser's to choose: these are measured in real
 * ones, and for all but the Latin, Greek and Cyrillic ones, whose fonts are
 * further apart, with a fifth to spare.
 */
const KNOWN = /[\p{Script=Latin}\p{Script=Greek}\p{Script=Cyrillic}\p{Script=Common}]/u
/** As wide as it is tall: Chinese, Korean and Japanese letters, and pictures. */
const WIDE = /[\p{Script=Han}\p{Script=Hangul}\p{Script=Hiragana}\p{Script=Katakana}\p{Extended_Pictographic}]/u
/** Scripts with letters that take as much, or half as much again. */
const BROAD = /[\p{Script=Tamil}\p{Script=Malayalam}\p{Script=Sinhala}\p{Script=Kannada}\p{Script=Telugu}\p{Script=Myanmar}\p{Script=Khmer}]/u
/** Over or under the letter before it, and beside it: the vowels of many languages of India. */
const [MARK, VOWEL] = [/[\p{Mn}\p{Me}\u200C\u200D]/u, /\p{Mc}/u]
const wideOf = (letter: string): number => {
  if (/\s/u.test(letter)) return 0.3
  if (WIDE.test(letter)) return 1.05
  const isBroad = BROAD.test(letter)
  if (MARK.test(letter)) return isBroad ? 0.3 : 0.1
  if (VOWEL.test(letter)) return isBroad ? 1 : 0.65
  if (!KNOWN.test(letter)) return isBroad ? 1.15 : 0.75
  return /[MWШЩЮЖ@—]/u.test(letter) ? 1 : /[\p{Lu}mwшщюжфы]/u.test(letter) ? 0.82 : 0.6
}
const widthOf = (text: string): number => [...text].reduce((sum, letter) => sum + wideOf(letter), 0)

/** Letters of Urdu, some of them of Persian too: in the fonts many phones have for it, each word slants down from its first letter, and takes twice the height, most of it over what it stands on. */
const SLANTED = /[ٹپچڈڑژکگںھہۂۃیۓے]/u

/** From one line to the next, as a part of how tall it is written: more where letters stand higher or hang lower, or have others under them. */
const leadingOf = (text: string): number => {
  if (SLANTED.test(text)) return 2
  return [...text].every((letter) => KNOWN.test(letter) || WIDE.test(letter) || /\p{Script=Inherited}/u.test(letter)) ? 1.15 : 1.35
}

/** A letter that stands for a name, with its dot or without. */
const INITIAL = /^\p{L}\p{M}*\.?$/u

/** A name as its lines break: never so that one initial has a line to itself. It stays with the name before it, or the one after where it is first. */
export const heldTogether = (name: string): string => {
  const words = name.split(/\s+/)
  const isAlone = words.map((word, at) => INITIAL.test(word) && !INITIAL.test(words[at - 1] ?? '') && !INITIAL.test(words[at + 1] ?? ''))
  // Several of them after each other are a line that can be read.
  const isHeld = (at: number) => isAlone[at] || (at === 1 && isAlone[0]) || (INITIAL.test(words[at]) && INITIAL.test(words[at - 1]))
  return words.reduce((held, word, at) => (at === 0 ? word : `${held}${isHeld(at) ? '\u00A0' : ' '}${word}`), '')
}

/** Where a line may end: at a space, and after a hyphen; in an address, which has no spaces, after a slash or a hyphen, and before a dot. */
const PARTS = { words: / ?[^ -]*-*/g, address: /[./]*[^./-]*[/-]*/g }

/** What is read as one letter, with everything on it. */
const lettersOf = (text: string): string[] => [...new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(text)].map(({ segment }) => segment)

/** `text` in lines of `across` times how tall it is written; none where a word is longer than that, unless it may be broken. */
const linesOf = (text: string, across: number, parts: RegExp, broken: boolean): string[] | undefined => {
  const lines = ['']
  let used = 0
  const put = (part: string, wide: number) => {
    lines[lines.length - 1] += part
    used += wide
  }
  const next = () => {
    lines.push('')
    used = 0
  }
  for (const [part] of text.matchAll(parts)) {
    if (part === '') continue
    const word = part.replace(/^ /, '')
    const wide = widthOf(word)
    if (used > 0 && used + widthOf(part) <= across) put(part, widthOf(part))
    else if (wide <= across) {
      if (used > 0) next()
      put(word, wide)
    } else {
      // Chinese, Japanese and Korean have lines end anywhere.
      if (!broken && ![...word].some((letter) => WIDE.test(letter))) return undefined
      if (used > 0) put(part.slice(0, part.length - word.length), widthOf(part) - wide)
      for (const letter of lettersOf(word)) {
        if (used > 0 && used + widthOf(letter) > across) next()
        put(letter, widthOf(letter))
      }
    }
  }
  return lines.map((line) => line.trimEnd())
}

export interface Fitted {
  lines: string[]
  /** How tall its letters are, in millimeters. */
  tall: number
  /** How far one line is from the next, in millimeters. */
  leading: number
  /** From the middle of a line down to what its letters stand on, in millimeters. */
  middle: number
}

/** Below this a word is broken over two lines sooner than written any smaller. */
const READABLE = 4.5
const LEAST = 1

/**
 * As large as all of it fits, in millimeters: in words first, and only where
 * it would be too small to read are they broken. There is always a size:
 * nothing of a name is ever left out.
 */
export const fit = (text: string, { width, height, most, readable = READABLE, parts = 'words' }: { width: number; height: number; most: number; readable?: number; parts?: keyof typeof PARTS }): Fitted => {
  const [each, middle] = [leadingOf(text), SLANTED.test(text) ? 0.5 : 0.35]
  const at = (tall: number, broken: boolean): Fitted | undefined => {
    const lines = linesOf(text, width / tall, PARTS[parts], broken)
    return lines && lines.length * tall * each <= height ? { lines, tall, leading: tall * each, middle: tall * middle } : undefined
  }
  for (let tall = most; tall >= Math.min(readable, most); tall -= 0.25) {
    const fitted = at(tall, false)
    if (fitted) return fitted
  }
  for (let tall = Math.min(readable, most); tall > LEAST; tall -= 0.125) {
    const fitted = at(tall, true)
    if (fitted) return fitted
  }
  return at(LEAST, true) ?? { lines: [text], tall: LEAST, leading: each, middle }
}

/** Letters that are written from the right. */
const FROM_RIGHT = /[\p{Script=Arabic}\p{Script=Hebrew}\p{Script=Syriac}\p{Script=Thaana}\p{Script=Nko}\p{Script=Adlam}]/u

/** Which way something is written: by its first letter, as a browser has it. */
export const directionOf = (text: string): 'ltr' | 'rtl' => (FROM_RIGHT.test(/\p{L}/u.exec(text)?.[0] ?? '') ? 'rtl' : 'ltr')
