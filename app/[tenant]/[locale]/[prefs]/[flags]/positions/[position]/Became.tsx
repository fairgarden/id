import type { ReactNode } from 'react'
import { Alert } from '@fairgarden/design/feedback/alert'
import type { Told } from '@fairgarden/id/lib/server/position-form'
import { MOST_LETTERS } from '@fairgarden/id/lib/server/position-names'
import { Locale } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/_locales'
import { LocalePositions } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/positions/_locales'
import { LocalePositions as LocalePosition } from './_locales'

const DONE: Record<Extract<Told, { done: string }>['done'], ReactNode> = {
  given: <LocalePosition.ToldGiven />,
  'given-later': <LocalePosition.ToldGivenLater />,
  handed: <LocalePosition.ToldHanded />,
  'handed-later': <LocalePosition.ToldHandedLater />,
  ended: <LocalePosition.ToldEnded />,
  withdrawn: <LocalePosition.ToldWithdrawn />,
  stopped: <LocalePosition.ToldStopped />,
}
const WHY: Record<Extract<Told, { why: string }>['why'], ReactNode> = {
  changed: <LocalePosition.WhyChanged />,
  elected: <LocalePosition.WhyElected />,
  holds: <LocalePosition.WhyHolds />,
  seats: <LocalePosition.WhySeats />,
  'not-member': <LocalePosition.WhyNotMember />,
  'not-themselves': <LocalePosition.WhyNotThemselves />,
  over: <LocalePosition.WhyOver />,
  last: <LocalePosition.WhyLast />,
  until: <LocalePosition.WhyUntil />,
  before: <LocalePosition.WhyBefore />,
  'too-long': <LocalePosition.WhyTooLong most={MOST_LETTERS} />,
  another: <LocalePosition.WhyAnother />,
  several: <LocalePosition.WhySeveral />,
  missing: <LocalePosition.WhyMissing />,
  refused: <LocalePosition.WhyRefused />,
  'signed-out': <LocalePosition.WhySignedOut />,
  unknown: <LocalePositions.UnknownNote />,
  documents: <LocalePosition.WhyDocuments />,
  failed: <Locale.ErrorUnknown />,
}

/** What became of what they sent, which the page comes back with. */
export const Became = ({ told }: { told: Told | undefined }) =>
  !told ? null : 'done' in told ? (
    <Alert status="success" statusLabel={<Locale.StatusSuccess />}>
      {DONE[told.done]}
    </Alert>
  ) : (
    <Alert status="danger" statusLabel={<Locale.StatusError />} title={<LocalePosition.NothingChanged />}>
      {WHY[told.why]}
    </Alert>
  )
