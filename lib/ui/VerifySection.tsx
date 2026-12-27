'use client'

import { useEffect, useRef, useState } from 'react'
import { Alert } from '@fairgarden/design/feedback/alert'
import { Button } from '@fairgarden/design/actions/button'
import { Field, FieldError, FieldLabel } from '@fairgarden/design/forms/field'
import { Form } from '@fairgarden/design/forms/form'
import { Input } from '@fairgarden/design/forms/input'
import type { Account, EmailChallenge } from '@fairgarden/id/lib/api/schemas'
import { ApiFailure, useApi, useMessageOf } from '@fairgarden/id/lib/client/api'
import { Stack } from '@fairgarden/id/lib/ui/Page'
import { Locale } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/_locales'

/**
 * Look again whenever they come back to this tab: the link to verify an
 * address opens where their mail is, in another as often as not, and then it
 * is done. For no account, nothing is looked for.
 */
export const useProvenElsewhere = (account: string | undefined, onProven: (account: Account) => void) => {
  const call = useApi()
  const told = useRef(onProven)
  useEffect(() => {
    told.current = onProven
  })
  useEffect(() => {
    if (!account) return
    const look = () => {
      if (document.visibilityState !== 'visible') return
      void call<Account>(`accounts/${account}`).then(
        (now) => (now.status.emailVerified ? told.current(now) : undefined),
        () => undefined
      )
    }
    window.addEventListener('focus', look)
    document.addEventListener('visibilitychange', look)
    return () => {
      window.removeEventListener('focus', look)
      document.removeEventListener('visibilitychange', look)
    }
  }, [call, account])
}

/**
 * What is left to do for someone who started without proving their email
 * address: open the link they were sent, have another, or put right an
 * address they mistyped.
 */
export function VerifySection({
  account,
  address,
  said = false,
  onChanged,
}: {
  /** Whose address it is, by the account's name: whoever has signed in here since is somebody else. */
  account: string
  address: string
  /** Whether what is left to do is said already, where this is. */
  said?: boolean
  onChanged: (account: Account) => void
}) {
  const call = useApi()
  const messageOf = useMessageOf()
  const [busy, setBusy] = useState(false)
  const [changing, setChanging] = useState(false)
  const [sentTo, setSentTo] = useState<string>()
  const [error, setError] = useState<string>()
  const [errors, setErrors] = useState<Record<string, string>>({})

  const at = `accounts/${account}`

  useProvenElsewhere(account, onChanged)

  const send = async (email?: string) => {
    setBusy(true)
    setError(undefined)
    setErrors({})
    setSentTo(undefined)
    try {
      const challenge = await call<EmailChallenge>(`${at}/emailchallenge`, {
        method: 'POST',
        body: { spec: email ? { email } : {} },
      })
      setSentTo(challenge.spec.email)
      setChanging(false)
    } catch (failure) {
      if (email && failure instanceof ApiFailure && failure.field('spec.email')) {
        setErrors({ email: messageOf(failure) })
      } else {
        // Verified already, elsewhere: then there is nothing wrong, and nothing left to do.
        const now = failure instanceof ApiFailure && failure.code === 409 ? await call<Account>(at).catch(() => undefined) : undefined
        if (now?.status.emailVerified) return onChanged(now)
        setError(messageOf(failure))
      }
    } finally {
      // However it went: the address may have changed and only the email failed.
      if (email) await call<Account>(at).then(onChanged, () => undefined)
      setBusy(false)
    }
  }

  return (
    <Stack tight>
      {said ? null : (
        <Alert status="warning" statusLabel={<Locale.StatusWarning />} title={<Locale.VerifyTitle />}>
          <Locale.VerifyNote email={address} />
        </Alert>
      )}
      {error ? (
        <Alert status="danger" statusLabel={<Locale.StatusError />} title={<Locale.VerifyFailed />}>
          {error}
        </Alert>
      ) : null}
      {sentTo ? (
        // The first word beside the glyph says it.
        <Alert status="success" statusLabel={null}>
          <Locale.VerifySent email={sentTo} />
        </Alert>
      ) : null}
      {changing ? (
        <Form errors={errors} onFormSubmit={(values) => send(String(values.email ?? '').trim())} busy={busy}>
          <Field name="email">
            <FieldLabel>
              <Locale.EmailAddress />
            </FieldLabel>
            <Input type="email" dir="ltr" defaultValue={address} autoComplete="email" autoFocus required />
            <FieldError />
          </Field>
          <Stack row>
            <Button type="submit" variant="solid" disabled={busy} aria-busy={busy || undefined}>
              <Locale.SendLink />
            </Button>
            <Button variant="text" onClick={() => setChanging(false)} disabled={busy}>
              <Locale.Cancel />
            </Button>
          </Stack>
        </Form>
      ) : (
        <Stack row>
          <Button onClick={() => send()} disabled={busy} aria-busy={busy || undefined}>
            <Locale.VerifyAgain />
          </Button>
          <Button variant="text" onClick={() => setChanging(true)} disabled={busy}>
            <Locale.VerifyChange />
          </Button>
        </Stack>
      )}
    </Stack>
  )
}
