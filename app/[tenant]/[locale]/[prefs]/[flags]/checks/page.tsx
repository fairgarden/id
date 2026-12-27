'use client'

import { useCallback } from 'react'
import { EmptyState, EmptyStateHeading, EmptyStateText, EmptyStateTrail } from '@fairgarden/design/content/empty-state'
import { IndexRow, IndexRowDek, IndexRows, IndexRowsList, IndexRowTitle, IndexRowTitleLink } from '@fairgarden/design/content/index-rows'
import { Skeleton } from '@fairgarden/design/feedback/skeleton'
import type { DetailReviewList } from '@fairgarden/id/lib/api/schemas'
import type { Call } from '@fairgarden/id/lib/client/api'
import { useAccess, useWaiting } from '@fairgarden/id/lib/client/checking'
import { localTime } from '@fairgarden/id/lib/client/time'
import { withoutIt, type Without } from '@fairgarden/id/lib/client/without'
import { Link } from '@fairgarden/id/lib/link'
import { Loading } from '@fairgarden/id/lib/ui/Loading'
import { SignedIn } from '@fairgarden/id/lib/ui/SignedIn'
import { DETAIL_NAMES } from '@fairgarden/id/lib/ui/Standing'
import { Locale } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/_locales'
import standing from '@fairgarden/id/lib/ui/standing.module.css'
import { LocaleChecks } from './_locales'
import { Pages } from './Pages'
import { Unknown } from './Unknown'

function Queue({ list }: { list: DetailReviewList }) {
  const { items, metadata } = list
  // What the sidebar says is what is here.
  useWaiting(items.length + (metadata.remainingItemCount ?? 0))
  return (
    <Pages
      path="detailreviews"
      first={list}
      empty={
        <EmptyState>
          <EmptyStateTrail />
          <EmptyStateHeading render={<h2 />}>
            <LocaleChecks.QueueNone />
          </EmptyStateHeading>
          <EmptyStateText>
            <LocaleChecks.QueueNoneNote />
          </EmptyStateText>
        </EmptyState>
      }
    >
      {({ metadata: { name, creationTimestamp }, spec }) => (
        <IndexRow
          key={name}
          date={
            <time dateTime={creationTimestamp} className={standing.when}>
              <LocaleChecks.AskedAt at={localTime(creationTimestamp!)} />
            </time>
          }
        >
          <IndexRowTitle render={<h2 />}>
            <IndexRowTitleLink render={<Link href={`/checks/${name}`} prefetch={false} />}>
              {spec.person ? <bdi>{spec.person}</bdi> : <LocaleChecks.Nameless />}
            </IndexRowTitleLink>
          </IndexRowTitle>
          <IndexRowDek>
            {DETAIL_NAMES[spec.detail]}
            {spec.asks === 'Change' ? (
              <>
                {' · '}
                <LocaleChecks.AsksChange />
              </>
            ) : null}
          </IndexRowDek>
        </IndexRow>
      )}
    </Pages>
  )
}

/** What waits to be checked, for whoever may: whose and which, and not what it reads. */
export default function ChecksPage() {
  const access = useAccess()
  const load = useCallback(
    (call: Call): Promise<{ list?: DetailReviewList; without?: Without }> => call<DetailReviewList>('detailreviews').then((list) => ({ list }), withoutIt(access)),
    [access]
  )
  return (
    <SignedIn
      page="/checks"
      title={<Locale.Checks />}
      lede={<LocaleChecks.QueueLede />}
      load={load}
      loading={() => (
        <Loading>
          <IndexRows kind="event" render={<div />}>
            <IndexRowsList>
              <IndexRow date={<Skeleton width="20ch" />}>
                <IndexRowTitle render={<h2 />}>
                  <Skeleton width="10ch" />
                </IndexRowTitle>
              </IndexRow>
            </IndexRowsList>
          </IndexRows>
        </Loading>
      )}
    >
      {({ list, without }) => (list ? <Queue list={list} /> : <Unknown without={without!} />)}
    </SignedIn>
  )
}
