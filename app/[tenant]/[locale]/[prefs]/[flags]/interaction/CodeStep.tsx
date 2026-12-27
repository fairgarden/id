'use client'

import { useEffect, useState, type ReactNode } from 'react'
import { Alert } from '@fairgarden/design/feedback/alert'
import { Button } from '@fairgarden/design/actions/button'
import { Link as TextLink } from '@fairgarden/design/actions/link'
import { useToastManager } from '@fairgarden/design/feedback/toast'
import { Field, FieldDescription, FieldError, FieldLabel } from '@fairgarden/design/forms/field'
import { Form, FormActions } from '@fairgarden/design/forms/form'
import { Input } from '@fairgarden/design/forms/input'
import type { EmailChallenge, Interaction } from '@fairgarden/id/lib/api/schemas'
import { ApiFailure, useApi, useMessageOf } from '@fairgarden/id/lib/client/api'
import { plainDigits } from '@fairgarden/id/lib/client/digits'
import { pickedIn } from '@fairgarden/id/lib/client/language'
import { Failure } from '@fairgarden/id/lib/ui/Failure'
import { Note, Page, Stack } from '@fairgarden/id/lib/ui/Page'
import { useText } from '@fairgarden/localization/locale'
import { Locale } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/_locales'
import { LocaleInteraction } from './_locales'
import type { GoOn } from './page'

/** The email went out: type its code here, or open its link in this browser. */
export function CodeStep({
  interaction,
  path,
  onSent,
  onSignedIn,
  goOn,
  onChangeEmail,
  notice,
}: {
  interaction: Interaction
  path: (sub?: string) => string
  onSent: (challenge: EmailChallenge) => void
  onSignedIn: (interaction: Interaction) => void
  goOn: GoOn
  onChangeEmail: () => void
  notice?: ReactNode
}) {
  const call = useApi()
  const messageOf = useMessageOf()
  const malformed = useText(LocaleInteraction.CodeMalformed)
  const challenge = interaction.status.emailChallenge!
  const [busy, setBusy] = useState<'code' | 'resend'>()
  const [error, setError] = useState<string>()
  const toasts = useToastManager()
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [now, setNow] = useState(() => Date.now())

  const wait = Math.max(0, Math.ceil((Date.parse(challenge.resendAfterTimestamp) - now) / 1000))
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
      const went = await goOn(failure, { email: challenge.email })
      // Another email was sent meanwhile, and its code is the one that works.
      if (went === 'sent') {
        setBusy(undefined)
        return sent()
      }
      if (went) return
      const field = failure instanceof ApiFailure ? failure.field('spec.code') : undefined
      if (field) setErrors({ code: messageOf(failure) })
      else setError(messageOf(failure))
      setBusy(undefined)
    }
  }

  const sent = () => {
    setNow(Date.now())
    toasts.add({ id: 'resent', status: 'success', title: <LocaleInteraction.CodeResent /> })
  }
  const resend = async () => {
    setError(undefined)
    setBusy('resend')
    try {
      onSent(
        await call<EmailChallenge>(path('emailchallenge'), {
          method: 'POST',
          body: { spec: { email: challenge.email } },
        })
      )
      sent()
    } catch (failure) {
      const went = await goOn(failure, { email: challenge.email })
      if (went === 'sent') sent()
      else if (!went) setError(messageOf(failure))
    } finally {
      setBusy(undefined)
    }
  }

  return (
    <Page
      title={<LocaleInteraction.CodeTitle />}
      lede={<LocaleInteraction.CodeLede email={challenge.email} />}
    >
      {notice}
      {error ? (
        <Failure title={<LocaleInteraction.SignInFailed />}>{error}</Failure>
      ) : null}
      {challenge.mockMailbox ? (
        <Alert
          status="info"
          statusLabel={<Locale.StatusInformation />}
          title={<LocaleInteraction.MockMailboxTitle />}
        >
          <LocaleInteraction.MockMailboxNote />{' '}
          <TextLink href={challenge.mockMailbox} target="_blank" rel="noreferrer">
            <LocaleInteraction.MockMailboxLink />
          </TextLink>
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
    </Page>
  )
}
