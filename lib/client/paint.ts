import { pictureOf, type Picture } from '@fairgarden/id/lib/tag/picture'
import type { Mark, Side } from '@fairgarden/id/lib/tag/side'
import { DOTS, INCH, toDots } from '@fairgarden/id/lib/tag/size'

const EACH = DOTS / INCH

/** A logo is asked for once, however many tags it is on. */
const pictureAt = async (address: string): Promise<HTMLImageElement> => {
  const image = new Image()
  image.src = address
  await image.decode()
  return image
}

/** In dots, whatever is on it: the same as `Drawn` has it on a page. */
const draw = (canvas: CanvasRenderingContext2D, mark: Mark, family: string, pictures: ReadonlyMap<string, HTMLImageElement>) => {
  canvas.setTransform(EACH, 0, 0, EACH, 0, 0)
  canvas.fillStyle = ('color' in mark && mark.color) || '#000'
  if (mark.is === 'box') canvas.fillRect(mark.x, mark.y, mark.width, mark.height)
  if (mark.is === 'picture') canvas.drawImage(pictures.get(mark.address)!, mark.x, mark.y, mark.width, mark.height)
  if (mark.is === 'shape') {
    canvas.translate(mark.x, mark.y)
    canvas.scale(mark.each, mark.each)
    canvas.fill(new Path2D(mark.path))
  }
  if (mark.is === 'words') {
    // Some browsers have a least size for letters: in dots, not in millimeters.
    canvas.setTransform(1, 0, 0, 1, 0, 0)
    canvas.font = `${mark.weight} ${mark.tall * EACH}px ${family}`
    canvas.direction = mark.from
    canvas.textAlign = mark.at
    canvas.fillText(mark.text, mark.x * EACH, mark.y * EACH, mark.most * EACH)
  }
}

/**
 * Sides as pictures, 600 dots to the inch, one after the other: each is
 * pressed before the next is drawn, as one takes ten megabytes until then.
 * In the letters that the page is in, which are waited for.
 */
export const paint = async (sides: readonly Side[]): Promise<Picture[]> => {
  const family = getComputedStyle(document.body).fontFamily
  const marks = sides.flatMap((side) => side.marks)
  const words = marks.filter((mark) => mark.is === 'words')
  const weights = [...new Set(words.map(({ weight }) => weight))]
  const addresses = [...new Set(marks.flatMap((mark) => (mark.is === 'picture' ? [mark.address] : [])))]
  await Promise.all(weights.map((weight) => document.fonts.load(`${weight} 100px ${family}`, words.map(({ text }) => text).join(''))))
  const pictures = new Map(await Promise.all(addresses.map(async (address) => [address, await pictureAt(address)] as const)))
  const canvas = document.createElement('canvas')
  const painted: Picture[] = []
  for (const side of sides) {
    // Setting its size clears it.
    canvas.width = toDots(side.width)
    canvas.height = toDots(side.height)
    const context = canvas.getContext('2d', { willReadFrequently: true })!
    context.fillStyle = side.ground ?? '#fff'
    context.fillRect(0, 0, canvas.width, canvas.height)
    for (const mark of side.marks) draw(context, mark, family, pictures)
    painted.push(await pictureOf(context.getImageData(0, 0, canvas.width, canvas.height).data, canvas.width, canvas.height))
  }
  // Given back at once: some browsers have room for few of this size.
  canvas.width = canvas.height = 0
  return painted
}

/** Have the browser keep a file, as if it had been downloaded: it was made here, and is sent nowhere. */
export const keep = (bytes: Uint8Array<ArrayBuffer>, name: string, type: string): void => {
  const address = URL.createObjectURL(new Blob([bytes], { type }))
  const link = Object.assign(document.createElement('a'), { href: address, download: name })
  link.click()
  // Once it is taken up, which no browser says.
  setTimeout(() => URL.revokeObjectURL(address), 60_000)
}
