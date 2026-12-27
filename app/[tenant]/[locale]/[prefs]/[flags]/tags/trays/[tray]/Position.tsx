'use client'

import { useState, type ReactNode } from 'react'
import { Button } from '@fairgarden/design/actions/button'
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from '@fairgarden/design/disclosure/collapsible'
import { useToastManager } from '@fairgarden/design/feedback/toast'
import { Field, FieldError, FieldLabel } from '@fairgarden/design/forms/field'
import { Fieldset, FieldsetLegend } from '@fairgarden/design/forms/fieldset'
import { Form, FormActions } from '@fairgarden/design/forms/form'
import { NumberField } from '@fairgarden/design/forms/number-field'
import { Radio } from '@fairgarden/design/forms/radio'
import { RadioGroup } from '@fairgarden/design/forms/radio-group'
import type { NameTagTray } from '@fairgarden/id/lib/api/schemas'
import { LANGUAGES } from '@fairgarden/id/lib/languages'
import { useLocale } from '@fairgarden/id/lib/link'
import { INSIDE, MOST_LINES } from '@fairgarden/id/lib/tag/check'
import { countedFrom, SIDES, type Counted, type FromCount } from '@fairgarden/id/lib/tag/counted'
import { lengthIn } from '@fairgarden/id/lib/tag/length'
import { FURTHEST, QUARTERS } from '@fairgarden/id/lib/tag/trays'
import { Note } from '@fairgarden/id/lib/ui/Page'
import { Refused } from '@fairgarden/id/lib/ui/Refused'
import { useText } from '@fairgarden/localization/locale'
import { Locale } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/_locales'
import styles from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/tags/tags.module.css'
import { LocaleTagsTrays as LocaleTray } from './_locales'
import { Measured } from './Measured'
import { Moved, SavedNow } from './Moved'
import { useSaveTray } from './useSaveTray'

/** What each side is called, here and on the card itself. */
export const SIDE_NAMES = { left: <LocaleTray.EdgeLeft />, right: <LocaleTray.EdgeRight />, top: <LocaleTray.EdgeTop />, bottom: <LocaleTray.EdgeBottom /> } as const satisfies Record<keyof Counted, ReactNode>

/** A field for each side, where that is on the card: left is on the left in Arabic too. */
export function OnEachSide({ children }: { children: (side: keyof Counted) => ReactNode }) {
  const locale = useLocale()
  const direction = LANGUAGES.find((language) => language.locale === locale)?.direction
  return (
    <div dir="ltr" className={styles.pair}>
      {SIDES.map((side) => (
        <div key={side} dir={direction}>
          {children(side)}
        </div>
      ))}
    </div>
  )
}

/** As it is where nothing has to be moved. */
const RIGHT: Counted = { left: INSIDE, right: INSIDE, top: INSIDE, bottom: INSIDE }
type Counts = Record<keyof Counted, number | null>

/** Why nothing was moved by a count, in words. The card was printed from a file, or from the `page` it is on. */
export const Not = ({ why, page = false, locale }: { why: 'size' | 'far'; page?: boolean; locale: string }) =>
  why === 'size' ? page ? <LocaleTray.OtherSizePage /> : <LocaleTray.OtherSize /> : <LocaleTray.TooFar most={lengthIn(locale, FURTHEST / QUARTERS)} />

interface Placed {
  tray: NameTagTray
  /** The button for another card to check with, beside the words that send somebody for one: the first is a page further up. */
  again: ReactNode
  onChanged: (tray: NameTagTray) => void
}

/**
 * How many red lines somebody sees on each side of the card, from which it is
 * worked out how far everything goes, and which way. A count is of one card:
 * once it is used, the next is of the next one. `onCounted` is told of it.
 */
function Counting({ tray, again, onChanged, onCounted }: Placed & { onCounted: () => void }) {
  const locale = useLocale()
  const { save, busy, error, isChanged } = useSaveTray(tray, onChanged, <LocaleTray.CountedForNothing />)
  const [typed, setTyped] = useState<Counts>(RIGHT)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [came, setCame] = useState<FromCount>()
  const missing = useText(LocaleTray.CountMissing, { most: MOST_LINES })

  const keep = async (from: FromCount) => {
    setCame(undefined)
    if ('to' in from) {
      if (!(await save({ move: from.to }))) return
      setTyped(RIGHT)
      onCounted()
    }
    setCame(from)
  }
  const submit = async () => {
    const wrong = SIDES.filter((side) => typed[side] === null)
    setErrors(Object.fromEntries(wrong.map((side) => [side, missing])))
    if (wrong.length === 0) await keep(countedFrom(tray.spec.move, typed as Counted))
  }
  return (
    <Form errors={errors} onFormSubmit={submit} busy={busy}>
      <Fieldset>
        <FieldsetLegend>
          <LocaleTray.HowMany />
        </FieldsetLegend>
        <Note>
          <LocaleTray.HowManyNote />
        </Note>
        <OnEachSide>
          {(side) => (
            <Field name={side}>
              <FieldLabel>{SIDE_NAMES[side]}</FieldLabel>
              <NumberField
                value={typed[side]}
                onValueChange={(next) => {
                  setCame(undefined)
                  setTyped((before) => ({ ...before, [side]: next }))
                }}
                min={0}
                max={MOST_LINES}
                step={1}
                decrementLabel={<LocaleTray.Less />}
                incrementLabel={<LocaleTray.More />}
              />
              <FieldError />
            </Field>
          )}
        </OnEachSide>
      </Fieldset>
      {error ? <Refused>{error}</Refused> : null}
      <FormActions>
        <Button type="submit" variant="solid" disabled={busy} focusableWhenDisabled aria-busy={busy || undefined}>
          {busy ? <Locale.Saving /> : <LocaleTray.CorrectPosition />}
        </Button>
        <Button onClick={() => keep({ by: { right: 0, down: 0 }, to: tray.spec.move })} disabled={busy} focusableWhenDisabled>
          <LocaleTray.RightAsItIs />
        </Button>
      </FormActions>
      <p role="status" className={styles.told}>
        {!came ? null : 'why' in came ? (
          <Not why={came.why} locale={locale} />
        ) : came.by.right || came.by.down ? (
          <>
            <Moved by={came.by} locale={locale} /> <LocaleTray.PrintAgain />
          </>
        ) : (
          <LocaleTray.PositionRight />
        )}
      </p>
      {isChanged || (came && 'by' in came && (came.by.right || came.by.down)) ? <div>{again}</div> : null}
    </Form>
  )
}

