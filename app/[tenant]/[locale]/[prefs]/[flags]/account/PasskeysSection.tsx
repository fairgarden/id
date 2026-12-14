'use client'

import { useState } from 'react'
import { Alert } from '@fairgarden/design/feedback/alert'
import { Button } from '@fairgarden/design/actions/button'
import {
  EmptyState,
  EmptyStateAction,
  EmptyStateHeading,
  EmptyStateText,
  EmptyStateTrail,
} from '@fairgarden/design/content/empty-state'
import { IndexRow, IndexRowMeta, IndexRows, IndexRowsList, IndexRowTitle } from '@fairgarden/design/content/index-rows'
import { Badge } from '@fairgarden/design/feedback/badge'
import { Field, FieldLabel } from '@fairgarden/design/forms/field'
import { Form } from '@fairgarden/design/forms/form'
import { Input } from '@fairgarden/design/forms/input'
import { Skeleton } from '@fairgarden/design/feedback/skeleton'
import type { Passkey } from '@fairgarden/id/lib/api/schemas'
import { useApi, useMessageOf } from '@fairgarden/id/lib/client/api'
import { useAddPasskey } from '@fairgarden/id/lib/client/add-passkey'
import { usePasskeySupport } from '@fairgarden/id/lib/client/passkeys'
import { useSession } from '@fairgarden/id/lib/client/session'
import { localTime } from '@fairgarden/id/lib/client/time'
import { Loading } from '@fairgarden/id/lib/ui/Loading'
import { Note, Stack } from '@fairgarden/id/lib/ui/Page'
import { RemoveDialog } from '@fairgarden/id/lib/ui/RemoveDialog'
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
    <IndexRow>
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
        <>
          <IndexRowTitle render={<h2 />}>{passkey.spec.displayName}</IndexRowTitle>
          <IndexRowMeta>
            <PasskeyDates passkey={passkey} />
          </IndexRowMeta>
          <div className={styles.foot}>
            <Badge>
              {passkey.status.backedUp ? (
                <LocaleAccount.PasskeySynced />
              ) : (
                <LocaleAccount.PasskeyThisDevice />
              )}
            </Badge>
            <div className={styles.actions}>
              <Button variant="text" size="sm" onClick={() => setRenaming(true)} disabled={busy}>
                <LocaleAccount.Rename />
              </Button>
              <RemoveDialog
                title={<LocaleAccount.RemovePasskeyTitle name={passkey.spec.displayName} />}
                note={<LocaleAccount.RemovePasskeyNote />}
                remove={<LocaleAccount.RemovePasskey />}
                removing={<LocaleAccount.Removing />}
                keep={<LocaleAccount.KeepPasskey />}
                disabled={busy}
                onRemove={remove}
              >
                <LocaleAccount.Remove />
              </RemoveDialog>
            </div>
          </div>
        </>
      )}
      {error ? (
        <Alert status="danger" statusLabel={<Locale.StatusError />}>
          {error}
        </Alert>
      ) : null}
    </IndexRow>
  )
}

/** A row for each passkey they have. */
export function PasskeysSkeleton({ count }: { count: number }) {
  return (
    <Loading>
      <IndexRows kind="article" render={<div />}>
        <IndexRowsList>
          {Array.from({ length: count }, (_, index) => (
            <IndexRow key={index}>
              <IndexRowTitle render={<h2 />}>
                <Skeleton width="14ch" />
              </IndexRowTitle>
              <IndexRowMeta>
                <Skeleton width="24ch" />
              </IndexRowMeta>
              <div className={styles.foot}>
                <Badge>
                  <Skeleton width="8ch" />
                </Badge>
                <div className={styles.actions}>
                  <Button variant="text" size="sm">
                    <Skeleton width="6ch" />
                  </Button>
                  <Button variant="text" size="sm">
                    <Skeleton width="6ch" />
                  </Button>
                </div>
              </div>
            </IndexRow>
          ))}
        </IndexRowsList>
      </IndexRows>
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
  const { session } = useSession()
  const { add, busy, error } = useAddPasskey({ challenge: 'passkeychallenges', passkeys: 'passkeys' }, onChanged)

  const none = passkeys.length === 0
  const failed = error ? (
    <Alert status="danger" statusLabel={<Locale.StatusError />} title={<Locale.AddFailed />}>
      {error}
    </Alert>
  ) : null
  const another = supported ? (
    // The page's next step while there is none, and one of several things to do here after that.
    <Button variant={none ? 'solid' : 'outline'} onClick={add} disabled={busy} aria-busy={busy || undefined}>
      {busy ? <Locale.Adding /> : <Locale.AddPasskey />}
    </Button>
  ) : (
    <Note>
      <LocaleAccount.PasskeysUnsupported />
    </Note>
  )

  // Nothing suggests one there, so only someone who means to comes this far.
  const preview =
    supported && session?.status.issuer.preview ? (
      <Note>
        <LocaleAccount.PasskeysPreview />
      </Note>
    ) : null

  if (none) {
    return (
      <>
        {failed}
        <EmptyState>
          <EmptyStateTrail />
          <EmptyStateHeading render={<h2 />}>
            <LocaleAccount.PasskeysNone />
          </EmptyStateHeading>
          <EmptyStateText>
            <LocaleAccount.PasskeysNoneNote />
          </EmptyStateText>
          <EmptyStateAction>{another}</EmptyStateAction>
        </EmptyState>
        {preview}
      </>
    )
  }
  return (
    <>
      <IndexRows kind="article" render={<div />}>
        <IndexRowsList>
          {passkeys.map((passkey) => (
            <PasskeyRow key={passkey.metadata.name} passkey={passkey} onChanged={onChanged} />
          ))}
        </IndexRowsList>
      </IndexRows>
      {failed}
      <Stack row>{another}</Stack>
      {preview}
    </>
  )
}
