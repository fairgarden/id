'use client'

import { useState, type KeyboardEvent } from 'react'
import { Skeleton } from '@fairgarden/design/feedback/skeleton'
import { Autocomplete } from '@fairgarden/design/forms/autocomplete'
import { Field, FieldDescription, FieldError, FieldLabel } from '@fairgarden/design/forms/field'
import { Fieldset, FieldsetLegend } from '@fairgarden/design/forms/fieldset'
import { Radio } from '@fairgarden/design/forms/radio'
import { RadioGroup } from '@fairgarden/design/forms/radio-group'
import { Popover, PopoverArrow, PopoverDescription, PopoverPopup, PopoverTrigger } from '@fairgarden/design/overlays/popover'
import { useText } from '@fairgarden/localization/locale'
import { PRONOUN_SET, PRONOUN_SUGGESTIONS, THEY, tidyPronouns, type Gender } from '@fairgarden/id/lib/gender'
import { Locale } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/_locales'
import styles from './gender.module.css'

const UNSHARED = 'unshared'
const ERROR_ID = 'gender-error'
const SUGGESTIONS = PRONOUN_SUGGESTIONS.map((value) => ({ value }))

/**
 * What a gender field holds, from what the account has. `answered` is whether
 * they were asked before: an account keeps no gender for someone who said they
 * prefer not to share it, and for someone who was never asked.
 */
export const useGender = (
  initial: { gender: Gender | null; pronouns: string | null } | null | undefined,
  { answered }: { answered: boolean }
) => {
  const [chosen, setChosen] = useState<Gender | typeof UNSHARED | undefined>(
    initial?.gender ?? (answered ? UNSHARED : undefined)
  )
  // What goes with `other` until they say, and what they said, kept while
  // they look at the other options.
  const [typed, setTyped] = useState(initial?.pronouns ?? THEY)
  const missing = useText(Locale.GenderMissing)
  const invalid = useText(Locale.PronounsInvalid)

  const gender = !chosen || chosen === UNSHARED ? null : chosen
  const pronouns = gender === 'other' && typed.trim() ? tidyPronouns(typed) : null
  return {
    chosen,
    setChosen,
    typed,
    setTyped,
    /** Of an account that is another by now. */
    set: (now: { gender: Gender | null; pronouns: string | null }) => {
      setChosen(now.gender ?? UNSHARED)
      setTyped(now.pronouns ?? THEY)
    },
    /** As the account keeps them. */
    answer: { gender, pronouns },
    /** For a form's errors: `gender` until they choose, and `pronouns` when they are not a set. */
    errors: {
      ...(chosen ? {} : { gender: missing }),
      ...(pronouns && !PRONOUN_SET.test(pronouns) ? { pronouns: invalid } : {}),
    } as Record<string, string>,
  }
}

const keepArrows = (event: KeyboardEvent) => {
  if (/^(Arrow|Home$|End$)/.test(event.key)) event.stopPropagation()
}

/**
 * Male, female, other, or that they prefer not to share it. None is chosen
 * for them, so an answer is only ever one someone gave. Other goes on to ask
 * for pronouns, which the first two have already.
 *
 * Why it is asked is a press away, rather than a hover, which a phone does
 * not have. A form shows its errors for `gender` and `pronouns` here.
 */
export function GenderField({
  field: { chosen, setChosen, typed, setTyped },
  onChange,
  cover = false,
}: {
  field: ReturnType<typeof useGender>
  /** Something changed, so what was wrong with it may not be any more. */
  onChange?: () => void
  /**
   * Covers the pronouns, while they are not known: which of the answers it is
   * the browser was told, but never those.
   */
  cover?: boolean
}) {
  const label = useText(Locale.Gender)
  const none = useText(Locale.PronounsNone)
  const pronouns = (
    <Autocomplete
      items={SUGGESTIONS}
      // One from the list is a choice made, not a search for another: show
      // them all. What they type themselves narrows it.
      filter={PRONOUN_SUGGESTIONS.includes(typed) ? null : undefined}
      value={typed}
      onValueChange={(value) => {
        setTyped(value)
        onChange?.()
      }}
      openOnInputClick
      showTrigger
      triggerLabel={<Locale.PronounsShow />}
      clearLabel={<Locale.PronounsClear />}
      emptyText={none}
    />
  )
  return (
    <Fieldset>
      <div className={styles.legend}>
        <FieldsetLegend>
          <Locale.Gender />
        </FieldsetLegend>
        <Popover>
          <PopoverTrigger variant="text" size="sm" iconOnly icon="help">
            <Locale.GenderWhy />
          </PopoverTrigger>
          <PopoverPopup>
            <PopoverArrow />
            <PopoverDescription>
              <Locale.GenderWhyNote />
            </PopoverDescription>
          </PopoverPopup>
        </Popover>
      </div>
      {/* Outside the Field: in one, every option would be named after the first. */}
      <RadioGroup<Gender | typeof UNSHARED>
        aria-label={label}
        aria-describedby={ERROR_ID}
        // Null, not undefined, while nothing is chosen: it is controlled all along.
        value={(chosen ?? null) as Gender}
        onValueChange={(next) => {
          setChosen(next)
          onChange?.()
        }}
      >
        <Radio value="male">
          <Locale.GenderMale />
        </Radio>
        <Radio value="female">
          <Locale.GenderFemale />
        </Radio>
        <Radio value="other">
          <Locale.GenderOther />
        </Radio>
        {chosen === 'other' ? (
          // Where it was asked for, between the options. The arrow keys move
          // among those, and in here are the list's and the text's own.
          <div className={styles.pronouns} onKeyDown={keepArrows}>
            <Field name="pronouns">
              <FieldLabel marker={<Locale.Optional />}>
                <Locale.Pronouns />
              </FieldLabel>
              {/* English, so left to right whatever the page is. */}
              <div dir="ltr">
                {cover ? <Skeleton>{pronouns}</Skeleton> : pronouns}
              </div>
              <FieldDescription>
                <Locale.PronounsNote />
              </FieldDescription>
              <FieldError />
            </Field>
          </div>
        ) : null}
        <Radio value={UNSHARED}>
          <Locale.GenderUnshared />
        </Radio>
      </RadioGroup>
      <Field name="gender">
        <FieldError id={ERROR_ID} />
      </Field>
    </Fieldset>
  )
}
