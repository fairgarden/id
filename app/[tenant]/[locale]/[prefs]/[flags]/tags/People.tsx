'use client'

import { useEffect, useRef, useState } from 'react'
import { Button } from '@fairgarden/design/actions/button'
import { Checkbox } from '@fairgarden/design/forms/checkbox'
import { Field, FieldLabel } from '@fairgarden/design/forms/field'
import { Form, FormActions } from '@fairgarden/design/forms/form'
import { Input } from '@fairgarden/design/forms/input'
import type { NameTagSearch } from '@fairgarden/id/lib/api/schemas'
import { ApiFailure, useApi, useMessageOf } from '@fairgarden/id/lib/client/api'
import { focusOnceGone } from '@fairgarden/id/lib/client/focus'
import type { Pick } from '@fairgarden/id/lib/client/making'
import { localTime } from '@fairgarden/id/lib/client/time'
import { MOST_AT_A_TIME } from '@fairgarden/id/lib/tag/size'
import { Failure } from '@fairgarden/id/lib/ui/Failure'
import { Note, Section } from '@fairgarden/id/lib/ui/Page'
import { Said } from '@fairgarden/id/lib/ui/Standing'
import { Locale } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/_locales'
import { LocaleTags } from './_locales'
import { Names } from './Names'
import styles from './tags.module.css'

type Person = NameTagSearch['status']['people'][number]
interface Shown {
  people: Person[]
  /** Where to go on; null where there is nobody else. */
  next: number | null
  /** What they were looked for by; undefined for those who want a tag. */
  looked?: string
  /** Nobody is listed, as it can't be found out now who is a member. */
  unknown?: boolean
}
const UNKNOWN: Shown = { people: [], next: null, unknown: true }

/** Whether the service that keeps the membership did not say who is a member, for a search by somebody who may make tags. */
export const isMembersUnknown = (failure: unknown): boolean => failure instanceof ApiFailure && failure.code === 503 && failure.status.details?.causes?.some(({ reason }) => reason === 'MembershipUnknown') === true

/** What there is to know of a name before it goes on a tag, and of the tag they have. */
function HowTheyStand({ person: { username, checked, locked, last } }: { person: Person }) {
  return (
    <span className={styles.facts}>
      <bdi className={styles.username}>{username}</bdi>
      <span>{checked ? <LocaleTags.NameChecked /> : <LocaleTags.NameUnchecked />}</span>
      {locked ? (
        <span>
          <LocaleTags.NameLocked />
        </span>
      ) : null}
      {last ? <span>{last.outdated ? <LocaleTags.TagOutdated /> : <LocaleTags.TagMade made={localTime(last.madeTimestamp)} />}</span> : null}
    </span>
  )
}

/** What is said over the list, or in place of it. There can be nobody yet and more to look through. */
function Listed({ people, next, looked, unknown }: Shown) {
  if (unknown) return <LocaleTags.MembersUnknown />
  if (people.length === 0) return next !== null ? <LocaleTags.FoundNoneYet /> : looked === undefined ? <LocaleTags.WantingNone /> : <LocaleTags.FoundNone />
  if (looked === undefined) return <LocaleTags.Wanting />
  return next !== null ? <LocaleTags.FoundSoFar count={people.length} /> : <LocaleTags.Found count={people.length} />
}

/**
 * Whom to make tags for: first those without one, or with one that is out of
 * date, and with part of a name, whoever has that in theirs. Only members in
 * good standing are among them. Whoever is picked stays so whatever is looked
 * for next.
 */
