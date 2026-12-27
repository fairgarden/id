'use client'

import { EmptyState, EmptyStateHeading, EmptyStateText, EmptyStateTrail } from '@fairgarden/design/content/empty-state'
import { IndexRow, IndexRowDek, IndexRows, IndexRowsList, IndexRowTitle } from '@fairgarden/design/content/index-rows'
import { Skeleton } from '@fairgarden/design/feedback/skeleton'
import type { DetailEvent, DetailEventList } from '@fairgarden/id/lib/api/schemas'
import type { Call } from '@fairgarden/id/lib/client/api'
import { localTime } from '@fairgarden/id/lib/client/time'
import { Loading } from '@fairgarden/id/lib/ui/Loading'
import { SignedIn } from '@fairgarden/id/lib/ui/SignedIn'
import { DETAIL_NAMES } from '@fairgarden/id/lib/ui/Standing'
import standing from '@fairgarden/id/lib/ui/standing.module.css'
import { Locale as LocaleDetails } from '@fairgarden/id/app/_locales'
import { Locale } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/_locales'
import { LocaleAccount } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/account/_locales'

const load = async (call: Call) => ({ events: (await call<DetailEventList>('detailevents')).items })

/** In the words of the email they were sent of it. */
const ACTS = {
  Verified: <LocaleDetails.DetailVerified />,
  Corrected: <LocaleDetails.DetailCorrected />,
  Accepted: <LocaleDetails.DetailAccepted />,
  Given: <Locale.UsernameGiven />,
  TurnedDown: <Locale.NotVerified />,
  Refused: <LocaleAccount.DoneRefused />,
  Locked: <LocaleDetails.DetailLocked />,
  Unlocked: <LocaleDetails.DetailUnlocked />,
} as const satisfies Record<DetailEvent['spec']['act'], React.ReactNode>

function Events({ events }: { events: DetailEvent[] }) {
  if (events.length === 0) {
    return (
      <EmptyState>
        <EmptyStateTrail />
        <EmptyStateHeading render={<h2 />}>
          <LocaleAccount.DoneNone />
        </EmptyStateHeading>
        <EmptyStateText>
          <LocaleAccount.DoneNoneNote />
        </EmptyStateText>
      </EmptyState>
    )
  }
  return (
    <IndexRows kind="event" render={<div />}>
      <IndexRowsList>
        {events.map(({ metadata, spec: { detail, act, by, reason, otherMethod } }) => (
          <IndexRow
            key={metadata.name}
            date={
              <time dateTime={metadata.creationTimestamp} className={standing.when}>
                {by ? <Locale.DoneBy name={by} at={localTime(metadata.creationTimestamp!)} /> : <Locale.DoneByGone at={localTime(metadata.creationTimestamp!)} />}
              </time>
            }
          >
            <IndexRowTitle render={<h2 />}>{DETAIL_NAMES[detail]}</IndexRowTitle>
            <IndexRowDek>
              {detail === 'Username' && act === 'TurnedDown' ? <LocaleAccount.DoneNoUsername /> : ACTS[act]}
            </IndexRowDek>
            {/* Why, or how it was checked, in the words of whoever did it. */}
            {(reason ?? otherMethod) ? (
              <IndexRowDek>
                <q className={standing.lines}>
                  <bdi>{reason ?? otherMethod}</bdi>
                </q>
              </IndexRowDek>
            ) : null}
          </IndexRow>
        ))}
      </IndexRowsList>
    </IndexRows>
  )
}

/** What others did to their details, for them alone: which, what, when and who. */
export default function ChecksDonePage() {
  return (
    <SignedIn
      page="/account/checks"
      title={<Locale.ChecksDone />}
      lede={<LocaleAccount.DoneLede />}
      load={load}
      loading={() => (
        <Loading>
          <IndexRows kind="event" render={<div />}>
            <IndexRowsList>
              <IndexRow date={<Skeleton width="22ch" />}>
                <IndexRowTitle render={<h2 />}>
                  <Skeleton width="12ch" />
                </IndexRowTitle>
              </IndexRow>
            </IndexRowsList>
          </IndexRows>
        </Loading>
      )}
    >
      {({ events }) => <Events events={events} />}
    </SignedIn>
  )
}
