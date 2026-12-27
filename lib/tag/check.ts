import { fit } from './fit'
import { written, type Mark, type Side } from './side'
import { BLEED, INCH, onDots, POINTS } from './size'
import type { Layout, Place } from './trays'

/**
 * A card to see by whether a tray's cards are printed where they lie: a black
 * line on the edge, and red ones every 0.75 mm, two outside it and four
 * inside. It is drawn as the paper is, whichever way tags lie, so that its
 * left is the left that everything is moved from. Nobody's name is on it.
 */
export const APART = 0.75
const OUTSIDE = 2
/** How many red lines belong on the card, on each side. */
export const INSIDE = 4
/** The most that somebody can see on one side: those that belong outside it as well. */
export const MOST_LINES = INSIDE + OUTSIDE
const [RED, BLACK] = ['#d00000', '#000000']
const [THIN, THICK] = [0.15, 0.25]

/** To an edge, from its middle: for a tag that lies the right way up, and for one on its side. */
const ARROWS = { Flat: 'M4 0L8 4H5V9H3V4H0z', Upright: 'M0 4L4 0V3H9V5H4V8z' }

export interface CheckWords {
  left: string
  right: string
  top: string
  bottom: string
  /** That a tag's top edge is where the arrow points. */
  edge: string
  /** What to count, and how many there should be. */
  count: string
  /** How far everything was moved as this card was made, to tell it from one that was made before or after. */
  position: string
}

const toMillimeters = (points: number) => (points / POINTS) * INCH

/** With the ink over its edge: it is that much larger on every side, whether or not there is room for it all. */
export const checkOf = (place: Place, lies: Layout['lies'], words: CheckWords): Side => {
  const [across, tall] = [toMillimeters(place.width), toMillimeters(place.height)]
  const marks: Mark[] = []
  /** A line on each side, `out` from the edge: a frame, but for the sides where the next card is too near. */
  const frame = (out: number, wide: number, color: string) => {
    const box = (x: number, y: number, width: number, height: number) => marks.push({ is: 'box', x: onDots(BLEED + x), y: onDots(BLEED + y), width: onDots(width), height: onDots(height), color })
    const has = (side: keyof Place['rooms']) => out <= 0 || toMillimeters(place.rooms[side]) >= out + wide / 2 - 0.01
    const [long, high] = [across + 2 * out + wide, tall + 2 * out + wide]
    if (has('left')) box(-out - wide / 2, -out - wide / 2, wide, high)
    if (has('right')) box(across + out - wide / 2, -out - wide / 2, wide, high)
    if (has('top')) box(-out - wide / 2, -out - wide / 2, long, wide)
    if (has('bottom')) box(-out - wide / 2, tall + out - wide / 2, long, wide)
  }
  for (let line = -INSIDE; line <= OUTSIDE; line += 1) if (line !== 0) frame(line * APART, THIN, RED)
  frame(0, THICK, BLACK)

  /** Inside the last of them. */
  const inner = { left: BLEED + INSIDE * APART + 1.2, top: BLEED + INSIDE * APART + 0.8 }
  const [right, bottom, middle] = [BLEED + across + BLEED - inner.left, BLEED + tall + BLEED - inner.top, BLEED + across / 2]
  const room = right - inner.left
  const label = (text: string) => fit(text, { width: room / 2, height: 4, most: 3.4, readable: 2 })
  const LINE = 4.5
  const beside = BLEED + tall * 0.5
  const held = { most: room, weight: 600 } as const
  marks.push(
    ...written(label(words.top), { ...held, x: middle, at: 'center', top: inner.top, bottom: inner.top + LINE }),
    ...written(label(words.bottom), { ...held, x: middle, at: 'center', top: bottom - LINE, bottom }),
    ...written(label(words.left), { ...held, x: inner.left, at: 'left', top: beside - LINE / 2, bottom: beside + LINE / 2 }),
    ...written(label(words.right), { ...held, x: right, at: 'right', top: beside - LINE / 2, bottom: beside + LINE / 2 })
  )
  // Over the middle, which edge is the top one of a tag; under it, what to count.
  const over = { top: inner.top + LINE, bottom: beside - LINE / 2 }
  const arrow = 0.6
  const beyond = 9 * arrow + 1.5
  const edge = fit(words.edge, { width: room - beyond, height: over.bottom - over.top, most: 3, readable: 2 })
  marks.push(
    { is: 'shape', path: ARROWS[lies], x: inner.left, y: (over.top + over.bottom) / 2 - 4.5 * arrow, each: arrow },
    ...written(edge, { x: inner.left + beyond, at: 'left', most: room - beyond, weight: 400, ...over })
  )
  // Over the name of the lower edge, for whoever has two of these cards: as large as the rest, and on two lines where one is too short for that.
  const under = { top: beside + LINE / 2, bottom: bottom - LINE }
  const position = fit(words.position, { width: room, height: (under.bottom - under.top) * 0.45, most: 3, readable: 2.2 })
  const made = { top: under.bottom - Math.max(LINE, position.lines.length * position.leading + 1.5), bottom: under.bottom }
  marks.push(...written(position, { x: middle, at: 'center', most: room, weight: 400, ...made }))
  under.bottom = made.top
  marks.push(...written(fit(words.count, { width: room, height: under.bottom - under.top, most: 3, readable: 1.8 }), { x: middle, at: 'center', most: room, weight: 400, ...under }))
  return { width: across + 2 * BLEED, height: tall + 2 * BLEED, marks }
}
