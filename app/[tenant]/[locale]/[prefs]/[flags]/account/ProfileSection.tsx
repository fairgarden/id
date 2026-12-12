'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Alert } from '@fairgarden/design/feedback/alert'
import { Button } from '@fairgarden/design/actions/button'
import { Checkbox } from '@fairgarden/design/forms/checkbox'
import { Field, FieldDescription, FieldError, FieldLabel } from '@fairgarden/design/forms/field'
import { Fieldset, FieldsetLegend } from '@fairgarden/design/forms/fieldset'
import { Form, FormActions, FormRow } from '@fairgarden/design/forms/form'
import { Input } from '@fairgarden/design/forms/input'
import type { Account, Address } from '@fairgarden/id/lib/api/schemas'
import { ApiFailure, useApi, useMessageOf } from '@fairgarden/id/lib/client/api'
import { plainDigits } from '@fairgarden/id/lib/client/digits'
import { DEFAULT_LANGUAGE, type LanguageTag } from '@fairgarden/id/lib/languages'
import { useLocale, useSetLocale } from '@fairgarden/id/lib/link'
import { GenderField, useGender } from '@fairgarden/id/lib/ui/GenderField'
import { LanguageSelect } from '@fairgarden/id/lib/ui/LanguageSelect'
import { useText } from '@fairgarden/localization/locale'
import { Locale } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/_locales'
import { LocaleAccount } from './_locales'

const ADDRESS_PARTS = ['streetAddress', 'locality', 'region', 'postalCode', 'country'] as const

const sameAddress = (a: Address | null, b: Address | null) =>
  ADDRESS_PARTS.every((part) => (a?.[part] ?? '') === (b?.[part] ?? ''))

/** Read an address's parts back out of the form, or null when it is empty. */
const addressFrom = (values: Record<string, unknown>, prefix: string): Address | null => {
  const address: Address = {}
  for (const part of ADDRESS_PARTS) {
    const value = String(values[`${prefix}.${part}`] ?? '').trim()
    if (value) address[part] = value
  }
  return Object.keys(address).length > 0 ? address : null
}

/** Every part, so a merge patch clears the parts left empty. */
const addressPatch = (address: Address | null) =>
  address ? Object.fromEntries(ADDRESS_PARTS.map((part) => [part, address[part] ?? null])) : null

/** `spec.mailingAddress.locality` -> `mailing.locality`, the form's names. */
const formField = (field: string) =>
  field
    .replace(/^spec\./, '')
    .replace(/^mailingAddress/, 'mailing')
    .replace(/^residentialAddress/, 'residential')

function AddressFields({ prefix, address }: { prefix: string; address: Address | null }) {
  return (
    <>
      <Field name={`${prefix}.streetAddress`}>
        <FieldLabel marker={<Locale.Optional />}>
          <LocaleAccount.StreetAddress />
        </FieldLabel>
        <Input multiline rows={3} defaultValue={address?.streetAddress ?? ''} autoComplete={`${prefix === 'mailing' ? 'shipping' : 'home'} street-address`} />
        <FieldError />
      </Field>
      <FormRow>
        <Field name={`${prefix}.locality`}>
          <FieldLabel marker={<Locale.Optional />}>
            <LocaleAccount.Locality />
          </FieldLabel>
          <Input defaultValue={address?.locality ?? ''} autoComplete="address-level2" />
          <FieldError />
        </Field>
        <Field name={`${prefix}.region`}>
          <FieldLabel marker={<Locale.Optional />}>
            <LocaleAccount.Region />
          </FieldLabel>
          <Input defaultValue={address?.region ?? ''} autoComplete="address-level1" />
          <FieldError />
        </Field>
      </FormRow>
      <FormRow>
        <Field name={`${prefix}.postalCode`}>
          <FieldLabel marker={<Locale.Optional />}>
            <LocaleAccount.PostalCode />
          </FieldLabel>
          <Input defaultValue={address?.postalCode ?? ''} autoComplete="postal-code" style={{ width: '12ch' }} />
          <FieldError />
        </Field>
        <Field name={`${prefix}.country`}>
          <FieldLabel marker={<Locale.Optional />}>
            <LocaleAccount.Country />
          </FieldLabel>
          <Input defaultValue={address?.country ?? ''} autoComplete="country-name" />
          <FieldError />
        </Field>
      </FormRow>
    </>
  )
}

/**
 * Name, gender, language, phone number and addresses. Only a service the person agreed to
 * share them with ever sees them.
 */
