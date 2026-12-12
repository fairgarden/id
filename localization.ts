import type { LocalizationConfig } from '@fairgarden/localization'

/**
 * How every `_locales/` section reads the page it is on. Imported by client
 * components too, so keep this free of anything that only runs in a request.
 *
 * A date formats in UTC, on the server and in the browser alike, unless its
 * value names a zone. The ones shown so far are fetched by the browser, so
 * they name the reader's own (lib/client/time.ts).
 *
 * Isolation marks around what a message is given in the right-to-left
 * languages alone, whose sentences hold addresses and names that run the
 * other way. They are invisible, and go along when someone copies their email
 * address out of a sentence, so the others do without.
 */
export default {
  timeZone: 'UTC',
  useIsolating: 'rtl',
} satisfies LocalizationConfig
