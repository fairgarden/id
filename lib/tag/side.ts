import { directionOf, fit, heldTogether, type Fitted } from './fit'
import { qrOf } from './qr'
import { INCH, MARGIN, onDots, TAG_SIZES, type TagSize } from './size'

/**
 * The sides of a name tag, as what is on them and where: millimeters from the
 * top left corner. Worked out once and drawn twice, as SVG on a page and as a
 * picture for a card, so that both are the same. `right` and `left` are those
 * of the paper: where a language is written from the right, what is at the
 * start of a line is put there by whoever makes the side.
 */
export type Mark =
  | { is: 'words'; text: string; x: number; y: number; tall: number; weight: 400 | 600 | 700; at: 'left' | 'center' | 'right'; from: 'ltr' | 'rtl'; most: number; color?: string }
  /** An SVG path, `each` of whose units is so many millimeters. */
  | { is: 'shape'; path: string; x: number; y: number; each: number }
  | { is: 'picture'; address: string; x: number; y: number; width: number; height: number }
  | { is: 'box'; x: number; y: number; width: number; height: number; color?: string }

export interface Side {
  width: number
  height: number
  marks: Mark[]
}

/** The organization's logo, for paper. One with the name in it is drawn by itself. */
export interface Emblem {
  address: string
  width: number
  height: number
  hasName: boolean
}

/** What a tag says. */
export interface Tag {
  name: string
  /** Since when they are a member, in words; null where that is left out. */
  since: string | null
  /** Where the code leads: the whole address, as a browser takes it. */
  address: string
  organization: string
  emblem: Emblem | null
}

/** An address as it is read and typed, rather than as it is sent. */
export const inWords = (address: string): string => decodeURI(address).replace(/^https?:\/\//, '')

/** From a tag's sides to what is on it: more than its margin, as a line of words looks better with. */
const SIDES = 5

interface Place {
  /** Where the lines start, end or have their middle. */
  x: number
  at: 'left' | 'center' | 'right'
  /** Between these two they stand, about the middle. */
  top: number
  bottom: number
  /** No line is longer: one that would be, in a font wider than any measured, is squeezed. */
  most: number
  weight: 400 | 600 | 700
  color?: string
}

/** Each line for itself. All of them are read from one side: that of the whole, whatever a line starts with. */
export const written = ({ lines, tall, leading, middle }: Fitted, { x, at, top, bottom, most, weight, color }: Place, from = directionOf(lines.join(' '))): Mark[] => {
  const first = (top + bottom) / 2 - ((lines.length - 1) * leading) / 2 + middle
  return lines.map((text, line) => ({ is: 'words', text, x, y: first + line * leading, tall, weight, at, from, most, ...(color ? { color } : {}) }))
}

const ROW = { Card: { height: 8, letters: 4 }, Neck: { height: 11, letters: 5 } }
const LARGEST = { Card: 17, Neck: 24 }

/** The front: the organization, the name as large as it fits, and since when. From the right where the page's language is. */
export const frontOf = ({ name, since, organization, emblem }: Tag, size: TagSize, fromRight: boolean): Side => {
  const { width, height } = TAG_SIZES[size]
  const across = width - 2 * SIDES
  const row = ROW[size]
  const [top, foot] = [MARGIN + 1, height - MARGIN - 1]
  const start = { x: fromRight ? width - SIDES : SIDES, at: fromRight ? 'right' : 'left' } as const
  const marks: Mark[] = []
  let used = 0
  if (emblem) {
    // As tall as the row, or as wide as there is room for.
    const each = Math.min(row.height / emblem.height, (emblem.hasName ? across : across / 3) / emblem.width)
    const [wide, tall] = [emblem.width * each, emblem.height * each]
    marks.push({ is: 'picture', address: emblem.address, x: fromRight ? width - SIDES - wide : SIDES, y: top + (row.height - tall) / 2, width: wide, height: tall })
    used = wide + 2
  }
  if (!emblem?.hasName) {
    const room = across - used
    const place = { ...start, x: start.x + (fromRight ? -used : used), top, bottom: top + row.height, most: room, weight: 600 } as const
    marks.push(...written(fit(organization, { width: room, height: row.height, most: row.letters, readable: 2.5 }), place))
  }
  // One line, and as much room as its letters take over and under it.
  const under = since === null ? undefined : fit(since, { width: across, height: row.letters * 2, most: row.letters, readable: 2.5 })
  const sinceTall = under ? under.lines.length * under.leading : 0
  const place = { ...start, top: top + row.height + 1, bottom: foot - sinceTall - (under ? 1 : 0), most: across, weight: 700 } as const
  marks.push(...written(fit(heldTogether(name), { width: across, height: place.bottom - place.top, most: LARGEST[size] }), place))
  if (under) marks.push(...written(under, { ...start, top: foot - sinceTall, bottom: foot, most: across, weight: 400 }))
  return { width, height, marks }
}

const BACK = { Card: { scan: 3, address: 3.6, lines: 9 }, Neck: { scan: 4, address: 5, lines: 24 } }
/** The least that a square of the code is across, for a phone to read it at arm's length. */
const SQUARE = 0.5

/** The back: the code, which leads to their page, and the address of that in words. `scan` is what to do with it. */
export const backOf = ({ address }: Pick<Tag, 'address'>, scan: string, size: TagSize): Side => {
  const { width, height } = TAG_SIZES[size]
  const across = width - 2 * SIDES
  const { scan: tall, address: letters, lines } = BACK[size]
  const [top, foot] = [MARGIN + 0.2, height - MARGIN - 0.6]
  const told = fit(scan, { width: across, height: tall * 1.4, most: tall, readable: 2 })
  const words = fit(inWords(address), { width: across, height: lines, most: letters, readable: 2.75, parts: 'address' })
  const [scanTall, wordsTall] = [tall * 1.4, words.lines.length * words.leading]
  const left = foot - top - scanTall - wordsTall
  const room = Math.min(left, across)
  const code = qrOf(address, Math.floor(room / SQUARE))
  // Each square is as many whole dots, so that no edge of one is between two.
  const each = onDots(room / code.across - INCH / 1200)
  const side = each * code.across
  const middle = { x: width / 2, at: 'center', most: across } as const
  // What is left goes over and under all three.
  const start = onDots(top + (left - side) / 2)
  const under = start + side
  return {
    width,
    height,
    marks: [
      { is: 'shape', path: code.path, x: onDots((width - side) / 2), y: start, each },
      ...written(told, { ...middle, top: under, bottom: under + scanTall, weight: 400 }),
      ...written(words, { ...middle, top: under + scanTall, bottom: under + scanTall + wordsTall, weight: 600 }, 'ltr'),
    ],
  }
}
