'use client'

import { createContext, use, type Dispatch, type ReactNode, type SetStateAction } from 'react'
import { Skeleton } from '@fairgarden/design/feedback/skeleton'
import { Field, FieldError, FieldLabel } from '@fairgarden/design/forms/field'
import { FormRow } from '@fairgarden/design/forms/form'
import { Input } from '@fairgarden/design/forms/input'
import type { Address } from '@fairgarden/id/lib/api/schemas'
import { Whole } from '@fairgarden/id/lib/ui/Standing'
import { Locale } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/_locales'

/** Whether the form is there before its answers are: see `ProfileSkeleton`. */
export const Waiting = createContext(false)

/**
 * What someone answered: covered, at its own size, until it is known. The
 * labels are known all along. `narrow` is for one that leaves some of its row
 * empty.
 */
export function Answer({ narrow = false, children }: { narrow?: boolean; children: ReactNode }) {
  return use(Waiting) ? <Skeleton width={narrow ? 'fit-content' : undefined}>{children}</Skeleton> : children
}

export const ADDRESS_PARTS = ['streetAddress', 'locality', 'region', 'postalCode', 'country'] as const

/** An address as it is kept, of what somebody typed: null when it is empty. */
export const tidy = (typed: Address): Address | null => {
  const address: Address = {}
  for (const part of ADDRESS_PARTS) {
    const value = (typed[part] ?? '').trim()
    if (value) address[part] = value
  }
  return Object.keys(address).length > 0 ? address : null
}

export const sameAddress = (a: Address | null, b: Address | null): boolean => ADDRESS_PARTS.every((part) => (a?.[part] ?? '') === (b?.[part] ?? ''))

/**
 * The parts of an address, whose page keeps what is typed in them. One that is
 * locked is read, and not typed in: what they would have it be is asked for
 * apart.
 */
export function AddressFields({
  prefix,
  address,
  onChange,
  readOnly,
}: {
  prefix: string
  address: Address
  /** Given how to change it: a browser that fills in all of them does so at once. */
  onChange?: Dispatch<SetStateAction<Address>>
  readOnly?: boolean
}) {
  const part = (name: (typeof ADDRESS_PARTS)[number]) => ({
    readOnly,
    value: address[name] ?? '',
    onValueChange: (typed: string) => onChange?.((before) => ({ ...before, [name]: typed })),
  })
  const whole = (name: (typeof ADDRESS_PARTS)[number]) => (readOnly ? <Whole half>{address[name] ?? ''}</Whole> : null)
  return (
    <>
      <Field name={`${prefix}.streetAddress`}>
        <FieldLabel marker={<Locale.Optional />}>
          <Locale.StreetAddress />
        </FieldLabel>
        <Answer>
          <Input multiline rows={3} {...part('streetAddress')} autoComplete={`${prefix === 'mailing' ? 'shipping' : 'home'} street-address`} />
        </Answer>
        <FieldError />
      </Field>
      <FormRow>
        <Field name={`${prefix}.locality`}>
          <FieldLabel marker={<Locale.Optional />}>
            <Locale.Locality />
          </FieldLabel>
          <Answer>
            <Input {...part('locality')} autoComplete="address-level2" />
          </Answer>
          {whole('locality')}
          <FieldError />
        </Field>
        <Field name={`${prefix}.region`}>
          <FieldLabel marker={<Locale.Optional />}>
            <Locale.Region />
          </FieldLabel>
          <Answer>
            <Input {...part('region')} autoComplete="address-level1" />
          </Answer>
          {whole('region')}
          <FieldError />
        </Field>
      </FormRow>
      <FormRow>
        <Field name={`${prefix}.postalCode`}>
          <FieldLabel marker={<Locale.Optional />}>
            <Locale.PostalCode />
          </FieldLabel>
          <Answer narrow>
            <Input {...part('postalCode')} autoComplete="postal-code" style={{ width: '12ch' }} />
          </Answer>
          <FieldError />
        </Field>
        <Field name={`${prefix}.country`}>
          <FieldLabel marker={<Locale.Optional />}>
            <Locale.Country />
          </FieldLabel>
          <Answer>
            <Input {...part('country')} autoComplete="country-name" />
          </Answer>
          {whole('country')}
          <FieldError />
        </Field>
      </FormRow>
    </>
  )
}
