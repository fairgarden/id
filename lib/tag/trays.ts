import { BLEED, INCH, POINTS, TAG_SIZES } from './size'

/**
 * The trays that take plastic cards into a printer, and where each has them.
 * A printer takes such a tray for a disc or a sheet of paper, `paper`, and
 * prints on what lies in it. All of it is in points, from the top left corner
 * of that paper to the top left corner of each card, as it was read from the
 * layouts for the trays that Brainstorm ID sells: another maker's may have
 * the cards elsewhere.
 */
export interface Layout {
  paper: { width: number; height: number }
  /** How the cards lie in it: the right way up, or on their side, with their top edge to the left. */
  lies: 'Flat' | 'Upright'
  cards: { left: number; top: number }[]
}

export interface Tray extends Layout {
  name: string
  /** The printers it is for; none, for a layout that is another tray's as well. */
  printers: string
  /** What tells it from another of that name. */
  other?: 'NoTrayM' | 'Second'
  /** What to choose in the printer's settings, in the words that its driver has for them. */
  settings: { paper: string; kind: string; under?: string; feed?: string }
  /** When and how it goes in. */
  enters: 'OutputTray' | 'WhenAsked' | 'DoorClosed' | 'SlotAndLight' | 'SlotStill'
}

const flat = (width: number, height: number, ...cards: [number, number][]): Layout => ({ paper: { width, height }, lies: 'Flat', cards: cards.map(([left, top]) => ({ left, top })) })
const onSide = (width: number, height: number, ...cards: [number, number][]): Layout => ({ ...flat(width, height, ...cards), lies: 'Upright' })

const [A4, DISC] = [[595.28, 841.89], [340.16, 340.16]] as const
const AS_DISC = { paper: '120 x 120mm', kind: 'Disc', feed: 'CD-DVD Tray' }
const RECOMMENDED = 'Printable Disc (Recommended)'
const OTHER_PAPERS = 'Other Papers'

export const TRAYS = {
  'canon-mp': {
    name: 'Canon MP',
    printers: 'TS700, TS8200, TS8300, TS9500',
    ...flat(...DISC, [49.58, 10.83], [49.58, 181.05]),
    settings: AS_DISC,
    enters: 'OutputTray',
  },
  'canon-m': {
    name: 'Canon M',
    printers: 'TS8000, TS9000',
    ...flat(419.04, 591.12, [88.08, 139.31], [88.08, 298.53]),
    settings: { paper: 'Disc Tray M', kind: 'Printable Disc', under: OTHER_PAPERS },
    enters: 'OutputTray',
  },
  'canon-m-120': {
    name: 'Canon M',
    printers: 'TS8000, TS9000',
    other: 'NoTrayM',
    ...flat(...DISC, [48.58, 13.83], [48.58, 173.05]),
    settings: AS_DISC,
    enters: 'OutputTray',
  },
  'canon-g': {
    name: 'Canon G',
    printers: '',
    ...onSide(371.52, 720.72, [23.4, 302.05], [197.6, 302.05]),
    settings: { paper: 'Disc Tray G', kind: RECOMMENDED, under: OTHER_PAPERS },
    enters: 'WhenAsked',
  },
  'canon-j': {
    name: 'Canon J',
    printers: 'MX920',
    ...onSide(371.52, 720.72, [23.4, 264.24], [197.6, 264.24]),
    settings: { paper: 'Disc Tray J', kind: RECOMMENDED, under: OTHER_PAPERS },
    enters: 'DoorClosed',
  },
  'canon-j-alternate': {
    name: 'Canon J',
    printers: 'MX920',
    other: 'Second',
    ...onSide(371.52, 720.72, [21.24, 220.32], [195.44, 220.32]),
    settings: { paper: 'Disc Tray J', kind: RECOMMENDED, under: OTHER_PAPERS },
    enters: 'DoorClosed',
  },
  'canon-k': {
    name: 'Canon K',
    printers: 'PRO-10, PRO-100',
    ...flat(427.68, 920.16, [108.11, 423.87], [108.11, 589.74]),
    settings: { paper: 'Disc Tray K', kind: RECOMMENDED, under: OTHER_PAPERS },
    enters: 'SlotAndLight',
  },
  'epson-r200': {
    name: 'Epson',
    printers: 'R200, R280, Artisan 50',
    ...flat(...A4, [91.1, 32.25], [91.1, 202.75]),
    settings: { paper: 'A4', kind: 'CD/DVD' },
    enters: 'WhenAsked',
  },
  'epson-1430': {
    name: 'Epson',
    printers: '1430',
    ...flat(...A4, [15.96, 39.77], [263.06, 39.77], [15.96, 198.1], [263.06, 198.1]),
    settings: { paper: 'A4', kind: 'CD/DVD' },
    enters: 'SlotStill',
  },
} as const satisfies Record<string, Tray>

