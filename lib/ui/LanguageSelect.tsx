'use client'

import { Skeleton } from '@fairgarden/design/feedback/skeleton'
import { Field, FieldDescription, FieldLabel } from '@fairgarden/design/forms/field'
import { Select } from '@fairgarden/design/forms/select'
import type { ReactNode } from 'react'
import { LANGUAGES, type LanguageTag } from '@fairgarden/id/lib/languages'
import { Locale } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/_locales'

const OPTIONS = LANGUAGES.map(({ locale, name }) => ({ value: locale as LanguageTag, label: name }))

/** Every language by its own name, so whoever needs one can find it. */
export function LanguageSelect({
  value,
  onChange,
  disabled,
  description,
  cover = false,
}: {
  value: LanguageTag
  onChange: (locale: LanguageTag) => void
  disabled?: boolean
  description?: ReactNode
  /** Covers the choice, while it is not known which it is. */
  cover?: boolean
}) {
  const select = (
    <Select<LanguageTag>
      items={OPTIONS}
      value={value}
      onValueChange={(locale) => {
        if (locale) onChange(locale)
      }}
      disabled={disabled}
    />
  )
  return (
    <Field>
      <FieldLabel nativeLabel={false}>
        <Locale.Language />
      </FieldLabel>
      {cover ? <Skeleton>{select}</Skeleton> : select}
      {description ? <FieldDescription>{description}</FieldDescription> : null}
    </Field>
  )
}
