'use client'

import { Link as TextLink } from '@fairgarden/design/actions/link'
import { EmptyState, EmptyStateHeading, EmptyStateText, EmptyStateTrail } from '@fairgarden/design/content/empty-state'
import { IndexRow, IndexRowDek, IndexRows, IndexRowsList } from '@fairgarden/design/content/index-rows'
import { Skeleton } from '@fairgarden/design/feedback/skeleton'
import type { PolicyDecision } from '@fairgarden/id/lib/api/schemas'
import { Link } from '@fairgarden/id/lib/link'
import { localTime } from '@fairgarden/id/lib/client/time'
import { Loading } from '@fairgarden/id/lib/ui/Loading'
import { Note } from '@fairgarden/id/lib/ui/Page'
import { LocaleAccount } from './_locales'
import styles from './account.module.css'

export function DecisionsSkeleton() {
  return (
    <Loading>
      <IndexRows kind="event" render={<div />}>
        <IndexRowsList>
          {['38ch', '30ch', '34ch'].map((width) => (
            <IndexRow key={width} date={<Skeleton width="22ch" />}>
              <IndexRowDek>
                <Skeleton width={width} />
              </IndexRowDek>
            </IndexRow>
          ))}
        </IndexRowsList>
      </IndexRows>
    </Loading>
  )
}

/**
 * What policy decided each time a service asked for something about this
 * person, from the same record an audit reads.
 */
export function DecisionsSection({ decisions }: { decisions: PolicyDecision[] }) {
  const policy = (
    <TextLink render={<Link href="/policy" />}>
      <LocaleAccount.ReadThePolicy />
    </TextLink>
  )
  if (decisions.length === 0) {
    return (
      <EmptyState>
        <EmptyStateTrail />
        <EmptyStateHeading render={<h2 />}>
          <LocaleAccount.DecisionsNone />
        </EmptyStateHeading>
        <EmptyStateText>
          <LocaleAccount.DecisionsNoneNote /> {policy}
        </EmptyStateText>
      </EmptyState>
    )
  }
  return (
    <>
      <IndexRows kind="event" render={<div />}>
        <IndexRowsList>
          {decisions.map(({ metadata, status }) => (
            <IndexRow
              key={metadata.name}
              date={
                <span className={styles.decided}>
                  {metadata.creationTimestamp ? (
                    <time dateTime={metadata.creationTimestamp}>
                      <LocaleAccount.DecidedAt at={localTime(metadata.creationTimestamp)} />
                    </time>
                  ) : null}
                  {/* The rules that made it; a decision that could not be made had none. */}
                  {status.engine === 'bundle' && status.error === null ? (
                    <>
                      {' · '}
                      <TextLink render={<Link href={`/policy?revision=${encodeURIComponent(status.revision)}`} />}>
                        <LocaleAccount.PolicyRevision revision={status.revision} />
                      </TextLink>
                    </>
                  ) : null}
                </span>
              }
            >
              <IndexRowDek>{status.summary}</IndexRowDek>
            </IndexRow>
          ))}
        </IndexRowsList>
      </IndexRows>
      <Note>
        <LocaleAccount.DecisionsNote /> {policy}
      </Note>
    </>
  )
}
