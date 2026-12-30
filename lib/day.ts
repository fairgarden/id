import type { DateValue } from '@fairgarden/localization'

/** A calendar day, such as the one a term begins: the same one wherever it is read. */
export const dayAs = (day: string): DateValue => ({ value: new Date(`${day}T00:00:00Z`), timeZone: 'UTC' })

/** Which day it is, or was at some moment: one has begun as soon as it has anywhere, and the clocks farthest ahead are fourteen hours before the one this goes by. */
export const today = (at: Date = new Date()): string => new Date(at.getTime() + 14 * 60 * 60 * 1000).toISOString().slice(0, 10)

/** Whether a day has yet to begin, everywhere. */
export const isToCome = (day: string): boolean => day > today()

/**
 * Whether somebody was to have something from a day on and never did: it was
 * over by that day, and was so before the day came, by a meeting held or by
 * what was written down until then. Whoever has it and leaves on one day had
 * it.
 */
export const neverBegan = (from: string | null, { on, meeting, timestamp }: { on: string; meeting: { heldOn: string } | null; timestamp: string }): boolean =>
  from !== null && on <= from && (meeting?.heldOn ?? today(new Date(timestamp))) < from
