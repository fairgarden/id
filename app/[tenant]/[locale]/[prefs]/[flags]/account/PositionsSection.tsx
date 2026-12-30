import { Link as TextLink } from '@fairgarden/design/actions/link'
import { IndexRow, IndexRowDek, IndexRowTitle } from '@fairgarden/design/content/index-rows'
import type { HeldPosition } from '@fairgarden/id/lib/api/schemas'
import { dayAs, isToCome } from '@fairgarden/id/lib/day'
import { Note, Section } from '@fairgarden/id/lib/ui/Page'
import { Rows } from '@fairgarden/id/lib/ui/Rows'
import { LocaleAccount } from './_locales'
import styles from './account.module.css'

/** From which day they have it, and until which: nothing where neither was said. */
function Days({ from, until }: Pick<HeldPosition['spec'], 'from' | 'until'>) {
  if (from && isToCome(from)) return <span>{until ? <LocaleAccount.PositionBeginsUntil from={dayAs(from)} until={dayAs(until)} /> : <LocaleAccount.PositionBegins from={dayAs(from)} />}</span>
  if (from) return <span>{until ? <LocaleAccount.PositionFromUntil from={dayAs(from)} until={dayAs(until)} /> : <LocaleAccount.PositionFrom from={dayAs(from)} />}</span>
  return until ? <span><LocaleAccount.PositionUntil until={dayAs(until)} /></span> : null
}

/** The positions somebody holds, which others write down, and where each changes. Nothing for somebody who holds none. */
export function PositionsSection({ positions }: { positions: readonly HeldPosition[] }) {
  if (positions.length === 0) return null
  return (
    <Section id="positions" title={<LocaleAccount.Positions />}>
      <Note>
        <LocaleAccount.PositionsNote />
      </Note>
      <Rows>
        {positions.map(({ metadata, spec: { title, from, until, meeting }, status }) => (
          <IndexRow key={metadata.name}>
            <IndexRowTitle render={<h3 />}>
              <bdi>{title}</bdi>
            </IndexRowTitle>
            <IndexRowDek render={<div className={styles.lines} />}>
              <Days from={from} until={until} />
              {meeting ? (
                <span>
                  <LocaleAccount.PositionMeeting meeting={meeting.name} on={dayAs(meeting.heldOn)} />{' '}
                  <TextLink href={meeting.url}>
                    <LocaleAccount.PositionMinutes />
                  </TextLink>
                </span>
              ) : null}
              <span>{status.changedIn === 'Meetings' ? <LocaleAccount.PositionByMeetings /> : <LocaleAccount.PositionByHand />}</span>
            </IndexRowDek>
          </IndexRow>
        ))}
      </Rows>
    </Section>
  )
}
