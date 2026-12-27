import type { PdfPage } from './pdf'
import type { Picture } from './picture'
import { BLEED, INCH, POINTS } from './size'
import { layoutFrom, placesIn, QUARTERS, trayOf, type Layout, type Move, type Place } from './trays'

/** `all`, so many at a time. */
export const inGroups = <One>(all: readonly One[], each: number): One[][] => Array.from({ length: Math.ceil(all.length / each) }, (_, group) => all.slice(group * each, (group + 1) * each))

interface Box {
  left: number
  top: number
  width: number
  height: number
}

/** Where a card's ink goes that is over its edge on every side, in points, and as how much of that there is room for between the cards. */
export const inkOver = ({ left, top, width, height, rooms }: Place): Box & { within: Box } => {
  const bleed = (BLEED / INCH) * POINTS
  return {
    left: left - bleed,
    top: top - bleed,
    width: width + 2 * bleed,
    height: height + 2 * bleed,
    within: { left: left - rooms.left, top: top - rooms.top, width: rooms.left + width + rooms.right, height: rooms.top + height + rooms.bottom },
  }
}

/** Both sides as pictures. `isOver`: they are larger than the card, by what goes over its edge. */
export interface Pictured {
  front: Picture
  back: Picture
  isOver?: boolean
}

/** What the page of a tray has in its places, from the first on. */
const pageOf = (layout: Layout, move: Move, tags: readonly Pictured[], which: 'front' | 'back'): PdfPage => ({
  ...layout.paper,
  printed: placesIn(layout, move)
    .slice(0, tags.length)
    .map((place, at) => {
      const { left, top, width, height } = place
      return { picture: tags[at][which], ...(tags[at].isOver ? inkOver(place) : { left, top, width, height }), onSide: layout.lies === 'Upright' }
    }),
})

/**
 * As many as the tray holds at a time, each group's fronts and then its backs:
 * whoever prints page 1, turns the cards over and prints page 2 has these
 * done, and goes on with the next.
 */
export const inTurns = <One>(all: readonly One[], each: number): { which: 'front' | 'back'; some: One[] }[] =>
  inGroups(all, each).flatMap((some) => [{ which: 'front' as const, some }, { which: 'back' as const, some }])

/** Tags in a tray, by the turn, each back in the place of its front, as a card is turned over where it lies. */
export const tagPages = (layout: Layout, move: Move, tags: readonly Pictured[]): PdfPage[] =>
  inTurns(tags, layout.cards.length).map(({ which, some }) => pageOf(layout, move, some, which))

/** One card to check with for each place, whose ink goes over the edge as far as there is room between them. */
export const checkPage = (layout: Layout, move: Move, pictures: readonly Picture[]): PdfPage => ({
  ...layout.paper,
  printed: placesIn(layout, move).map((place, at) => ({ picture: pictures[at], ...inkOver(place) })),
})

/** A tray as the API has it. */
interface Kept {
  metadata: { name?: string }
  spec: {
    move: { right: number; down: number }
    layout: { paper: { width: number; height: number }; lies: Layout['lies']; cards: { left: number; top: number }[] } | null
  }
}

/** Where its cards are and how far they are moved; undefined for one of their own that nobody has measured. */
export const laidOut = ({ metadata, spec: { move, layout } }: Kept): { layout: Layout; move: Move } | undefined => {
  const known = trayOf(metadata.name ?? '') ?? (layout ? layoutFrom({ paper: layout.paper, upright: layout.lies === 'Upright', cards: layout.cards }) : undefined)
  return known && { layout: known, move: { right: Math.round(move.right * QUARTERS), down: Math.round(move.down * QUARTERS) } }
}
