'use client'

import { useEffect, useRef, type ComponentProps, type ReactNode, type Ref } from 'react'
import { Button } from '@fairgarden/design/actions/button'
import { Field, FieldDescription, FieldError, FieldLabel } from '@fairgarden/design/forms/field'
import { Form } from '@fairgarden/design/forms/form'
import { Input } from '@fairgarden/design/forms/input'
import type from '@fairgarden/design/utils/type.module.css'
import { Stack } from '@fairgarden/id/lib/ui/Page'
import { Locale } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/_locales'
import styles from './consent.module.css'

export interface Typing {
  /** Asked of what they typed, over the button they pressed. */
  question?: ReactNode
  typed: string
  onType: (value: string) => void
  /** Keep it now, before going on. */
  onKeep: () => void
  /** What is wrong with it: another object each time it is, to the same words again. */
  error: { message: string } | undefined
  /** It is on its way. */
  saving: boolean
  /** That is, or everything is. */
  disabled: boolean
}

/** Something their account does not have, given under the box it matters to and kept on the account. */
export function KeptField({
  name,
  note,
  noted,
  label,
  description,
  action,
  question,
  typed,
  onType,
  onKeep,
  error,
  saving,
  disabled,
  ...input
}: Typing & { name: string; note?: ReactNode; noted?: Ref<HTMLParagraphElement>; label: ReactNode; description: ReactNode; action: ReactNode } & Pick<ComponentProps<typeof Input>, 'type' | 'dir' | 'autoComplete'>) {
  const field = useRef<HTMLInputElement>(null)
  // To what is wrong with it, whichever button said to keep it.
  useEffect(() => {
    if (error) field.current?.focus()
  }, [error])
  return (
    <div className={`${styles.under} ${styles.kept}`}>
      {note ? (
        <p ref={noted} tabIndex={-1} className={type.typeSmall}>
          {note}
        </p>
      ) : null}
      <Form errors={error ? { [name]: error.message } : {}} onFormSubmit={onKeep} busy={disabled}>
        <Field name={name}>
          <FieldLabel>{label}</FieldLabel>
          <Input {...input} ref={field} value={typed} onValueChange={onType} />
          <FieldDescription>{description}</FieldDescription>
          <FieldError />
        </Field>
        {question}
        <Stack row>
          <Button type="submit" disabled={disabled} aria-busy={saving || undefined}>
            {saving ? <Locale.Saving /> : action}
          </Button>
        </Stack>
      </Form>
    </div>
  )
}