/** The names of the trays, as the page lists them. */
export type TrayName = keyof typeof TRAYS
export const TRAY_NAMES = Object.keys(TRAYS) as TrayName[]
/** One of an organization's own, which it measured itself. */
export const OWN_TRAY = 'own'
export const trayOf = (name: string): Tray | undefined => (Object.hasOwn(TRAYS, name) ? TRAYS[name as TrayName] : undefined)

/** How far everything is moved in a tray, in quarters of a millimeter. */
export interface Move {
  right: number
  down: number
}
export const QUARTERS = 4
/** As far as anything is moved: a tray that is further off is another. */
export const FURTHEST = 10 * QUARTERS

/** The least and the most that the paper of a tray measures, in millimeters: a small disc, and more than any printer at home takes. */
export const PAPER = { least: 60, most: 500 }
/** How many cards one of an organization's own can have. */
export const MOST_CARDS = 8

const toPoints = (millimeters: number) => (millimeters / INCH) * POINTS

/** A tray that somebody measured, in millimeters, as the others are here. */
export const layoutFrom = ({ paper, upright, cards }: { paper: { width: number; height: number }; upright: boolean; cards: readonly { left: number; top: number }[] }): Layout => ({
  paper: { width: toPoints(paper.width), height: toPoints(paper.height) },
  lies: upright ? 'Upright' : 'Flat',
  cards: cards.map(({ left, top }) => ({ left: toPoints(left), top: toPoints(top) })),
})

/** One card in a tray, in points from the top left corner of the paper: `rooms` is how much there is around it for ink that goes over its edge. */
export interface Place {
  left: number
  top: number
  width: number
  height: number
  rooms: { left: number; right: number; top: number; bottom: number }
}

/**
 * Where each card is printed. Between two that are close, the ink of either
 * ends in the middle, so that nobody's card has any of another's.
 */
export const placesIn = ({ paper, lies, cards }: Layout, { right, down }: Move): Place[] => {
  const [long, short] = [toPoints(TAG_SIZES.Card.width), toPoints(TAG_SIZES.Card.height)]
  const [width, height] = lies === 'Flat' ? [long, short] : [short, long]
  const bleed = toPoints(BLEED)
  const boxes = cards.map((card) => ({ left: card.left + toPoints(right / QUARTERS), top: card.top + toPoints(down / QUARTERS) }))
  const beside = (one: number, other: number, size: number) => Math.abs(one - other) < size
  return boxes.map(({ left, top }) => {
    const rooms = {
      left: Math.min(bleed, left),
      right: Math.min(bleed, paper.width - left - width),
      top: Math.min(bleed, top),
      bottom: Math.min(bleed, paper.height - top - height),
    }
    for (const other of boxes) {
      if (beside(other.top, top, height)) {
        if (other.left > left) rooms.right = Math.min(rooms.right, (other.left - left - width) / 2)
        if (other.left < left) rooms.left = Math.min(rooms.left, (left - other.left - width) / 2)
      }
      if (beside(other.left, left, width)) {
        if (other.top > top) rooms.bottom = Math.min(rooms.bottom, (other.top - top - height) / 2)
        if (other.top < top) rooms.top = Math.min(rooms.top, (top - other.top - height) / 2)
      }
    }
    // Of a tray that somebody measured themselves, two may lie over each other.
    for (const side of ['left', 'right', 'top', 'bottom'] as const) rooms[side] = Math.max(0, rooms[side])
    return { left, top, width, height, rooms }
  })
}
