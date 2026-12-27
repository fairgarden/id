import { encode } from 'uqr'

/**
 * An address as a QR code, drawn here: one path in a square, dark on light
 * with the light edge that a camera finds it by. At the level with the most to
 * spare that its squares are large enough for: at the highest, common readers
 * still read most with 15% of the face worn off, away from the corners they
 * find it by.
 */
export interface QrCode {
  /** How many squares it is across, its edge included. */
  across: number
  /** The dark ones, as an SVG path. */
  path: string
}

/** The light around it: the standard asks for four squares. */
const EDGE = 4
const LEVELS = ['H', 'Q', 'M', 'L'] as const

/** None where it is longer than the level has room for. */
const encoded = (address: string, ecc: (typeof LEVELS)[number]) => {
  try {
    return encode(address, { ecc, border: EDGE })
  } catch {
    return undefined
  }
}

/** `most` is how many squares across there is room for, if they are to be read: one that has more is at the lowest level. */
export const qrOf = (address: string, most: number): QrCode => {
  const codes = LEVELS.map((ecc) => encoded(address, ecc)).filter((code) => code !== undefined)
  const { data, size } = codes.find((code) => code.size <= most) ?? codes.at(-1)!
  // A row at a time, dark squares beside each other as one: no line shows between them.
  const path = data
    .flatMap((row, y) => [...row.map((dark) => (dark ? '#' : ' ')).join('').matchAll(/#+/g)].map(({ 0: { length }, index }) => `M${index} ${y}h${length}v1h-${length}z`))
    .join('')
  return { across: size, path }
}
