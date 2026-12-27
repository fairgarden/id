/**
 * The colors that name tags can have, as the API names them. Documents have
 * the same names without the capital. Each but white is a page ground of the
 * design system, two steps darker than a page has it: a card from an inkjet
 * looks paler than a screen does. They are those of the light mode, whatever
 * the page is in, since that is how paper is.
 */
const GROUNDS = {
  /** Tide. */
  Blue: '#c2e5ff',
  /** Meadow. */
  Green: '#c4e8d1',
  /** Pollen. */
  Yellow: '#ffe770',
  /** Apricot. */
  Orange: '#ffd19a',
  /** Rose. */
  Red: '#ffcdce',
  /** Heather. */
  Purple: '#ead5f9',
} as const

export const TAG_COLORS = ['White', 'Blue', 'Green', 'Yellow', 'Orange', 'Red', 'Purple'] as const
export type TagColor = (typeof TAG_COLORS)[number]

/** One by what documents call it, which is how it is kept, too: one that isn't known here is white. */
export const colorCalled = (name: unknown): TagColor => TAG_COLORS.find((color) => color.toLowerCase() === name) ?? 'White'

/** What is printed for it; nothing for white, which is what the card or the paper is. */
export const groundOf = (color: TagColor): string | undefined => (color === 'White' ? undefined : GROUNDS[color])

/** The color of somebody's tag, and the position or committee that it is for, in words: null where it is for every member, or white. */
export interface Colored {
  color: TagColor
  role: string | null
}

export const isColoredAs = (one: Colored, other: Colored): boolean => one.color === other.color && one.role === other.role