/** A quarter of a millimeter is as fine as cards and printers are. */
const toQuarter = (millimeters: number) => Math.round(millimeters * QUARTERS) / QUARTERS

/** Along one line: which way, `back` for what the API has below zero, and how far. Nothing typed is not moved. */
interface Typed {
  back: boolean
  far: number | null
}
const typedFrom = (move: number): Typed => ({ back: move < 0, far: Math.abs(move) })
const moveOf = ({ back, far }: Typed): number => (toQuarter(far ?? 0) || 0) * (back && far ? -1 : 1)

function Way({ name, legend, back, forth, value, onChange }: { name: string; legend: ReactNode; back: ReactNode; forth: ReactNode; value: Typed; onChange: (value: Typed) => void }) {
  return (
    <Fieldset>
      <FieldsetLegend>{legend}</FieldsetLegend>
      <div className={styles.pair}>
        <RadioGroup<'back' | 'forth'> value={value.back ? 'back' : 'forth'} onValueChange={(next) => onChange({ ...value, back: next === 'back' })}>
          <Radio value="back">{back}</Radio>
          <Radio value="forth">{forth}</Radio>
        </RadioGroup>
        <Field name={name}>
          <FieldLabel>
            <LocaleTray.HowFar />
          </FieldLabel>
          <Measured min={0} max={FURTHEST / QUARTERS} step={1 / QUARTERS} unit="mm" value={value.far} onChange={(far) => onChange({ ...value, far })} />
          <FieldError />
        </Field>
      </div>
    </Fieldset>
  )
}

/** The same by hand, for whoever measured it, or wants it somewhere else. */
function MoveYourself({ tray, again, onChanged }: Placed) {
  const toasts = useToastManager()
  const { save, busy, error } = useSaveTray(tray, onChanged)
  const [across, setAcross] = useState(() => typedFrom(tray.spec.move.right))
  const [along, setAlong] = useState(() => typedFrom(tray.spec.move.down))
  /** Files from before that are of another position. */
  const [moved, setMoved] = useState(false)
  const submit = async () => {
    const [right, down] = [moveOf(across), moveOf(along)]
    setAcross({ ...across, far: Math.abs(right) })
    setAlong({ ...along, far: Math.abs(down) })
    const before = tray.spec.move
    if (!(await save({ move: { right, down } }))) return
    toasts.add({ id: 'saved', status: 'success', title: <LocaleTray.PositionSaved /> })
    if (right !== before.right || down !== before.down) setMoved(true)
  }
  return (
    <Form onFormSubmit={submit} busy={busy}>
      <Way name="right" legend={<LocaleTray.Across />} back={<LocaleTray.ToLeft />} forth={<LocaleTray.ToRight />} value={across} onChange={setAcross} />
      <Way name="down" legend={<LocaleTray.Along />} back={<LocaleTray.Up />} forth={<LocaleTray.Down />} value={along} onChange={setAlong} />
      {error ? <Refused>{error}</Refused> : null}
      <FormActions>
        <Button type="submit" disabled={busy} aria-busy={busy || undefined}>
          {busy ? <Locale.Saving /> : <LocaleTray.SavePosition />}
        </Button>
      </FormActions>
      <p role="status" className={styles.told}>
        {moved ? <LocaleTray.PrintAgain /> : null}
      </p>
      {moved ? <div>{again}</div> : null}
    </Form>
  )
}

/** How far everything is moved on a tray: by what somebody counted on the card to check it with, or by hand. */
export function Position({ tray, again, onChanged }: Placed) {
  const locale = useLocale()
  /** What is typed by hand is from before that, once everything was moved by a count. */
  const [counts, setCounts] = useState(0)
  return (
    <>
      <p>
        <SavedNow tray={tray} locale={locale} />
      </p>
      <Note>
        <LocaleTray.CardSays />
      </Note>
      <Counting tray={tray} again={again} onChanged={onChanged} onCounted={() => setCounts((before) => before + 1)} />
      <Collapsible>
        <CollapsibleTrigger>
          <LocaleTray.MoveYourself />
        </CollapsibleTrigger>
        <CollapsiblePanel>
          <div className={styles.moving}>
            <MoveYourself key={counts} tray={tray} again={again} onChanged={onChanged} />
          </div>
        </CollapsiblePanel>
      </Collapsible>
    </>
  )
}
