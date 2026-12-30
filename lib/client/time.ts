import { useSyncExternalStore } from 'react'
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

const never = () => () => {}

/** The same on a page that the server makes: in UTC there and where no script runs, and in the reader's own zone once one does. */
export const useLocalTime = (timestamp: string): DateValue => {
  const isHere = useSyncExternalStore(never, () => true, () => false)
  return isHere ? localTime(timestamp) : { value: new Date(timestamp), timeZone: 'UTC' }
}
