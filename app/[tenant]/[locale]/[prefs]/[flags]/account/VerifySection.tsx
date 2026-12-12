'use client'

import { useState } from 'react'
import { Alert } from '@fairgarden/design/feedback/alert'
import { Button } from '@fairgarden/design/actions/button'
import { Field, FieldError, FieldLabel } from '@fairgarden/design/forms/field'
import { Form } from '@fairgarden/design/forms/form'
import { Input } from '@fairgarden/design/forms/input'
import type { Account, EmailChallenge } from '@fairgarden/id/lib/api/schemas'
import { ApiFailure, useApi, useMessageOf } from '@fairgarden/id/lib/client/api'
import { Stack } from '@fairgarden/id/lib/ui/Panel'
import { Locale } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/_locales'
import { LocaleAccount } from './_locales'

/**
 * What is left to do for someone who started without proving their email
 * address: open the link they were sent, have another, or put right an
 * address they mistyped.
 */
export function VerifySection({
  account,
  onChanged,
}: {
  account: Account
  onChanged: (account: Account) => void
}) {
  const call = useApi()
  const messageOf = useMessageOf()
  const [busy, setBusy] = useState(false)
  const [changing, setChanging] = useState(false)
  const [sentTo, setSentTo] = useState<string>()
  const [error, setError] = useState<string>()
  const [errors, setErrors] = useState<Record<string, string>>({})

  const send = async (email?: string) => {
    setBusy(true)
    setError(undefined)
    setErrors({})
    setSentTo(undefined)
    try {
      const challenge = await call<EmailChallenge>('accounts/me/emailchallenge', {
        method: 'POST',
        body: { spec: email ? { email } : {} },
      })
      setSentTo(challenge.spec.email)
      setChanging(false)
    } catch (failure) {
      if (email && failure instanceof ApiFailure && failure.field('spec.email')) {
        setErrors({ email: messageOf(failure) })
      } else setError(messageOf(failure))
    } finally {
      // However it went: the address may have changed and only the email failed.
      if (email) await call<Account>('accounts/me').then(onChanged, () => undefined)
      setBusy(false)
    }
  }

  return (
    <>
      <Alert status="warning" statusLabel={<LocaleAccount.StatusWarning />} title={<LocaleAccount.VerifyTitle />}>
        <LocaleAccount.VerifyNote email={account.status.email} />
      </Alert>
      {error ? (
        <Alert status="danger" statusLabel={<Locale.StatusError />} title={<LocaleAccount.VerifyFailed />}>
          {error}
        </Alert>
      ) : null}
      {sentTo ? (
        // The first word beside the glyph says it.
        <Alert status="success" statusLabel={null}>
          <LocaleAccount.VerifySent email={sentTo} />
        </Alert>
      ) : null}
      {changing ? (
        <Form errors={errors} onFormSubmit={(values) => send(String(values.email ?? '').trim())} busy={busy}>
          <Field name="email">
            <FieldLabel>
              <LocaleAccount.EmailAddress />
            </FieldLabel>
            <Input type="email" dir="ltr" defaultValue={account.status.email} autoComplete="email" autoFocus required />
            <FieldError />
          </Field>
          <Stack row>
            <Button type="submit" variant="solid" disabled={busy} aria-busy={busy || undefined}>
              <LocaleAccount.SendLink />
            </Button>
            <Button variant="text" onClick={() => setChanging(false)} disabled={busy}>
              <Locale.Cancel />
            </Button>
          </Stack>
        </Form>
      ) : (
        <Stack row>
          <Button onClick={() => send()} disabled={busy} aria-busy={busy || undefined}>
            <LocaleAccount.VerifyAgain />
          </Button>
          <Button variant="text" onClick={() => setChanging(true)} disabled={busy}>
            <LocaleAccount.VerifyChange />
          </Button>
        </Stack>
      )}
    </>
  )
}
