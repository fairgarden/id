'use client'

import { useState, type ReactNode } from 'react'
import { Button } from '@fairgarden/design/actions/button'
import { useToastManager } from '@fairgarden/design/feedback/toast'
import { Field, FieldError, FieldLabel } from '@fairgarden/design/forms/field'
import { Fieldset, FieldsetLegend } from '@fairgarden/design/forms/fieldset'
import { Form, FormActions } from '@fairgarden/design/forms/form'
import { NumberField } from '@fairgarden/design/forms/number-field'
import { Radio } from '@fairgarden/design/forms/radio'
import { RadioGroup } from '@fairgarden/design/forms/radio-group'
import type { NameTagTray } from '@fairgarden/id/lib/api/schemas'
import { useLocale } from '@fairgarden/id/lib/link'
import { INCH } from '@fairgarden/id/lib/tag/size'
import { MOST_CARDS, PAPER } from '@fairgarden/id/lib/tag/trays'
import { Note } from '@fairgarden/id/lib/ui/Page'
import { Refused } from '@fairgarden/id/lib/ui/Refused'
import { formattingLocale, useText } from '@fairgarden/localization/locale'
import { Locale } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/_locales'
import styles from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/tags/tags.module.css'
import { LocaleTagsTrays as LocaleTray } from './_locales'
import { Measured } from './Measured'
import { useSaveTray } from './useSaveTray'

type Layout = NonNullable<NameTagTray['spec']['layout']>
type Unit = Layout['unit']
/** As they are typed, in the unit they are measured in: null for a field with nothing in it. */
interface Typed {
  width: number | null
  height: number | null
  cards: { left: number | null; top: number | null }[]
}

const rounded = (length: number, digits: number) => Math.round(length * 10 ** digits) / 10 ** digits
/** As fine as a ruler is, in either. */
const shown = (millimeters: number, unit: Unit) => (unit === 'Inches' ? rounded(millimeters / INCH, 4) : rounded(millimeters, 2))
const measured = (length: number, unit: Unit) => (unit === 'Inches' ? length * INCH : length)

const NO_CARD = { left: null, top: null }
const typedFrom = (layout: Layout | null | undefined): Typed =>
  layout ? { width: shown(layout.paper.width, layout.unit), height: shown(layout.paper.height, layout.unit), cards: layout.cards.map(({ left, top }) => ({ left: shown(left, layout.unit), top: shown(top, layout.unit) })) } : { width: null, height: null, cards: [NO_CARD, NO_CARD] }

/** One length. What is wrong with it is said under it. */
function Length({ name, label, unit, value, onChange }: { name: string; label: ReactNode; unit: Unit; value: number | null; onChange: (value: number | null) => void }) {
  return (
    <Field name={name}>
      <FieldLabel>{label}</FieldLabel>
      <Measured value={value} onChange={onChange} min={0} {...(unit === 'Inches' ? { step: 1 / 8, unit: 'in' } : { step: 1, unit: 'mm' })} />
      <FieldError />
    </Field>
  )
}

