'use client'

import { Link as TextLink } from '@fairgarden/design/actions/link'
import { Field, FieldError, FieldLabel } from '@fairgarden/design/forms/field'
import { Fieldset, FieldsetLegend } from '@fairgarden/design/forms/fieldset'
import { Radio } from '@fairgarden/design/forms/radio'
import { RadioGroup } from '@fairgarden/design/forms/radio-group'
import { Select } from '@fairgarden/design/forms/select'
import type { TagOn } from '@fairgarden/id/lib/api/schemas'
import type { Chosen } from '@fairgarden/id/lib/client/making'
import { Link } from '@fairgarden/id/lib/link'
import type { TagSize } from '@fairgarden/id/lib/tag/size'
import { OWN_TRAY, TRAY_NAMES } from '@fairgarden/id/lib/tag/trays'
import { LocaleTags } from './_locales'
import styles from './tags.module.css'
import { useTrayNames } from './trays'

/** As it was chosen the last time; the tray that comes first, before there was one. */
export const chosenFrom = (on: TagOn | undefined): Chosen => ({
  kind: on?.kind ?? 'Tray',
  tray: on?.kind === 'Tray' ? on.tray : TRAY_NAMES[0],
  size: on && 'size' in on ? on.size : 'Card',
})

export const toOn = ({ kind, tray, size }: Chosen): TagOn => (kind === 'Tray' ? { kind, tray } : kind === 'Pictures' ? { kind } : { kind, size })

/** What the tags are printed on: cards in a tray, cards in some other way, or paper. */
export function On({ chosen, onChange }: { chosen: Chosen; onChange: (change: Partial<Chosen>) => void }) {
  const names = useTrayNames()
  const { kind, tray, size } = chosen
  return (
    <>
      <Fieldset>
        <FieldsetLegend>
          <LocaleTags.OnWhat />
        </FieldsetLegend>
        <RadioGroup<TagOn['kind']> value={kind} onValueChange={(next) => onChange({ kind: next })}>
          <Radio value="Tray" description={<LocaleTags.OnTrayNote />}>
            <LocaleTags.OnTray />
          </Radio>
          <Radio value="Pictures" description={<LocaleTags.OnPicturesNote />}>
            <LocaleTags.OnPictures />
          </Radio>
          <Radio value="Fold" description={<LocaleTags.OnFoldNote />}>
            <LocaleTags.OnFold />
          </Radio>
          <Radio value="Sheets" description={<LocaleTags.OnSheetsNote />}>
            <LocaleTags.OnSheets />
          </Radio>
        </RadioGroup>
      </Fieldset>
      {kind === 'Tray' ? (
        <div className={styles.group}>
          <Field name="tray">
            <FieldLabel>
              <LocaleTags.Tray />
            </FieldLabel>
            <Select value={tray} onValueChange={(next) => next && onChange({ tray: next })} items={[...TRAY_NAMES, OWN_TRAY].map((name) => ({ value: name, label: names[name] }))} />
            <FieldError />
          </Field>
          <div>
            <TextLink render={<Link href={`/tags/trays/${tray}`} />}>
              <LocaleTags.SetUpTray />
            </TextLink>
          </div>
        </div>
      ) : null}
      {kind === 'Fold' || kind === 'Sheets' ? (
        <Fieldset>
          <FieldsetLegend>
            <LocaleTags.Size />
          </FieldsetLegend>
          <RadioGroup<TagSize> value={size} onValueChange={(next) => onChange({ size: next })}>
            <Radio value="Card">
              <LocaleTags.SizeCard />
            </Radio>
            <Radio value="Neck">
              <LocaleTags.SizeNeck />
            </Radio>
          </RadioGroup>
        </Fieldset>
      ) : null}
    </>
  )
}
