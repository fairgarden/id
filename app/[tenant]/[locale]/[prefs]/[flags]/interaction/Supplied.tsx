'use client'

import { Fragment, type ReactNode } from 'react'
import { Button } from '@fairgarden/design/actions/button'
import { ScrollArea } from '@fairgarden/design/data/scroll-area'
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from '@fairgarden/design/disclosure/collapsible'
import type from '@fairgarden/design/utils/type.module.css'
import type { DateValue } from '@fairgarden/localization'
import { useText } from '@fairgarden/localization/locale'
import type { ScopeRequest } from '@fairgarden/id/lib/api/schemas'
import { useLocalTime } from '@fairgarden/id/lib/client/time'
import { dayAs } from '@fairgarden/id/lib/day'
import { calendarDay, FEW, linesOf, MOST, within, type Line, type Standing } from '@fairgarden/id/lib/supplied'
import { LocaleInteraction } from './_locales'
import styles from './consent.module.css'

/**
 * What somebody else wrote: another service, or the organization in its
 * documents. Nothing says in which language, and an empty `lang` says just
 * that: or it would be read out as if it were in the page's. Its direction is
 * that of its own letters.
 */
export function Theirs({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <bdi lang="" className={className}>
      {children}
    </bdi>
  )
}

/** A calendar day is that one everywhere; a moment is on the day it was where the reader is. */
function Since({ at, children }: { at: string; children: (day: DateValue) => ReactNode }) {
  const here = useLocalTime(at)
  const day = calendarDay(at)
  return children(day ? dayAs(day) : here)
}

const STANDINGS: Record<Standing, ReactNode> = {
  active: <LocaleInteraction.Member />,
  probationary: <LocaleInteraction.MemberProbationary />,
  lapsed: <LocaleInteraction.MemberLapsed />,
  suspended: <LocaleInteraction.MemberSuspended />,
  advisor: <LocaleInteraction.MemberAdvisor />,
  organizer: <LocaleInteraction.MemberOrganizer />,
}

const Names = ({ names }: { names: string[] }) =>
  names.map((name, index) => (
    <Fragment key={index}>
      {index > 0 ? <LocaleInteraction.MemberComma /> : null}
      <Theirs>{name}</Theirs>
    </Fragment>
  ))

function Said({ line, source }: { line: Line; source: string }) {
  switch (line.says) {
    case 'standing':
      if (!line.since) return STANDINGS[line.standing]
      return <Since at={line.since}>{(day) => (line.standing === 'advisor' ? <LocaleInteraction.MemberAdvisorSince day={day} /> : <LocaleInteraction.MemberSince day={day} />)}</Since>
    case 'joined':
      return <Since at={line.since}>{(day) => <LocaleInteraction.MemberJoined day={day} />}</Since>
    case 'officer':
      return <LocaleInteraction.MemberAsOfficer />
    case 'holds':
      return line.names.length > 0 ? (
        <>
          <LocaleInteraction.MemberHolds /> <Names names={line.names} />
        </>
      ) : (
        <LocaleInteraction.MemberHoldsNone />
      )
    case 'plain':
      return line.value === null ? (
        <>
          <Theirs className={styles.data}>{line.name}</Theirs>: <LocaleInteraction.SuppliedNone />
        </>
      ) : (
        <Theirs className={styles.data}>
          {line.name}: {line.value}
        </Theirs>
      )
    case 'withheld':
      return line.reason === null ? (
        <LocaleInteraction.NotSharedUnsaid source={source} />
      ) : (
        <>
          <LocaleInteraction.NotShared /> <Theirs>{line.reason}</Theirs>
        </>
      )
  }
}

const Lines = ({ lines, source }: { lines: Line[]; source: string }) =>
  lines.map((line, index) => (
    <span key={index}>
      <Said line={line} source={source} />
    </span>
  ))

/** What another service supplies, with what there is to select: the first of it, where there is much. */
export function SuppliedLines({ scope }: { scope: ScopeRequest }) {
  const source = scope.source ?? ''
  const { lines, more } = within(linesOf(scope), FEW)
  // Not that there is nothing: it is asked again as the data is given out, and all that it has then is shared.
  if (scope.unanswered) {
    return (
      <span className={styles.preview}>
        <LocaleInteraction.SuppliedUnanswered source={source} />
      </span>
    )
  }
  if (lines.length === 0) {
    // Nothing was asked of it, where the service may not have it.
    return scope.available ? (
      <span className={styles.missing}>
        <LocaleInteraction.ScopeEmpty />
      </span>
    ) : null
  }
  return (
    <span className={styles.preview}>
      <Lines lines={lines} source={source} />
      {more > 0 ? (
        <span>
          <LocaleInteraction.SuppliedMore count={more} />
        </span>
      ) : null}
    </span>
  )
}

/** Where the service that supplies it did not answer: to ask it again. Under the box, as a press on what is said there selects it. */
export function AskAgain({ scope, asking, disabled, onAsk }: { scope: ScopeRequest; asking: boolean; disabled: boolean; onAsk: () => void }) {
  if (!scope.unanswered) return null
  return (
    <div className={styles.under}>
      <Button onClick={onAsk} disabled={disabled} focusableWhenDisabled aria-busy={asking || undefined}>
        {asking ? <LocaleInteraction.Checking /> : <LocaleInteraction.AskAgain source={scope.source ?? ''} />}
      </Button>
    </div>
  )
}

/** And all of it, folded away under that, where that was not all. Not with it, as a press there selects it, and all of that is read out as what the box is about. */
export function SuppliedRest({ scope }: { scope: ScopeRequest }) {
  const source = scope.source ?? ''
  const label = useText(LocaleInteraction.ScopeSource, { source })
  const all = linesOf(scope)
  if (within(all, FEW).isAll) return null
  const { lines, isAll } = within(all, MOST)
  return (
    <div className={styles.under}>
      <Collapsible>
        <CollapsibleTrigger openLabel={<LocaleInteraction.SuppliedLess source={source} />}>
          <LocaleInteraction.SuppliedAll source={source} />
        </CollapsibleTrigger>
        <CollapsiblePanel>
          <ScrollArea label={label} fitContent={false}>
            <div className={`${type.typeCaption} ${styles.preview}`}>
              <Lines lines={lines} source={source} />
              {isAll ? null : (
                <span>
                  <LocaleInteraction.SuppliedCut />
                </span>
              )}
            </div>
          </ScrollArea>
        </CollapsiblePanel>
      </Collapsible>
    </div>
  )
}
