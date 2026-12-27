/** Name tags in millimeters, as they are on paper and on a card. Free of anything that only runs on the server or in a browser. */

export const INCH = 25.4
/** Points to the inch, which is what a PDF is measured in. */
export const POINTS = 72
/** Dots to the inch that a side is drawn with. */
export const DOTS = 600

/**
 * What a tag measures: a plastic card, 3 3/8 by 2 1/8 inches, and one that is
 * worn around the neck.
 */
export const TAG_SIZES = {
  Card: { width: 3.375 * INCH, height: 2.125 * INCH },
  Neck: { width: 86, height: 120 },
} as const

export type TagSize = keyof typeof TAG_SIZES

/** How far over its edge a card is printed, where the ink is to reach that: 1/16 of an inch. */
export const BLEED = INCH / 16

/** How far from the edge everything stays that is read: 1/8 of an inch, which cards and printers are off by at most. */
export const MARGIN = INCH / 8

/** How many tags are on one page of a sheet: what fits on A4 and on US Letter. */
export const TAGS_A_PAGE = { Card: 8, Neck: 4 } as const satisfies Record<TagSize, number>

/** How many people tags are made for at a time. */
export const MOST_AT_A_TIME = 20

/** Millimeters as whole dots, so that the edges of what is drawn are sharp. */
export const toDots = (millimeters: number): number => Math.round((millimeters / INCH) * DOTS)
export const onDots = (millimeters: number): number => (toDots(millimeters) / DOTS) * INCH
