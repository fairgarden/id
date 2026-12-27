'use client'

import { Button } from '@fairgarden/design/actions/button'
import { Field, FieldLabel } from '@fairgarden/design/forms/field'
import { Fieldset, FieldsetLegend } from '@fairgarden/design/forms/fieldset'
import { Input } from '@fairgarden/design/forms/input'
import type { NameTagTray } from '@fairgarden/id/lib/api/schemas'
import { useHref } from '@fairgarden/id/lib/link'
import { INSIDE, MOST_LINES } from '@fairgarden/id/lib/tag/check'
import { Note, Stack } from '@fairgarden/id/lib/ui/Page'
import styles from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/tags/tags.module.css'
import { LocaleTagsTrays as LocaleTray } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/tags/trays/[tray]/_locales'
import { OnEachSide, SIDE_NAMES } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/tags/trays/[tray]/Position'

/** The same four boxes as on the tray's own page, in a form that the browser sends by itself, for the tray's page, `at`: see `count-form.ts`. */
export function CountForm({ tray: { metadata }, at }: { tray: NameTagTray; at: string }) {
  const toHref = useHref()
  return (
    <form method="post" action={toHref(`${at}/count`)} className={styles.counts}>
      <input type="hidden" name="version" value={metadata.resourceVersion ?? ''} />
      <Stack>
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
                <Input type="number" required min={0} max={MOST_LINES} step={1} defaultValue={INSIDE} />
              </Field>
            )}
          </OnEachSide>
        </Fieldset>
        <Stack row>
          <Button type="submit" variant="solid">
            <LocaleTray.CorrectPosition />
          </Button>
          <Button type="submit" name="as-it-is" value="yes" formNoValidate>
            <LocaleTray.RightAsItIs />
          </Button>
        </Stack>
      </Stack>
    </form>
  )
}
