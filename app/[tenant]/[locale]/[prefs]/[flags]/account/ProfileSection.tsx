'use client'

import { createContext, use, useState, type ReactNode } from 'react'
import { useRouter } from 'next/navigation'
import { Alert } from '@fairgarden/design/feedback/alert'
import { Button } from '@fairgarden/design/actions/button'
import { Skeleton } from '@fairgarden/design/feedback/skeleton'
import { useToastManager } from '@fairgarden/design/feedback/toast'
import { Checkbox } from '@fairgarden/design/forms/checkbox'
import { Field, FieldDescription, FieldError, FieldLabel } from '@fairgarden/design/forms/field'
import { Fieldset, FieldsetLegend } from '@fairgarden/design/forms/fieldset'
import { Form, FormActions, FormRow } from '@fairgarden/design/forms/form'
import { Input } from '@fairgarden/design/forms/input'
import type { Account, Address } from '@fairgarden/id/lib/api/schemas'
import { ApiFailure, useApi, useMessageOf } from '@fairgarden/id/lib/client/api'
import { plainDigits } from '@fairgarden/id/lib/client/digits'
import { DEFAULT_LANGUAGE, type LanguageTag } from '@fairgarden/id/lib/languages'
import { useIndicators, useLocale, useSetLocale } from '@fairgarden/id/lib/link'
import { GenderField, useGender } from '@fairgarden/id/lib/ui/GenderField'
import { LanguageSelect } from '@fairgarden/id/lib/ui/LanguageSelect'
import { Loading } from '@fairgarden/id/lib/ui/Loading'
import { useText } from '@fairgarden/localization/locale'
import { Locale } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/_locales'
import { LocaleAccount } from './_locales'

/** Whether the form is there before its answers are: see `ProfileSkeleton`. */
const Waiting = createContext(false)

/**
 * What someone answered: covered, at its own size, until it is known. The
 * labels are known all along. `narrow` is for one that leaves some of its row
 * empty.
 */
function Answer({ narrow = false, children }: { narrow?: boolean; children: ReactNode }) {
  return use(Waiting) ? <Skeleton width={narrow ? 'fit-content' : undefined}>{children}</Skeleton> : children
}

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
        <Answer>
          <Input multiline rows={3} defaultValue={address?.streetAddress ?? ''} autoComplete={`${prefix === 'mailing' ? 'shipping' : 'home'} street-address`} />
        </Answer>
        <FieldError />
      </Field>
      <FormRow>
        <Field name={`${prefix}.locality`}>
          <FieldLabel marker={<Locale.Optional />}>
            <LocaleAccount.Locality />
          </FieldLabel>
          <Answer>
            <Input defaultValue={address?.locality ?? ''} autoComplete="address-level2" />
          </Answer>
          <FieldError />
        </Field>
        <Field name={`${prefix}.region`}>
          <FieldLabel marker={<Locale.Optional />}>
            <LocaleAccount.Region />
          </FieldLabel>
          <Answer>
            <Input defaultValue={address?.region ?? ''} autoComplete="address-level1" />
          </Answer>
          <FieldError />
        </Field>
      </FormRow>
      <FormRow>
        <Field name={`${prefix}.postalCode`}>
          <FieldLabel marker={<Locale.Optional />}>
            <LocaleAccount.PostalCode />
          </FieldLabel>
          <Answer narrow>
            <Input defaultValue={address?.postalCode ?? ''} autoComplete="postal-code" style={{ width: '12ch' }} />
          </Answer>
          <FieldError />
        </Field>
        <Field name={`${prefix}.country`}>
          <FieldLabel marker={<Locale.Optional />}>
            <LocaleAccount.Country />
          </FieldLabel>
          <Answer>
            <Input defaultValue={address?.country ?? ''} autoComplete="country-name" />
          </Answer>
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
  const waiting = use(Waiting)
  const [locale, setLocale] = useState<LanguageTag>(spec.locale ?? page)
  const gender = useGender(spec, { answered: !waiting })
  const [sameAsMailing, setSameAsMailing] = useState(
    Boolean(spec.residentialAddress) && sameAddress(spec.mailingAddress, spec.residentialAddress)
  )
  const [busy, setBusy] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [error, setError] = useState<string>()
  const toasts = useToastManager()

  const submit = async (values: Record<string, unknown>) => {
    setBusy(true)
    setError(undefined)
    setErrors({})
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
      // At the foot of the window, as the button is: the top of the form may be a screen away.
      toasts.add({ id: 'saved', status: 'success', title: <LocaleAccount.Saved /> })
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
      <Field name="displayName">
        <FieldLabel>
          <LocaleAccount.Name />
        </FieldLabel>
        <Answer>
          <Input defaultValue={spec.displayName ?? ''} autoComplete="name" />
        </Answer>
        <FieldError />
      </Field>
      <GenderField
        field={gender}
        onChange={() => setErrors(({ gender: _answered, pronouns: _changed, ...rest }) => rest)}
        cover={waiting}
      />
      <LanguageSelect
        value={locale}
        onChange={setLocale}
        description={<LocaleAccount.LanguageNote />}
        cover={waiting}
      />
      <Field name="phoneNumber">
        <FieldLabel marker={<Locale.Optional />}>
          <LocaleAccount.PhoneNumber />
        </FieldLabel>
        <Answer>
          <Input type="tel" dir="ltr" defaultValue={spec.phoneNumber ?? ''} autoComplete="tel" />
        </Answer>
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
        <Answer narrow>
          <Checkbox checked={sameAsMailing} onCheckedChange={(checked) => setSameAsMailing(checked === true)}>
            <LocaleAccount.SameAsMailing />
          </Checkbox>
        </Answer>
        {/* The answer to that says how much more there is, so nothing is drawn after it until it is known. */}
        {sameAsMailing || waiting ? null : <AddressFields prefix="residential" address={spec.residentialAddress} />}
      </Fieldset>
      {waiting ? null : (
        <FormActions>
          <Button type="submit" variant="solid" disabled={busy} aria-busy={busy || undefined}>
            {busy ? <Locale.Saving /> : <LocaleAccount.SaveDetails />}
          </Button>
        </FormActions>
      )}
    </Form>
  )
}

/** The form itself, with nobody's answers in it. */
export function ProfileSkeleton() {
  // This browser was told, for messages to agree with, and it says how long the form is: `other` asks for pronouns too.
  const gender = useIndicators().prefs.gender ?? null
  return (
    <Loading>
      <Waiting value={true}>
        <ProfileSection
          account={{
            apiVersion: 'id.fairgarden.org/v1alpha1',
            kind: 'Account',
            metadata: { name: 'me' },
            spec: {
              displayName: null,
              gender,
              pronouns: null,
              locale: null,
              phoneNumber: null,
              mailingAddress: null,
              residentialAddress: null,
            },
            status: { email: '', emailVerified: true },
          }}
          onSaved={() => undefined}
        />
      </Waiting>
    </Loading>
  )
}
