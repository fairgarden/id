import type { DateValue } from '@fairgarden/localization'

/**
 * A timestamp from the API as a message takes it, in the reader's own time
 * zone. Only for what the browser fetched and renders: on the server it would
 * be the server's zone, and the two would disagree.
 */
export const localTime = (timestamp: string): DateValue => ({
  value: new Date(timestamp),
  timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
})
