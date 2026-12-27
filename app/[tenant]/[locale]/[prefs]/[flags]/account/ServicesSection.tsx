'use client'

import { useState } from 'react'
import { Button } from '@fairgarden/design/actions/button'
import { Link as TextLink } from '@fairgarden/design/actions/link'
import { IndexRow, IndexRowMeta, IndexRows, IndexRowsList, IndexRowTitle } from '@fairgarden/design/content/index-rows'
import { Skeleton } from '@fairgarden/design/feedback/skeleton'
import { Tag } from '@fairgarden/design/feedback/tag'
import type { Grant } from '@fairgarden/id/lib/api/schemas'
import { unlessGone, useApi, useMessageOf } from '@fairgarden/id/lib/client/api'
import { Failure } from '@fairgarden/id/lib/ui/Failure'
import { Loading } from '@fairgarden/id/lib/ui/Loading'
import { NoServices } from '@fairgarden/id/lib/ui/NoServices'
import { Note } from '@fairgarden/id/lib/ui/Page'
import { RemoveDialog } from '@fairgarden/id/lib/ui/RemoveDialog'
import { scopeTitle } from '@fairgarden/id/lib/ui/scopes'
import { ServiceMark } from '@fairgarden/id/lib/ui/ServiceMark'
import { Locale } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/_locales'
import { LocaleAccount } from './_locales'
import styles from './account.module.css'

function GrantRow({ grant, onChanged }: { grant: Grant; onChanged: () => Promise<void> }) {
  const call = useApi()
  const messageOf = useMessageOf()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string>()
  const { client, shared } = grant.status

  const remove = async () => {
    setBusy(true)
    setError(undefined)
    try {
      await call(`grants/${encodeURIComponent(grant.metadata.name)}`, { method: 'DELETE' }).catch(unlessGone)
      await onChanged()
    } catch (failure) {
      setError(messageOf(failure))
    } finally {
      setBusy(false)
    }
  }

  return (
    <IndexRow thumb={<ServiceMark name={client.name} logo={client.logo} />}>
      {/* A link of its own size, not the row's: the row has something else to press. */}
      <IndexRowTitle render={<h2 />}>
        {client.uri ? <TextLink href={client.uri}>{client.name}</TextLink> : client.name}
      </IndexRowTitle>
      <div className={styles.tags}>
        {shared.map((scope) => (
          <Tag key={scope.name}>{scopeTitle(scope)}</Tag>
        ))}
      </div>
      {grant.spec.rejectedScopes.length > 0 ? (
        <IndexRowMeta>
          <LocaleAccount.ServicesDeclined count={grant.spec.rejectedScopes.length} />
        </IndexRowMeta>
      ) : null}
      <div className={`${styles.actions} ${styles.own}`}>
        <RemoveDialog
          title={<LocaleAccount.RemoveAccessTitle client={client.name} />}
          note={client.ours && shared.some(({ name }) => name === 'profile') ? <LocaleAccount.RemoveAccessNoteName /> : <LocaleAccount.RemoveAccessNote />}
          remove={<LocaleAccount.RemoveAccess />}
          removing={<Locale.Saving />}
          keep={<LocaleAccount.KeepAccess />}
          disabled={busy}
          onRemove={remove}
        >
          <LocaleAccount.RemoveAccess />
        </RemoveDialog>
      </div>
      {error ? <Failure>{error}</Failure> : null}
    </IndexRow>
  )
}

export function ServicesSkeleton() {
  return (
    <Loading>
      <IndexRows kind="related" render={<div />}>
        <IndexRowsList>
          <IndexRow thumb={<Skeleton shape="round" width="var(--fgd-size-thumb)" height="var(--fgd-size-thumb)" />}>
            <IndexRowTitle render={<h2 />}>
              <Skeleton width="10ch" />
            </IndexRowTitle>
            <div className={styles.tags}>
              {['7ch', '12ch', '9ch'].map((width) => (
                <Tag key={width}>
                  <Skeleton width={width} />
                </Tag>
              ))}
            </div>
            <div className={`${styles.actions} ${styles.own}`}>
              <Button variant="text" size="sm">
                <Skeleton width="12ch" />
              </Button>
            </div>
          </IndexRow>
        </IndexRowsList>
      </IndexRows>
    </Loading>
  )
}

/**
 * Each service this person has signed in to, and what it may see. Removing
 * access signs them out of it, and it has to ask again next time.
 */
export function ServicesSection({ grants, onChanged }: { grants: Grant[]; onChanged: () => Promise<void> }) {
  if (grants.length === 0) return <NoServices />
  return (
    <>
      <IndexRows kind="related" render={<div />}>
        <IndexRowsList>
          {grants.map((grant) => (
            <GrantRow key={grant.metadata.name} grant={grant} onChanged={onChanged} />
          ))}
        </IndexRowsList>
      </IndexRows>
      <Note>
        <LocaleAccount.ServicesNote />
      </Note>
    </>
  )
}
