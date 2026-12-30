'use client'

import type { ReactNode } from 'react'
import { Link as TextLink } from '@fairgarden/design/actions/link'
import { ActivityFeed, ActivityItem } from '@fairgarden/design/content/activity'
import type { Position } from '@fairgarden/id/lib/api/schemas'
import { useLocalTime } from '@fairgarden/id/lib/client/time'
import { dayAs, neverBegan } from '@fairgarden/id/lib/day'
import { useText } from '@fairgarden/localization/locale'
import { LocalePositions } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/positions/_locales'
import { LocalePositions as LocalePosition } from './_locales'
import styles from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/positions/positions.module.css'

type Past = NonNullable<Position['status']['history']>[number]
type Meeting = Past['meeting']

const TOOK = { Elected: LocalePosition.WasElected, Filled: LocalePosition.WasFilled, Given: LocalePosition.WasGiven, Founding: LocalePosition.WasFounding }
const LEFT = { TermOver: LocalePosition.WasOver, Resigned: LocalePosition.WasResigned, Removed: LocalePosition.WasRemoved }

/** One thing done to a position: somebody has it, or has it no more. */
interface Event {
  key: string
  what: ReactNode
  /** The day from which it is so; null where nobody said. */
  day: string | null
  meeting: Meeting
  by: string | null
  at: string
  isTakenBack: boolean
}

/** Which meeting it was, with the way to its minutes; or who wrote it down, and when. */
function Told({ meeting, by, at }: Pick<Event, 'meeting' | 'by' | 'at'>) {
  const written = useLocalTime(at)
  if (meeting) {
    return (
      <>
        <LocalePosition.AtMeeting meeting={meeting.name} on={dayAs(meeting.heldOn)} />{' '}
        <TextLink href={meeting.url}>
          <LocalePosition.Minutes />
        </TextLink>
      </>
    )
  }
  return by === null ? <LocalePosition.Written at={written} /> : <LocalePosition.WrittenBy name={by} at={written} />
}

/** Everybody who ever held a position, and what became of each, as it was written down: the newest first. */
export function History({ history }: { history: readonly Past[] }) {
  const somebody = useText(LocalePositions.Somebody)
  const events = history
    .flatMap(({ name, person, how, from, meeting, givenBy, givenTimestamp, left, takenBackTimestamp }): Event[] => {
      const [Took, who, isTakenBack] = [TOOK[how], person ?? somebody, takenBackTimestamp !== null]
      const took = { key: name, what: <Took person={who} />, day: from, meeting, by: givenBy, at: givenTimestamp, isTakenBack }
      if (!left) return [took]
      const Left = neverBegan(from, left) ? LocalePosition.WasNever : LEFT[left.how]
      return [{ key: `${name} left`, what: <Left person={who} />, day: left.on, meeting: left.meeting, by: left.by, at: left.timestamp, isTakenBack }, took]
    })
    .sort((one, other) => other.at.localeCompare(one.at))
  if (events.length === 0) return <p>{<LocalePosition.HistoryNone />}</p>
  return (
    <ActivityFeed>
      {events.map(({ key, what, day, isTakenBack, ...told }) => (
        <ActivityItem
          key={key}
          time={day ? <time dateTime={day}><LocalePosition.OnDay on={dayAs(day)} /></time> : <LocalePosition.SinceUnknown />}
          detail={
            <span className={styles.holders}>
              <span>
                <Told {...told} />
              </span>
              {isTakenBack ? (
                <span>
                  <LocalePosition.TakenBack />
                </span>
              ) : null}
            </span>
          }
        >
          {what}
        </ActivityItem>
      ))}
    </ActivityFeed>
  )
}
