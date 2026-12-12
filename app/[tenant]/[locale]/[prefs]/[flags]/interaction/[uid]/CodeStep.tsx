'use client'

import { useEffect, useState, type ReactNode } from 'react'
import { Alert } from '@fairgarden/design/feedback/alert'
import { Button } from '@fairgarden/design/actions/button'
import { Field, FieldDescription, FieldError, FieldLabel } from '@fairgarden/design/forms/field'
import { Form, FormActions } from '@fairgarden/design/forms/form'
import { Input } from '@fairgarden/design/forms/input'
import type { EmailChallenge, Interaction } from '@fairgarden/id/lib/api/schemas'
import { ApiFailure, useApi, useMessageOf } from '@fairgarden/id/lib/client/api'
import { plainDigits } from '@fairgarden/id/lib/client/digits'
import { pickedIn } from '@fairgarden/id/lib/client/language'
import { Note, Panel, Stack } from '@fairgarden/id/lib/ui/Panel'
import { useText } from '@fairgarden/localization/locale'
import { Locale } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/_locales'
import { LocaleInteraction } from './_locales'

/** The email went out: type its code here, or open its link in this browser. */
export function CodeStep({
  interaction,
  path,
  resendAfter,
  onSent,
  onSignedIn,
  onChangeEmail,
  notice,
}: {
  interaction: Interaction
  path: (sub?: string) => string
  /** When another can be sent, where one was sent from this page. */
  resendAfter?: string
  onSent: (challenge: EmailChallenge) => void
  onSignedIn: (interaction: Interaction) => void
  onChangeEmail: () => void
  notice?: ReactNode
}) {
  const call = useApi()
  const messageOf = useMessageOf()
  const malformed = useText(LocaleInteraction.CodeMalformed)
  const challenge = interaction.status.emailChallenge!
  const [busy, setBusy] = useState<'code' | 'resend'>()
  const [error, setError] = useState<string>()
  const [resent, setResent] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [now, setNow] = useState(() => Date.now())

  const resendAt = resendAfter ? new Date(resendAfter).getTime() : 0
  const wait = Math.max(0, Math.ceil((resendAt - now) / 1000))
  useEffect(() => {
    if (wait === 0) return
    const timer = window.setTimeout(() => setNow(Date.now()), 1000)
    return () => window.clearTimeout(timer)
  }, [wait, now])

  const submit = async (values: Record<string, unknown>) => {
    setError(undefined)
    setErrors({})
    const code = plainDigits(String(values.code ?? '')).replace(/\D/g, '')
    if (code.length !== 6) return setErrors({ code: malformed })
    setBusy('code')
    try {
      onSignedIn(
        await call<Interaction>(path('login'), {
          method: 'POST',
          body: { spec: { method: 'EmailCode', code, locale: pickedIn(interaction.metadata.name) } },
        })
      )
    } catch (failure) {
      const field = failure instanceof ApiFailure ? failure.field('spec.code') : undefined
      if (field) setErrors({ code: messageOf(failure) })
      else setError(messageOf(failure))
      setBusy(undefined)
    }
  }

  const resend = async () => {
    setError(undefined)
    setResent(false)
    setBusy('resend')
    try {
      onSent(
        await call<EmailChallenge>(path('emailchallenge'), {
          method: 'POST',
          body: { spec: { email: challenge.email } },
        })
      )
      setNow(Date.now())
      setResent(true)
    } catch (failure) {
      setError(messageOf(failure))
    } finally {
      setBusy(undefined)
    }
  }

  return (
    <Panel
      eyebrow={interaction.spec.issuer.name}
      title={<LocaleInteraction.CodeTitle />}
      lede={<LocaleInteraction.CodeLede email={challenge.email} />}
    >
      {notice}
      {error ? (
        <Alert status="danger" statusLabel={<Locale.StatusError />} title={<LocaleInteraction.SignInFailed />}>
          {error}
        </Alert>
      ) : null}
      {resent ? (
        // The first word beside the glyph says it.
        <Alert status="success" statusLabel={null}>
          <LocaleInteraction.CodeResent />
        </Alert>
      ) : null}
      {challenge.mockMailbox ? (
        <Alert
          status="info"
          statusLabel={<Locale.StatusInformation />}
          title={<LocaleInteraction.MockMailboxTitle />}
        >
          <LocaleInteraction.MockMailboxNote />{' '}
          <a href={challenge.mockMailbox} target="_blank" rel="noreferrer">
            <LocaleInteraction.MockMailboxLink />
          </a>
        </Alert>
      ) : null}
      <Form errors={errors} onFormSubmit={submit} busy={busy === 'code'}>
        <Field name="code">
          <FieldLabel>
            <LocaleInteraction.Code />
          </FieldLabel>
          <Input
            inputMode="numeric"
            // Read left to right in any language.
            dir="ltr"
            autoComplete="one-time-code"
            maxLength={7}
            style={{ width: '10ch' }}
            autoFocus
            required
          />
          <FieldDescription>
            <LocaleInteraction.CodeNote />
          </FieldDescription>
          <FieldError />
        </Field>
        <FormActions>
          <Button type="submit" variant="solid" size="lg" disabled={busy !== undefined}>
            {busy === 'code' ? <LocaleInteraction.Checking /> : <LocaleInteraction.Continue />}
          </Button>
        </FormActions>
      </Form>
      <Stack row>
        <Button variant="text" onClick={resend} disabled={busy !== undefined || wait > 0}>
          {wait > 0 ? (
            <LocaleInteraction.SendAgainIn seconds={wait} />
          ) : (
            <LocaleInteraction.SendAgain />
          )}
        </Button>
        <Button variant="text" onClick={onChangeEmail} disabled={busy !== undefined}>
          <LocaleInteraction.UseDifferentEmail />
        </Button>
      </Stack>
      <Note>
        <LocaleInteraction.CodeMissingNote />
      </Note>
    </Panel>
  )
}