export function People({ first, picks, onPick }: { first?: NameTagSearch; picks: readonly Pick[]; onPick: (change: (before: readonly Pick[]) => readonly Pick[]) => void }) {
  const call = useApi()
  const messageOf = useMessageOf()
  const [shown, setShown] = useState<Shown>(first?.status ?? UNKNOWN)
  const { looked, people, next } = shown
  const [name, setName] = useState('')
  const [busy, setBusy] = useState<'find' | 'more'>()
  const [error, setError] = useState<string>()
  const list = useRef<HTMLUListElement>(null)
  const listed = useRef<HTMLParagraphElement>(null)
  /** Where what was fetched last begins, for the keyboard to go on there. */
  const [from, setFrom] = useState<number>()
  useEffect(() => {
    if (from !== undefined) list.current?.querySelectorAll<HTMLElement>('[role=checkbox]')[from]?.focus()
  }, [from])

  const ask = async (what: 'find' | 'more') => {
    setBusy(what)
    setError(undefined)
    const wanted = what === 'more' ? looked : name.trim() || undefined
    try {
      const { status } = await call<NameTagSearch>('nametagsearches', { method: 'POST', body: { spec: { name: wanted, from: (what === 'more' && next) || 0 } } })
      const known = new Set(what === 'more' ? people.map(({ username }) => username) : [])
      const others = status.people.filter(({ username }) => !known.has(username))
      setShown({ looked: wanted, next: status.next, people: what === 'more' ? [...people, ...others] : others })
      setFrom(what === 'more' && others.length > 0 ? people.length : undefined)
      // The button to go on goes with the last of them.
      if (what === 'more' && others.length === 0) focusOnceGone(() => listed.current)
    } catch (failure) {
      if (what === 'find' && isMembersUnknown(failure)) setShown({ ...UNKNOWN, looked: wanted })
      else setError(messageOf(failure))
    }
    setBusy(undefined)
  }

  const picked = new Set(picks.map(({ username }) => username))
  const isFull = picks.length >= MOST_AT_A_TIME
  return (
    <Section title={<LocaleTags.Whose />}>
      <Form onFormSubmit={() => ask('find')} busy={busy === 'find'}>
        <Field name="name">
          <FieldLabel>
            <LocaleTags.LookFor />
          </FieldLabel>
          <Input value={name} onValueChange={setName} maxLength={200} autoComplete="off" />
        </Field>
        <FormActions>
          <Button type="submit" disabled={busy !== undefined} aria-busy={busy === 'find' || undefined}>
            <LocaleTags.Find />
          </Button>
        </FormActions>
      </Form>
      {error ? <Failure title={<Locale.LoadFailed />}>{error}</Failure> : null}
      <div className={styles.group}>
        <p ref={listed} role="status" id="who" tabIndex={-1}>
          <Listed {...shown} />
        </p>
        {people.length > 0 ? (
          <ul ref={list} className={styles.people} aria-labelledby="who">
            {people.map((person) => {
              const { username } = person
              const isPicked = picked.has(username)
              return (
                <li key={username}>
                  <Checkbox
                    checked={isPicked}
                    disabled={isFull && !isPicked}
                    onCheckedChange={(on) => onPick((before) => (on ? [...before, { username, person: person.person }] : before.filter((one) => one.username !== username)))}
                    description={<HowTheyStand person={person} />}
                  >
                    <bdi>{person.person}</bdi>
                  </Checkbox>
                </li>
              )
            })}
          </ul>
        ) : null}
        {next !== null ? (
          <div>
            <Button size="sm" onClick={() => ask('more')} disabled={busy !== undefined} focusableWhenDisabled aria-busy={busy === 'more' || undefined}>
              <LocaleTags.ShowMore />
            </Button>
          </div>
        ) : null}
        <Note>
          <LocaleTags.NotHere />
        </Note>
        {people.some(({ checked }) => !checked) ? (
          <Note>
            <LocaleTags.UncheckedNote />
          </Note>
        ) : null}
      </div>
      <div className={styles.picked}>
        <p role="status">
          <LocaleTags.Picked count={picks.length} />
          {picks.length > 0 ? (
            <>
              {': '}
              <Names people={picks} />
            </>
          ) : null}
        </p>
        {picks.length > 0 ? (
          <Button variant="text" size="sm" onClick={() => onPick(() => [])}>
            <LocaleTags.ClearPicks />
          </Button>
        ) : null}
        {isFull ? (
          <Said>
            <LocaleTags.AtMost most={MOST_AT_A_TIME} />
          </Said>
        ) : null}
      </div>
    </Section>
  )
}
