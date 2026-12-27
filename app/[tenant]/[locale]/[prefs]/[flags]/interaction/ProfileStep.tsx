'use client'

import { useState } from 'react'
import { Alert } from '@fairgarden/design/feedback/alert'
import { Button } from '@fairgarden/design/actions/button'
import { Field, FieldDescription, FieldError, FieldLabel } from '@fairgarden/design/forms/field'
import { Form, FormActions } from '@fairgarden/design/forms/form'
import { Input } from '@fairgarden/design/forms/input'
import type { Account, Interaction } from '@fairgarden/id/lib/api/schemas'
import { ApiFailure, useApi, useMessageOf } from '@fairgarden/id/lib/client/api'
import { aboutLegalNameToo, useNameCheck } from '@fairgarden/id/lib/client/preferred-name'
import { nameFrom } from '@fairgarden/id/lib/display-name'
import { DEFAULT_LANGUAGE } from '@fairgarden/id/lib/languages'
import { useLocale } from '@fairgarden/id/lib/link'
import { GenderField, useGender } from '@fairgarden/id/lib/ui/GenderField'
import { NameQuestion } from '@fairgarden/id/lib/ui/NameQuestion'
import { Note, Page } from '@fairgarden/id/lib/ui/Page'
import { useText } from '@fairgarden/localization/locale'
import { Locale } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/_locales'
import { LocaleInteraction } from './_locales'

/** A new account's legal name, the one thing needed of everyone, and what they prefer to be called and how to address them, if they say. */
export function ProfileStep({
  interaction,
  path,
  onSaved,
}: {
  interaction: Interaction
  path: (sub?: string) => string
  onSaved: () => Promise<void>
}) {
  const call = useApi()
  const messageOf = useMessageOf()
  const nameMissing = useText(Locale.LegalNameMissing)
  const unclear = useText(Locale.ErrorInvalid)
  const page = useLocale()
  const action = useText(LocaleInteraction.Continue)
  const check = useNameCheck()
  const account = interaction.status.account
  const gender = useGender(account, { answered: Boolean(account?.legalName) })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string>()
  const [errors, setErrors] = useState<Record<string, string>>({})

  const submit = async (values: Record<string, unknown>) => {
    setError(undefined)
    setErrors({})
    const legalName = nameFrom(values.legalName)
    const typed = String(values.preferredName ?? '')
    const kept = account?.preferredName
    const [legalWrong, preferredWrong] = [legalName ? check.legalFault(legalName) : nameMissing, check.faultOf(typed, { legalName, kept })]
    const wrong = {
      ...(legalWrong ? { legalName: legalWrong } : {}),
      ...(preferredWrong ? { preferredName: preferredWrong } : {}),
      ...gender.errors,
    }
    if (Object.keys(wrong).length > 0) {
      check.forget()
      return setErrors(wrong)
    }
    if (check.asksOf(typed, { kept, action })) return
    setBusy(true)
    try {
      await call<Account>(path('account'), {
        method: 'PATCH',
        merge: true,
        body: { spec: { legalName, preferredName: nameFrom(typed), ...gender.answer } },
      })
      await onSaved()
    } catch (failure) {
      // To the field it is about, where the API says which.
      const causes = failure instanceof ApiFailure ? (failure.status.details?.causes ?? []) : []
      setErrors(Object.fromEntries(causes.map(({ field, message }) => [field?.replace(/^spec\./, '') ?? '', page === DEFAULT_LANGUAGE ? (message ?? unclear) : unclear])))
      setError(messageOf(failure))
      setBusy(false)
    }
  }

  return (
    <Page
      title={<LocaleInteraction.ProfileTitle />}
      lede={<LocaleInteraction.ProfileLede />}
    >
      {error ? (
        <Alert status="danger" statusLabel={<Locale.StatusError />} title={<Locale.SaveFailed />}>
          {error}
        </Alert>
      ) : null}
      <Form errors={errors} onFormSubmit={submit} busy={busy}>
        <Field name="legalName">
          <FieldLabel>
            <Locale.LegalName />
          </FieldLabel>
          <Input defaultValue={account?.legalName ?? ''} onValueChange={() => setErrors(aboutLegalNameToo)} autoComplete="name" autoFocus aria-required />
          <FieldDescription>
            <Locale.LegalNameNote />
          </FieldDescription>
          <FieldError />
        </Field>
        <Field name="preferredName">
          <FieldLabel marker={<Locale.Optional />}>
            <Locale.PreferredName />
          </FieldLabel>
          <Input defaultValue={account?.preferredName ?? ''} onValueChange={check.forget} autoComplete="nickname" />
          <FieldDescription>
            <Locale.PreferredNameNote />
          </FieldDescription>
          <FieldError />
        </Field>
        <GenderField
          field={gender}
          onChange={() => setErrors(({ gender: _answered, pronouns: _changed, ...rest }) => rest)}
        />
        <NameQuestion asked={check.asked} />
        <FormActions>
          <Button type="submit" variant="solid" size="lg" disabled={busy}>
            {busy ? <Locale.Saving /> : <LocaleInteraction.Continue />}
          </Button>
        </FormActions>
      </Form>
      <Note>
        <LocaleInteraction.ProfileNote />
      </Note>
    </Page>
  )
}
