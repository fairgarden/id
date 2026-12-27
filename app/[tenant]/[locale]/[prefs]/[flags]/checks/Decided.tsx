import type { DetailDecided } from '@fairgarden/id/lib/api/schemas'
import { localTime } from '@fairgarden/id/lib/client/time'
import { Locale as LocaleDetails } from '@fairgarden/id/app/_locales'
import { Locale } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/_locales'
import { LocaleChecks } from './_locales'

/** What somebody last found of a detail, and who and when, for whoever may do the same. */
export function Decided({ decision: { outcome, by, timestamp } }: { decision: DetailDecided }) {
  return (
    <>
      {
        {
          Verified: <LocaleDetails.DetailVerified />,
          Corrected: <LocaleDetails.DetailCorrected />,
          Accepted: <LocaleChecks.CameAccepted />,
          Given: <Locale.UsernameGiven />,
          TurnedDown: <LocaleChecks.CameNothing />,
          Refused: <LocaleChecks.CameRefused />,
        }[outcome]
      }{' '}
      <time dateTime={timestamp}>{by ? <Locale.DoneBy name={by} at={localTime(timestamp)} /> : <Locale.DoneByGone at={localTime(timestamp)} />}</time>
    </>
  )
}
