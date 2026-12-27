import { APART, INSIDE } from './check'
import { FURTHEST, QUARTERS, type Move } from './trays'

/** How many red lines somebody sees on each side of the card to check a tray with. */
export interface Counted {
  left: number
  right: number
  top: number
  bottom: number
}
export const SIDES = ['left', 'right', 'top', 'bottom'] as const satisfies readonly (keyof Counted)[]

/**
 * From two sides across from each other, how far everything is to go away from
 * the first, in quarters of a millimeter: as many lines as are missing there,
 * or towards it, as many as are missing at the other. More than belong on one
 * say nothing by themselves, as the outer lines aren't there in every tray.
 * Undefined where it was not moved but printed at another size: lines are
 * missing on both sides, or there are too many between them.
 */
const awayFrom = (first: number, other: number): number | undefined => {
  const [missing, there] = [INSIDE - first, INSIDE - other]
  if (missing > 0 && there > 0) return undefined
  if (missing <= 0 && there <= 0) return missing + there < -1 ? undefined : 0
  return (missing > 0 ? missing : -there) * APART * QUARTERS
}

/** What is to be added to how far everything is moved; undefined where it was printed at another size. */
export const moveFrom = ({ left, right, top, bottom }: Counted): Move | undefined => {
  const [across, along] = [awayFrom(left, right), awayFrom(top, bottom)]
  return across === undefined || along === undefined ? undefined : { right: across, down: along }
}

/** What comes of a count: how far everything is moved by it and then in all, in millimeters, or why it isn't. */
export type FromCount = { why: 'size' | 'far' } | { by: Move; to: Move }
export const countedFrom = (move: Move, counted: Counted): FromCount => {
  const more = moveFrom(counted)
  if (!more) return { why: 'size' }
  const by = { right: more.right / QUARTERS, down: more.down / QUARTERS }
  const to = { right: move.right + by.right, down: move.down + by.down }
  return Math.max(Math.abs(to.right), Math.abs(to.down)) > FURTHEST / QUARTERS ? { why: 'far' } : { by, to }
}