export function ProfileSection({
  account,
  onSaved,
}: {
  account: Account
  onSaved: (account: Account) => void
}) {
  const call = useApi()
  const messageOf = useMessageOf()
  const checkThis = useText(LocaleAccount.CheckThis)
  const page = useLocale()
  const setPageLocale = useSetLocale()
  const router = useRouter()
  const { spec } = account
  const [locale, setLocale] = useState<LanguageTag>(spec.locale ?? page)
  const gender = useGender(spec, { answered: true })
  const [sameAsMailing, setSameAsMailing] = useState(
    Boolean(spec.residentialAddress) && sameAddress(spec.mailingAddress, spec.residentialAddress)
  )
  const [busy, setBusy] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [error, setError] = useState<string>()
  const [saved, setSaved] = useState(false)

  const submit = async (values: Record<string, unknown>) => {
    setBusy(true)
    setError(undefined)
    setErrors({})
    setSaved(false)
    if (Object.keys(gender.errors).length > 0) {
      setErrors(gender.errors)
      setBusy(false)
      return
    }
    const mailingAddress = addressFrom(values, 'mailing')
    const residentialAddress = sameAsMailing ? mailingAddress : addressFrom(values, 'residential')
    try {
      const updated = await call<Account>('accounts/me', {
        method: 'PATCH',
        merge: true,
        body: {
          // Refused if the account changed in another tab since this loaded.
          metadata: { resourceVersion: account.metadata.resourceVersion },
          spec: {
            displayName: String(values.displayName ?? '').trim() || null,
            ...gender.answer,
            locale,
            phoneNumber: plainDigits(String(values.phoneNumber ?? '')).trim() || null,
            mailingAddress: addressPatch(mailingAddress),
            residentialAddress: addressPatch(residentialAddress),
          },
        },
      })
      onSaved(updated)
      setSaved(true)
      // The answer brought the cookies; this page is the one thing still in
      // the old language, or agreeing with the old gender.
      if (locale !== page) setPageLocale(locale)
      else router.refresh()
    } catch (failure) {
      if (failure instanceof ApiFailure && failure.status.details?.causes?.length) {
        setErrors(
          Object.fromEntries(
            failure.status.details.causes.map((cause) => [
              formField(cause.field ?? ''),
              (page === DEFAULT_LANGUAGE ? cause.message : undefined) ?? checkThis,
            ])
          )
        )
      }
      setError(messageOf(failure))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Form errors={errors} onFormSubmit={submit} busy={busy}>
      {error ? (
        <Alert status="danger" statusLabel={<Locale.StatusError />} title={<Locale.SaveFailed />}>
          {error}
        </Alert>
      ) : null}
      {saved ? (
        // The word beside the glyph says it.
        <Alert status="success" statusLabel={null}>
          <LocaleAccount.Saved />
        </Alert>
      ) : null}
      <Field name="displayName">
        <FieldLabel>
          <LocaleAccount.Name />
        </FieldLabel>
        <Input defaultValue={spec.displayName ?? ''} autoComplete="name" />
        <FieldError />
      </Field>
      <GenderField
        field={gender}
        onChange={() => setErrors(({ gender: _answered, pronouns: _changed, ...rest }) => rest)}
      />
      <LanguageSelect value={locale} onChange={setLocale} description={<LocaleAccount.LanguageNote />} />
      <Field name="phoneNumber">
        <FieldLabel marker={<Locale.Optional />}>
          <LocaleAccount.PhoneNumber />
        </FieldLabel>
        <Input type="tel" dir="ltr" defaultValue={spec.phoneNumber ?? ''} autoComplete="tel" />
        <FieldDescription>
          <LocaleAccount.PhoneNumberNote />
        </FieldDescription>
        <FieldError />
      </Field>
      <Fieldset>
        <FieldsetLegend>
          <LocaleAccount.MailingAddress />
        </FieldsetLegend>
        <AddressFields prefix="mailing" address={spec.mailingAddress} />
      </Fieldset>
      <Fieldset>
        <FieldsetLegend>
          <LocaleAccount.ResidentialAddress />
        </FieldsetLegend>
        <Checkbox checked={sameAsMailing} onCheckedChange={(checked) => setSameAsMailing(checked === true)}>
          <LocaleAccount.SameAsMailing />
        </Checkbox>
        {sameAsMailing ? null : <AddressFields prefix="residential" address={spec.residentialAddress} />}
      </Fieldset>
      <FormActions>
        <Button type="submit" variant="solid" disabled={busy} aria-busy={busy || undefined}>
          {busy ? <Locale.Saving /> : <LocaleAccount.SaveDetails />}
        </Button>
      </FormActions>
    </Form>
  )
}
