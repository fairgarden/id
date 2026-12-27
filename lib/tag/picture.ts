import { INCH, DOTS } from './size'

/** A drawn side as bytes: its rows as a PNG file and a PDF both have them, pressed. What the browser has does the pressing. */
export interface Picture {
  width: number
  height: number
  /** Red, green and blue, a row at a time, each as what it differs by from the one over it. */
  rows: Uint8Array<ArrayBuffer>
}

const pressed = async (bytes: Uint8Array<ArrayBuffer>): Promise<Uint8Array<ArrayBuffer>> =>
  new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer())

/** The way to write a row that both formats call “up”: what is mostly white is mostly nothing then. */
const UP = 2

/** From what a canvas gives, which has how much shows through as a fourth. */
export const pictureOf = async (shown: Uint8ClampedArray, width: number, height: number): Promise<Picture> => {
  const line = width * 3 + 1
  const rows = new Uint8Array(line * height)
  for (let y = 0; y < height; y += 1) {
    rows[y * line] = UP
    for (let x = 0; x < width; x += 1) {
      for (let color = 0; color < 3; color += 1) {
        const at = (y * width + x) * 4 + color
        rows[y * line + 1 + x * 3 + color] = shown[at] - (y === 0 ? 0 : shown[at - width * 4])
      }
    }
  }
  return { width, height, rows: await pressed(rows) }
}

/** What a file is checked by, in a PNG and in a ZIP. */
const SUMS = Uint32Array.from({ length: 256 }, (_, byte) => {
  let sum = byte
  for (let bit = 0; bit < 8; bit += 1) sum = sum & 1 ? (sum >>> 1) ^ 0xedb88320 : sum >>> 1
  return sum
})
export const sumOf = (bytes: Uint8Array): number => {
  let sum = 0xffffffff
  for (const byte of bytes) sum = SUMS[(sum ^ byte) & 255] ^ (sum >>> 8)
  return (sum ^ 0xffffffff) >>> 0
}

export const joined = (parts: readonly Uint8Array[]): Uint8Array<ArrayBuffer> => {
  const all = new Uint8Array(parts.reduce((length, part) => length + part.length, 0))
  let at = 0
  for (const part of parts) {
    all.set(part, at)
    at += part.length
  }
  return all
}

const fourBytes = (...numbers: number[]): Uint8Array => {
  const view = new DataView(new ArrayBuffer(numbers.length * 4))
  numbers.forEach((number, at) => view.setUint32(at * 4, number))
  return new Uint8Array(view.buffer)
}

const chunk = (name: string, holds: Uint8Array): Uint8Array => {
  const named = joined([new TextEncoder().encode(name), holds])
  return joined([fourBytes(holds.length), named, fourBytes(sumOf(named))])
}

/** Dots to the meter, which is how a PNG says how large it is. */
const TO_THE_METER = Math.round((DOTS / INCH) * 1000)

/** A PNG file that says of itself that it is 600 dots to the inch, so that a program puts it on a card at its size. */
export const pngOf = ({ width, height, rows }: Picture): Uint8Array<ArrayBuffer> =>
  joined([
    Uint8Array.of(137, 80, 78, 71, 13, 10, 26, 10),
    // Eight bits to a color, and no way to see through it.
    chunk('IHDR', joined([fourBytes(width, height), Uint8Array.of(8, 2, 0, 0, 0)])),
    chunk('pHYs', joined([fourBytes(TO_THE_METER, TO_THE_METER), Uint8Array.of(1)])),
    chunk('IDAT', rows),
    chunk('IEND', new Uint8Array()),
  ])
