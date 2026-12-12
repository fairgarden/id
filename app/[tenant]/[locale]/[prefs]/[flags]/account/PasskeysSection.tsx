'use client'

import { useState } from 'react'
import { Alert } from '@fairgarden/design/feedback/alert'
import { Button } from '@fairgarden/design/actions/button'
import { Field, FieldLabel } from '@fairgarden/design/forms/field'
import { Form } from '@fairgarden/design/forms/form'
import { Input } from '@fairgarden/design/forms/input'
import { Skeleton } from '@fairgarden/design/feedback/skeleton'
import { Tag } from '@fairgarden/design/feedback/tag'
import type { Passkey } from '@fairgarden/id/lib/api/schemas'
import { useApi, useMessageOf } from '@fairgarden/id/lib/client/api'
import { useAddPasskey } from '@fairgarden/id/lib/client/add-passkey'
import { usePasskeySupport } from '@fairgarden/id/lib/client/passkeys'
import { localTime } from '@fairgarden/id/lib/client/time'
import { Loading } from '@fairgarden/id/lib/ui/Loading'
import { Note, Stack } from '@fairgarden/id/lib/ui/Page'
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

/** A row for each passkey they have. */
export function PasskeysSkeleton({ count }: { count: number }) {
  return (
    <Loading>
      <ul className={styles.list}>
        {Array.from({ length: count }, (_, index) => (
          <li key={index} className={styles.row}>
            <div className={styles.rowBody}>
              <strong>
                <Skeleton width="14ch" />
              </strong>
              <span className={styles.muted}>
                <Skeleton width="32ch" />
              </span>
              <span>
                <Tag>
                  <Skeleton width="10ch" />
                </Tag>
              </span>
            </div>
            <Stack row>
              <Button variant="text" size="sm">
                <Skeleton width="6ch" />
              </Button>
              <Button variant="text" size="sm">
                <Skeleton width="6ch" />
              </Button>
            </Stack>
          </li>
        ))}
      </ul>
    </Loading>
  )
}

export function PasskeysSection({
  passkeys,
  onChanged,
}: {
  passkeys: Passkey[]
  onChanged: () => Promise<void>
}) {
  const supported = usePasskeySupport()
  const { add, busy, error } = useAddPasskey({ challenge: 'passkeychallenges', passkeys: 'passkeys' }, onChanged)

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
