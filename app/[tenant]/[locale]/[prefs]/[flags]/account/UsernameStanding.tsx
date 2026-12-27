'use client'

import type { ReactNode } from 'react'
import { Button } from '@fairgarden/design/actions/button'
import { Badge } from '@fairgarden/design/feedback/badge'
import { Fieldset, FieldsetLegend } from '@fairgarden/design/forms/fieldset'
import type from '@fairgarden/design/utils/type.module.css'
import type { Account, DetailRequest } from '@fairgarden/id/lib/api/schemas'
import { localTime } from '@fairgarden/id/lib/client/time'
import { displayNameOf, nameFrom, type PersonNames } from '@fairgarden/id/lib/display-name'
import { Link } from '@fairgarden/id/lib/link'
import { tellsLegalName, usernameFrom } from '@fairgarden/id/lib/username'
import { DETAIL_NAMES, Said, Standing } from '@fairgarden/id/lib/ui/Standing'
import styles from '@fairgarden/id/lib/ui/username.module.css'
import { LocaleAccount } from './_locales'

/** What there is to do about a username: say that it may show their legal name, choose what sets it apart, or take back what they asked. */
export type Settling = 'legal' | 'ways' | 'cancel'

type Held = NonNullable<Account['status']['usernameHeld']>
/** What is said under it, for what stands in the way. */
const NOTES = {
  NoName: <LocaleAccount.UsernameNote />,
  Unproven: <LocaleAccount.UsernameUnproven />,
  LegalName: <LocaleAccount.UsernameLegal />,
  Taken: <LocaleAccount.UsernameTaken />,
  TooMany: <LocaleAccount.UsernameTooMany />,
  NotMade: <LocaleAccount.UsernameNotMade />,
  Unavailable: <LocaleAccount.UsernameUnavailable />,
} as const satisfies Record<Exclude<Held['reason'], 'TooManyTries'>, ReactNode>
const noteOf = (held: Held | null) =>
  held?.reason === 'TooManyTries' ? <LocaleAccount.UsernameTooManyTries at={localTime(held.retryAfterTimestamp!)} /> : NOTES[held?.reason ?? 'NoName']

/** Where it says how it stands, for what opened from there to go back to. */
export const USERNAME_PLACE = 'standing-Username'

/**
 * Somebody's username, or why they have none and what there is to do about
 * it, which opens over the page. It is made of their name, in the fields at
 * the top of this form, so there is nothing to type here, and nothing else
 * waits for it. `typed` is what is in those fields now, and `tagMade` when a
 * name tag was last made for them, which has it on.
 */
export function UsernameStanding({ account, requests, tagMade, typed, onSettle }: { account: Account; requests: DetailRequest[]; tagMade?: string; typed: PersonNames; onSettle: (what: Settling, from: HTMLElement) => void }) {
  const { spec, status } = account
  const held = status.usernameHeld
  const unproven = held?.reason === 'Unproven'
  const request = requests.find((one) => one.spec.detail === 'Username')
  const asked = request?.status.phase === 'Waiting'
  const locked = status.locks.some(({ detail }) => detail === 'PreferredName')
  /** What it would be with the names as they are typed, once those make another. */
  const goesBy = displayNameOf(typed)
  const next = goesBy !== null && goesBy !== displayNameOf(spec) ? usernameFrom(goesBy) : undefined
  const changes = next !== undefined && next !== (status.username ?? held?.username)
  /** That shows their legal name, so they are asked before it is used. */
  const legalName = nameFrom(typed.legalName)
  const showsLegal = changes && (nameFrom(typed.preferredName) === null || (legalName !== null && tellsLegalName(next, legalName)))
  const username = changes ? (unproven && showsLegal ? null : next) : (status.username ?? held?.username)
  const settle = (what: Settling, label: ReactNode) => (
    <Button variant="text" size="sm" onClick={({ currentTarget }) => onSettle(what, currentTarget)}>
      {label}
    </Button>
  )
  /** Somebody gave them this one, so another name is not all there is to it. */
  const wasGiven = held?.reason === 'LegalName' && held.username !== usernameFrom(displayNameOf(spec) ?? '')
  const otherName = locked ? null : (
    // In the field above, which is of the same form.
    <Button variant="text" size="sm" onClick={({ currentTarget }) => (currentTarget.form?.elements.namedItem('preferredName') as HTMLElement | null)?.focus()}>
      <LocaleAccount.UseAnotherName />
    </Button>
  )
  const actions =
    changes || !held ? null : asked ? (
      settle('cancel', <LocaleAccount.CancelRequest />)
    ) : (
      <>
        {request?.status.phase === 'TurnedDown' ? (
          <Button variant="text" size="sm" render={<Link href="/account/checks" />}>
            <LocaleAccount.SeeWhy />
          </Button>
        ) : null}
        {held.reason === 'LegalName' ? (
          <>
            {settle('legal', <LocaleAccount.UseIt />)}
            {wasGiven ? settle('ways', <LocaleAccount.GetUsername />) : otherName}
          </>
        ) : held.reason === 'Taken' || held.reason === 'TooMany' || (held.reason === 'NotMade' && spec.preferredName) ? (
          settle('ways', <LocaleAccount.GetUsername />)
        ) : held.reason === 'NotMade' ? (
          otherName
        ) : null}
      </>
    )
  return (
    <Fieldset>
      <FieldsetLegend>{DETAIL_NAMES.Username}</FieldsetLegend>
      <div id={USERNAME_PLACE}>
        <Standing action={actions}>
          {username ? (
            <bdi className={styles.username}>{username}</bdi>
          ) : (
            <Said>
              <LocaleAccount.UsernameNone />
            </Said>
          )}
          {asked && !changes ? (
            <Badge status="info">
              <LocaleAccount.UsernameWaiting />
            </Badge>
          ) : username && (changes || held) ? (
            <Said>
              {unproven ? (
                <LocaleAccount.UsernameOnceVerified />
              ) : changes && !showsLegal ? (
                <LocaleAccount.UsernameOnceSaved />
              ) : !changes && held?.reason === 'Taken' ? (
                <LocaleAccount.UsernameIsTaken />
              ) : (
                <LocaleAccount.UsernameNotUsed />
              )}
            </Said>
          ) : null}
        </Standing>
        <p className={`${type.typeSmall} ${styles.note}`}>
          {unproven || !changes ? asked ? <LocaleAccount.UsernameAsked /> : noteOf(held) : NOTES[showsLegal ? 'LegalName' : 'NoName']}
        </p>
        {tagMade ? (
          <p className={`${type.typeSmall} ${styles.note}`}>
            <LocaleAccount.TagMade made={localTime(tagMade)} />
          </p>
        ) : null}
      </div>
    </Fieldset>
  )
}
