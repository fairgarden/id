'use client'

import { useState } from 'react'
import { Alert } from '@fairgarden/design/feedback/alert'
import { Button } from '@fairgarden/design/actions/button'
import { Field, FieldDescription, FieldError, FieldLabel } from '@fairgarden/design/forms/field'
import { Form, FormActions } from '@fairgarden/design/forms/form'
import { Input } from '@fairgarden/design/forms/input'
import type { Account, Interaction } from '@fairgarden/id/lib/api/schemas'
import { useApi, useMessageOf } from '@fairgarden/id/lib/client/api'
import { Note, Panel } from '@fairgarden/id/lib/ui/Panel'
import { useText } from '@fairgarden/localization/locale'
import { Locale } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/_locales'
import { LocaleInteraction } from './_locales'

/** A new account's name: the one thing asked of everyone. */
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
  const nameMissing = useText(LocaleInteraction.YourNameMissing)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string>()
  const [errors, setErrors] = useState<Record<string, string>>({})

  const submit = async (values: Record<string, unknown>) => {
    setError(undefined)
    setErrors({})
    const displayName = String(values.displayName ?? '').trim()
    if (!displayName) return setErrors({ displayName: nameMissing })
    setBusy(true)
    try {
      await call<Account>(path('account'), {
        method: 'PATCH',
        merge: true,
        body: { spec: { displayName } },
      })
      await onSaved()
    } catch (failure) {
      setError(messageOf(failure))
      setBusy(false)
    }
  }

  return (
    <Panel
      eyebrow={interaction.spec.issuer.name}
      title={<LocaleInteraction.ProfileTitle />}
      lede={<LocaleInteraction.ProfileLede />}
    >
      {error ? (
        <Alert status="danger" statusLabel={<Locale.StatusError />} title={<Locale.SaveFailed />}>
          {error}
        </Alert>
      ) : null}
      <Form errors={errors} onFormSubmit={submit} busy={busy}>
        <Field name="displayName">
          <FieldLabel>
            <LocaleInteraction.YourName />
          </FieldLabel>
          <Input autoComplete="name" autoFocus required />
          <FieldDescription>
            <LocaleInteraction.YourNameNote />
          </FieldDescription>
          <FieldError />
        </Field>
        <FormActions>
          <Button type="submit" variant="solid" size="lg" disabled={busy}>
            {busy ? <Locale.Saving /> : <LocaleInteraction.Continue />}
          </Button>
        </FormActions>
      </Form>
      <Note>
        <LocaleInteraction.ProfileNote />
      </Note>
    </Panel>
  )
}
