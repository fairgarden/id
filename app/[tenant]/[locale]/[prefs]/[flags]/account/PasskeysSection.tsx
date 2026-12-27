'use client'

import { useState, type ReactElement, type ReactNode } from 'react'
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
import type { Passkey, PasskeyList } from '@fairgarden/id/lib/api/schemas'
import { LESS_PATIENCE, unlessGone, useApi, useMessageOf } from '@fairgarden/id/lib/client/api'
import { useAddPasskey } from '@fairgarden/id/lib/client/add-passkey'
import { usePasskeySupport } from '@fairgarden/id/lib/client/passkeys'
import { useSession } from '@fairgarden/id/lib/client/session'
import { localTime } from '@fairgarden/id/lib/client/time'
import { Failure } from '@fairgarden/id/lib/ui/Failure'
import { Loading } from '@fairgarden/id/lib/ui/Loading'
import { Note, Section, Stack } from '@fairgarden/id/lib/ui/Page'
import { RemoveDialog } from '@fairgarden/id/lib/ui/RemoveDialog'
import { useText } from '@fairgarden/localization/locale'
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
  const { worksHere, domain } = passkey.status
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
    act(() => call(`passkeys/${encodeURIComponent(passkey.metadata.name)}`, { method: 'DELETE' }).catch(unlessGone))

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
          {/* Those for elsewhere are under a heading of their own. */}
          <IndexRowTitle render={worksHere ? <h2 /> : <h3 />}>{passkey.spec.displayName}</IndexRowTitle>
          <IndexRowMeta>
            <PasskeyDates passkey={passkey} />
          </IndexRowMeta>
          {worksHere || !domain ? null : (
            <div className={styles.own}>
              <Badge className={styles.long}>
                <bdi dir="ltr">{domain}</bdi>
              </Badge>
            </div>
          )}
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

function Rows({ children }: { children: ReactNode }) {
  return (
    <IndexRows kind="article" render={<div />}>
      <IndexRowsList>{children}</IndexRowsList>
    </IndexRows>
  )
}

/** Said on a preview, where nothing suggests a passkey: only someone who means to add one comes this far. */
function PreviewNote() {
  const supported = usePasskeySupport()
  const { session } = useSession()
  if (!supported || !session?.status.issuer.preview) return null
  return (
    <Note>
      <LocaleAccount.PasskeysPreview />
    </Note>
  )
}

/**
 * Those for other domains the same account is reached at, of which this site
 * asks for none. Each is still a way in there, so they are here to be seen and
 * removed, in case somebody else added one.
 */
function Elsewhere({ children }: { children: ReactNode }) {
  return (
    <Section title={<LocaleAccount.PasskeysElsewhere />}>
      <Note>
        <LocaleAccount.PasskeysElsewhereNote />
      </Note>
      <Rows>{children}</Rows>
    </Section>
  )
}

/** With a `domain`, as those for elsewhere have. */
const skeletonRows = (count: number, heading: ReactElement, { domain = false } = {}) =>
  Array.from({ length: count }, (_, index) => (
    <IndexRow key={index}>
      <IndexRowTitle render={heading}>
        <Skeleton width="14ch" />
      </IndexRowTitle>
      <IndexRowMeta>
        <Skeleton width="24ch" />
      </IndexRowMeta>
      {domain ? (
        <div className={styles.own}>
          <Badge>
            <Skeleton width="14ch" />
          </Badge>
        </div>
      ) : null}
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
  ))

/** A row for each passkey they have: `count` of them for here, and then those for elsewhere. */
export function PasskeysSkeleton({ count, elsewhere }: { count: number; elsewhere: number }) {
  if (count + elsewhere === 0) return null
  return (
    <Loading>
      {count > 0 ? <Rows>{skeletonRows(count, <h2 />)}</Rows> : null}
      {elsewhere > 0 ? (
        <>
          {count > 0 ? (
            <>
              {/* To add another, which what is under it has to keep clear of. */}
              <Stack row>
                <Button variant="outline">
                  <Skeleton width="10ch" />
                </Button>
              </Stack>
              <PreviewNote />
            </>
          ) : null}
          <Elsewhere>{skeletonRows(elsewhere, <h3 />, { domain: true })}</Elsewhere>
        </>
      ) : null}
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
  const call = useApi()
  const already = useText(LocaleAccount.PasskeyAlready)
  /** Whether there are more than are shown. */
  const isThere = async () => (await call<PasskeyList>('passkeys', { patience: LESS_PATIENCE })).items.length > passkeys.length
  const { add, busy, error } = useAddPasskey(
    { challenge: 'passkeychallenges', passkeys: 'passkeys' },
    {
      onAdded: onChanged,
      isThere,
      // Added a moment ago, where that was not heard of, or long before.
      onAlready: async () => {
        const isNew = await isThere()
        await onChanged()
        return isNew ? undefined : already
      },
    }
  )

  const here = passkeys.filter(({ status }) => status.worksHere)
  const elsewhere = passkeys.filter(({ status }) => !status.worksHere)
  const none = here.length === 0
  const failed = error ? <Failure title={<Locale.AddFailed />}>{error}</Failure> : null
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
  const rows = (some: Passkey[]) =>
    some.map((passkey) => <PasskeyRow key={passkey.metadata.name} passkey={passkey} onChanged={onChanged} />)

  return (
    <>
      {none ? (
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
        </>
      ) : (
        <>
          <Rows>{rows(here)}</Rows>
          {failed}
          <Stack row>{another}</Stack>
        </>
      )}
      <PreviewNote />
      {elsewhere.length > 0 ? <Elsewhere>{rows(elsewhere)}</Elsewhere> : null}
    </>
  )
}
