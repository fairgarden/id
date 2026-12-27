import { readFileSync } from 'node:fs'
import path from 'node:path'
import { inflateSync } from 'node:zlib'
import jsQR from 'jsqr'
import { getDocument, type PDFDocumentProxy } from 'pdfjs-dist/legacy/build/pdf.mjs'

/** What comes out of a printer, measured: a PDF by pdf.js, which made none of it, and a PNG by its own bytes. Millimeters from the top left corner. */

const INCH = 25.4
/** As fine as the pages are read: a dot is less than a tenth of a millimeter. */
const DOTS = 300

export interface Box {
  left: number
  top: number
  width: number
  height: number
}
export interface Printed {
  width: number
  height: number
  /** Dots from left to right, and how many there are to the millimeter. */
  across: number
  each: number
  dots: Uint8ClampedArray
}

interface Canvas {
  canvas: HTMLCanvasElement
  context: CanvasRenderingContext2D
}

const opened = async <Seen>(bytes: Uint8Array, look: (document: PDFDocumentProxy) => Promise<Seen>): Promise<Seen> => {
  const opening = getDocument({ data: Uint8Array.from(bytes), verbosity: 0 })
  const seen = await look(await opening.promise)
  await opening.destroy()
  return seen
}

/** Every page of a PDF as it is printed. */
export const pagesOf = (bytes: Uint8Array): Promise<Printed[]> =>
  opened(bytes, async (document) => {
    const pages: Printed[] = []
    for (let at = 1; at <= document.numPages; at += 1) {
      const page = await document.getPage(at)
      const [, , width, height] = page.view
      const viewport = page.getViewport({ scale: DOTS / 72 })
      const { canvas, context } = (document as unknown as { canvasFactory: { create(width: number, height: number): Canvas } }).canvasFactory.create(Math.ceil(viewport.width), Math.ceil(viewport.height))
      await page.render({ canvas, canvasContext: context, viewport }).promise
      pages.push({ width: (width / 72) * INCH, height: (height / 72) * INCH, across: canvas.width, each: DOTS / INCH, dots: context.getImageData(0, 0, canvas.width, canvas.height).data })
    }
    return pages
  })

/** The words on each page of a PDF that has any as such, and where they start. */
export const wordsOf = (bytes: Uint8Array): Promise<{ text: string; left: number; top: number }[][]> =>
  opened(bytes, async (document) => {
    const pages = []
    for (let at = 1; at <= document.numPages; at += 1) {
      const page = await document.getPage(at)
      const { items } = await page.getTextContent()
      pages.push(items.flatMap((item) => ('str' in item && item.str.trim() ? [{ text: item.str, left: (item.transform[4] / 72) * INCH, top: ((page.view[3] - item.transform[5]) / 72) * INCH }] : [])))
    }
    return pages
  })

/** A PNG as this app writes one, and how many dots to the inch it says it has. */
export const pictureOf = (png: Buffer): Printed & { high: number; perInch: number } => {
  const chunks = new Map<string, Buffer>()
  for (let at = 8; at < png.length; at += 12 + png.readUInt32BE(at)) chunks.set(png.subarray(at + 4, at + 8).toString(), png.subarray(at + 8, at + 8 + png.readUInt32BE(at)))
  const [across, high] = [chunks.get('IHDR')!.readUInt32BE(0), chunks.get('IHDR')!.readUInt32BE(4)]
  const rows = inflateSync(chunks.get('IDAT')!)
  const dots = new Uint8ClampedArray(across * high * 4).fill(255)
  for (let y = 0; y < high; y += 1) {
    const line = y * (across * 3 + 1)
    // Each line as how it differs from the one over it.
    if (rows[line] !== 2) throw new Error(`Line ${y} is written in another way`)
    for (let x = 0; x < across * 3; x += 1) {
      const to = (y * across + Math.floor(x / 3)) * 4 + (x % 3)
      dots[to] = (rows[line + 1 + x] + (y === 0 ? 0 : dots[to - across * 4])) & 255
    }
  }
  const perInch = (chunks.get('pHYs')!.readUInt32BE(0) * INCH) / 1000
  return { width: (across / perInch) * INCH, height: (high / perInch) * INCH, across, high, each: perInch / INCH, dots, perInch }
}

/** From where to where there is ink in a part of a page, from the page's corner; nothing where it is all white. */
export const inkIn = ({ dots, across, each, width, height }: Printed, box: Box = { left: 0, top: 0, width, height }): { left: number; top: number; right: number; bottom: number } | undefined => {
  const [from, to] = [Math.max(0, Math.round(box.left * each)), Math.min(across, Math.round((box.left + box.width) * each))]
  const [first, last] = [Math.max(0, Math.round(box.top * each)), Math.min(dots.length / 4 / across, Math.round((box.top + box.height) * each))]
  let [left, top, right, bottom] = [Infinity, Infinity, -1, -1]
  for (let y = first; y < last; y += 1) {
    for (let x = from; x < to; x += 1) {
      const at = (y * across + x) * 4
      if (Math.min(dots[at], dots[at + 1], dots[at + 2]) >= 150) continue
      if (x < left) left = x
      if (x > right) right = x
      if (y < top) top = y
      if (y > bottom) bottom = y
    }
  }
  return right < 0 ? undefined : { left: left / each, top: top / each, right: (right + 1) / each, bottom: (bottom + 1) / each }
}