/** Where the cards lie in a tray of the organization's own, by a ruler, in millimeters or in inches. */
export function Measures({ tray, onChanged }: { tray: NameTagTray | undefined; onChanged: (tray: NameTagTray) => void }) {
  const toasts = useToastManager()
  const locale = useLocale()
  const { save, busy, error } = useSaveTray(tray, onChanged)
  const layout = tray?.spec.layout
  // Whoever reads English is more likely to have a ruler with inches on it. Either way it is theirs to say.
  const [unit, setUnit] = useState<Unit>(layout?.unit ?? (locale === 'en' ? 'Inches' : 'Millimeters'))
  const [lies, setLies] = useState<Layout['lies']>(layout?.lies ?? 'Flat')
  const [{ width, height, cards }, setTyped] = useState(() => typedFrom(layout))
  const [errors, setErrors] = useState<Record<string, string>>({})
  const inUnit = (millimeters: number) => new Intl.NumberFormat(formattingLocale(locale), { style: 'unit', unit: unit === 'Inches' ? 'inch' : 'millimeter', maximumFractionDigits: 1 }).format(shown(millimeters, unit))
  const missing = useText(LocaleTray.MeasureMissing)
  const between = useText(LocaleTray.MeasureBetween, { least: inUnit(PAPER.least), most: inUnit(PAPER.most) })
  const why: Record<string, string> = { OffThePaper: useText(LocaleTray.OffThePaper), OverAnother: useText(LocaleTray.OverAnother) }

  const changeUnit = (next: Unit) => {
    // The same lengths, in the other one.
    const turned = (length: number | null) => (length === null ? null : shown(measured(length, unit), next))
    setTyped({ width: turned(width), height: turned(height), cards: cards.map(({ left, top }) => ({ left: turned(left), top: turned(top) })) })
    setUnit(next)
  }
  const changeCount = (count: number | null) => {
    const many = Math.min(MOST_CARDS, Math.max(1, Math.round(count ?? 1)))
    setTyped((before) => ({ ...before, cards: Array.from({ length: many }, (_, at) => before.cards[at] ?? NO_CARD) }))
  }
  const changeCard = (at: number, change: Partial<Typed['cards'][number]>) => setTyped((before) => ({ ...before, cards: before.cards.map((card, place) => (place === at ? { ...card, ...change } : card)) }))

  const submit = async () => {
    const of = (length: number | null) => (length === null ? null : rounded(measured(length, unit), 3))
    const paper = { width: of(width), height: of(height) }
    const placed = cards.map(({ left, top }) => ({ left: of(left), top: of(top) }))
    const wrong: Record<string, string> = {}
    for (const side of ['width', 'height'] as const) if (paper[side] === null || paper[side] < PAPER.least || paper[side] > PAPER.most) wrong[side] = between
    placed.forEach((card, at) => {
      for (const side of ['left', 'top'] as const) if (card[side] === null) wrong[`${side} ${at}`] = missing
    })
    setErrors(wrong)
    if (Object.keys(wrong).length > 0) return
    const saved = await save({ layout: { paper: paper as Layout['paper'], lies, unit, cards: placed as Layout['cards'] } }, (failure) => {
      const misplaced = (failure.status.details?.causes ?? []).flatMap(({ field, reason }) => {
        const [, at, side] = /^spec\.layout\.cards\.(\d+)\.(left|top)$/.exec(field ?? '') ?? []
        return at && why[reason ?? ''] ? [[`${side} ${at}`, why[reason!]]] : []
      })
      setErrors(Object.fromEntries(misplaced))
      return misplaced.length > 0
    })
    if (saved) toasts.add({ id: 'saved', status: 'success', title: <LocaleTray.TraySaved /> })
  }

  return (
    <Form errors={errors} onFormSubmit={submit} busy={busy}>
      <Fieldset>
        <FieldsetLegend>
          <LocaleTray.Unit />
        </FieldsetLegend>
        <RadioGroup<Unit> value={unit} onValueChange={changeUnit}>
          <Radio value="Millimeters">
            <LocaleTray.Millimeters />
          </Radio>
          <Radio value="Inches">
            <LocaleTray.Inches />
          </Radio>
        </RadioGroup>
      </Fieldset>
      <Note>
        <LocaleTray.MeasuresNote />
      </Note>
      <div className={styles.pair}>
        <Length name="width" label={<LocaleTray.PaperWidth />} unit={unit} value={width} onChange={(next) => setTyped((before) => ({ ...before, width: next }))} />
        <Length name="height" label={<LocaleTray.PaperHeight />} unit={unit} value={height} onChange={(next) => setTyped((before) => ({ ...before, height: next }))} />
      </div>
      <Fieldset>
        <FieldsetLegend>
          <LocaleTray.Lies />
        </FieldsetLegend>
        <RadioGroup<Layout['lies']> value={lies} onValueChange={setLies}>
          <Radio value="Flat">
            <LocaleTray.LiesFlat />
          </Radio>
          <Radio value="Upright">
            <LocaleTray.LiesUpright />
          </Radio>
        </RadioGroup>
      </Fieldset>
      <Field name="count">
        <FieldLabel>
          <LocaleTray.CardCount />
        </FieldLabel>
        <NumberField value={cards.length} onValueChange={changeCount} min={1} max={MOST_CARDS} step={1} decrementLabel={<LocaleTray.Less />} incrementLabel={<LocaleTray.More />} />
      </Field>
      {cards.map(({ left, top }, at) => (
        <Fieldset key={at}>
          <FieldsetLegend>
            <LocaleTray.CardNumber number={at + 1} />
          </FieldsetLegend>
          <div className={styles.pair}>
            <Length name={`left ${at}`} label={<LocaleTray.FromLeft />} unit={unit} value={left} onChange={(next) => changeCard(at, { left: next })} />
            <Length name={`top ${at}`} label={<LocaleTray.FromTop />} unit={unit} value={top} onChange={(next) => changeCard(at, { top: next })} />
          </div>
        </Fieldset>
      ))}
      {error ? <Refused>{error}</Refused> : null}
      <FormActions>
        <Button type="submit" variant="solid" disabled={busy} aria-busy={busy || undefined}>
          {busy ? <Locale.Saving /> : <LocaleTray.SaveTray />}
        </Button>
      </FormActions>
    </Form>
  )
}
