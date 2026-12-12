'use client'

import { useState } from 'react'
import { Alert } from '@fairgarden/design/feedback/alert'
import { Button } from '@fairgarden/design/actions/button'
import { Field, FieldLabel } from '@fairgarden/design/forms/field'
import { Form } from '@fairgarden/design/forms/form'
import { Input } from '@fairgarden/design/forms/input'
import { Tag } from '@fairgarden/design/feedback/tag'
import type { Passkey, PasskeyChallenge } from '@fairgarden/id/lib/api/schemas'
import { useApi, useMessageOf } from '@fairgarden/id/lib/client/api'
import { register, usePasskeySupport, wasCancelled } from '@fairgarden/id/lib/client/passkeys'
import { localTime } from '@fairgarden/id/lib/client/time'
import { Note, Stack } from '@fairgarden/id/lib/ui/Panel'
import { Locale } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/_locales'
import { LocaleAccount } from './_locales'
import styles from './account.module.css'

/** When a passkey was made, and last signed them in. */
function PasskeyDates({ passkey }: { passkey: Passkey }) {
  const { creationTimestamp } = passkey.metadata
  const { lastUsedTimestamp } = passkey.status
  if (!creationTimestamp) return null
  const added = localTime(creationTimestamp)
  return lastUsedTimestamp ? (
    <LocaleAccount.PasskeyUsed added={added} used={localTime(lastUsedTimestamp)} />
  ) : (
    <LocaleAccount.PasskeyUnused added={added} />
  )
}

function PasskeyRow({ passkey, onChanged }: { passkey: Passkey; onChanged: () => Promise<void> }) {
  const call = useApi()
  const messageOf = useMessageOf()
  const [renaming, setRenaming] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string>()

  const act = async (action: () => Promise<unknown>) => {
    setBusy(true)
    setError(undefined)
    try {
      await action()
      await onChanged()
    } catch (failure) {
      setError(messageOf(failure))
    } finally {
      // A renamed passkey keeps its row, so it has to be usable again.
      setBusy(false)
    }
  }

  const rename = (values: Record<string, unknown>) =>
    act(async () => {
      await call<Passkey>(`passkeys/${encodeURIComponent(passkey.metadata.name)}`, {
        method: 'PATCH',
        merge: true,
        body: { spec: { displayName: String(values.displayName ?? '').trim() } },
      })
      setRenaming(false)
    })

  const remove = () =>
    act(() => call(`passkeys/${encodeURIComponent(passkey.metadata.name)}`, { method: 'DELETE' }))

  return (
    <li className={styles.row}>
      {renaming ? (
        <Form onFormSubmit={rename} busy={busy}>
          <Field name="displayName">
            <FieldLabel>
              <LocaleAccount.PasskeyName />
            </FieldLabel>
            <Input defaultValue={passkey.spec.displayName} autoFocus required />
          </Field>
          <Stack row>
            <Button type="submit" variant="solid" size="sm" disabled={busy}>
              <LocaleAccount.SaveName />
            </Button>
            <Button variant="text" size="sm" onClick={() => setRenaming(false)} disabled={busy}>
              <Locale.Cancel />
            </Button>
          </Stack>
        </Form>
      ) : (
        <div className={styles.rowBody}>
          <strong>{passkey.spec.displayName}</strong>
          <span className={styles.muted}>
            <PasskeyDates passkey={passkey} />
          </span>
          <span>
            <Tag>
              {passkey.status.backedUp ? (
                <LocaleAccount.PasskeySynced />
              ) : (
                <LocaleAccount.PasskeyThisDevice />
              )}
            </Tag>
          </span>
        </div>
      )}
      {renaming ? null : (
        <Stack row>
          <Button variant="text" size="sm" onClick={() => setRenaming(true)} disabled={busy}>
            <LocaleAccount.Rename />
          </Button>
          <Button variant="text" size="sm" destructive onClick={remove} disabled={busy}>
            <LocaleAccount.Remove />
          </Button>
        </Stack>
      )}
      {error ? (
        <Alert status="danger" statusLabel={<Locale.StatusError />}>
          {error}
        </Alert>
      ) : null}
    </li>
  )
}

export function PasskeysSection({
  passkeys,
  onChanged,
}: {
  passkeys: Passkey[]
  onChanged: () => Promise<void>
}) {
  const call = useApi()
  const messageOf = useMessageOf()
  const supported = usePasskeySupport()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string>()

  const add = async () => {
    setBusy(true)
    setError(undefined)
    try {
      const challenge = await call<PasskeyChallenge>('passkeychallenges', {
        method: 'POST',
        body: { spec: { purpose: 'Register' } },
      })
      const credential = await register(challenge.status.options)
      await call<Passkey>('passkeys', { method: 'POST', body: { spec: { credential } } })
      await onChanged()
    } catch (failure) {
      if (!wasCancelled(failure)) setError(messageOf(failure))
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      {passkeys.length > 0 ? (
        <ul className={styles.list}>
          {passkeys.map((passkey) => (
            <PasskeyRow key={passkey.metadata.name} passkey={passkey} onChanged={onChanged} />
          ))}
        </ul>
      ) : (
        <Note>
          <LocaleAccount.PasskeysNone />
        </Note>
      )}
      {error ? (
        <Alert status="danger" statusLabel={<Locale.StatusError />} title={<Locale.AddFailed />}>
          {error}
        </Alert>
      ) : null}
      {supported ? (
        <Stack row>
          <Button onClick={add} disabled={busy} aria-busy={busy || undefined}>
            {busy ? <Locale.Adding /> : <Locale.AddPasskey />}
          </Button>
        </Stack>
      ) : (
        <Note>
          <LocaleAccount.PasskeysUnsupported />
        </Note>
      )}
    </>
  )
}