/** Whether a dot has this color: as good as, since a page is read by drawing it. */
const has = (dots: Uint8ClampedArray, at: number, [red, green, blue]: readonly number[]) => Math.max(Math.abs(dots[at] - red), Math.abs(dots[at + 1] - green), Math.abs(dots[at + 2] - blue)) <= 3
const partsOf = (color: string) => [1, 3, 5].map((at) => parseInt(color.slice(at, at + 2), 16))

/** From where to where a page has a color, from its corner; nothing where it hasn't. */
export const colorIn = ({ dots, across, each }: Printed, color: string): { left: number; top: number; right: number; bottom: number } | undefined => {
  const wanted = partsOf(color)
  let [left, top, right, bottom] = [Infinity, Infinity, -1, -1]
  for (let at = 0; at < dots.length; at += 4) {
    if (!has(dots, at, wanted)) continue
    const [x, y] = [(at / 4) % across, Math.floor(at / 4 / across)]
    if (x < left) left = x
    if (x > right) right = x
    if (y < top) top = y
    if (y > bottom) bottom = y
  }
  return right < 0 ? undefined : { left: left / each, top: top / each, right: (right + 1) / each, bottom: (bottom + 1) / each }
}

/** Whether a part of a page is all of one color, without a white dot or a line in it. */
export const isAll = ({ dots, across, each }: Printed, { left, top, width, height }: Box, color: string): boolean => {
  const wanted = partsOf(color)
  for (let y = Math.ceil(top * each); y < Math.floor((top + height) * each); y += 1) {
    for (let x = Math.ceil(left * each); x < Math.floor((left + width) * each); x += 1) if (!has(dots, (y * across + x) * 4, wanted)) return false
  }
  return true
}

/** Where a code in a part of a page leads, as a camera reads it. On its side it is read as well. */
export const codeIn = ({ dots, across, each }: Printed, box: Box): string | undefined => {
  const [left, top, wide, high] = [box.left, box.top, box.width, box.height].map((side) => Math.round(side * each))
  const part = new Uint8ClampedArray(wide * high * 4)
  for (let y = 0; y < high; y += 1) part.set(dots.subarray(((top + y) * across + left) * 4, ((top + y) * across + left + wide) * 4), y * wide * 4)
  return jsQR(part, wide, high)?.data
}

/** How many red lines somebody counts on each side of a card, on their way in from its edge, clear of where two sides meet. */
export const linesOn = ({ dots, across, each }: Printed, card: Box): Record<'left' | 'right' | 'top' | 'bottom', number> => {
  /** Further in than any of them is printed. */
  const DEEP = 6
  const isRed = (x: number, y: number) => {
    const at = (Math.round(y * each) * across + Math.round(x * each)) * 4
    return dots[at] - Math.max(dots[at + 1], dots[at + 2]) > 60
  }
  const count = (at: (deep: number) => boolean): number => {
    let [lines, on] = [0, false]
    for (let dot = 0; dot < DEEP * each; dot += 1) {
      const red = at(dot / each)
      if (red && !on) lines += 1
      on = red
    }
    return lines
  }
  const [right, bottom] = [card.left + card.width, card.top + card.height]
  const [x, y] = [card.left + card.width * 0.3, card.top + card.height * 0.3]
  return { left: count((deep) => isRed(card.left + deep, y)), right: count((deep) => isRed(right - deep, y)), top: count((deep) => isRed(x, card.top + deep)), bottom: count((deep) => isRed(x, bottom - deep)) }
}

const drawn = JSON.parse(readFileSync(path.join(import.meta.dirname, '..', 'test', 'helpers', 'trays.json'), 'utf8')) as {
  trays: Record<string, { paper: [number, number]; cards: { left: number; top: number; lies: string }[] }>
}
export const TRAYS = Object.keys(drawn.trays)

/** Where the cards lie in a tray, as the owner's own tool has them and not as this app does. */
export const cardsIn = (tray: string): { paper: { width: number; height: number }; cards: (Box & { upright: boolean })[] } => {
  const { paper, cards } = drawn.trays[tray]
  const [long, short] = [3.375 * INCH, 2.125 * INCH]
  return {
    paper: { width: (paper[0] / 72) * INCH, height: (paper[1] / 72) * INCH },
    cards: cards.map(({ left, top, lies }) => {
      const upright = lies.startsWith('upright')
      return { left: (left / 72) * INCH, top: (top / 72) * INCH, width: upright ? short : long, height: upright ? long : short, upright }
    }),
  }
}
