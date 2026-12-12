'use client'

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
      <ul className={styles.list}>
        {['38ch', '30ch', '34ch'].map((width) => (
          <li key={width} className={styles.row}>
            <div className={styles.rowBody}>
              <span>
                <Skeleton width={width} />
              </span>
              <span className={styles.muted}>
                <Skeleton width="24ch" />
              </span>
            </div>
          </li>
        ))}
      </ul>
    </Loading>
  )
}

/**
 * What policy decided each time a service asked for something about this
 * person, from the same record an audit reads.
 */
export function DecisionsSection({ decisions }: { decisions: PolicyDecision[] }) {
  const policy = (
    <Link href="/policy">
      <LocaleAccount.ReadThePolicy />
    </Link>
  )
  if (decisions.length === 0) {
    return (
      <Note>
        <LocaleAccount.DecisionsNone /> {policy}
      </Note>
    )
  }
  return (
    <>
      <ul className={styles.list}>
        {decisions.map((decision) => (
          <li key={decision.metadata.name} className={styles.row}>
            <div className={styles.rowBody}>
              <span>{decision.status.summary}</span>
              <span className={styles.muted}>
                {decision.metadata.creationTimestamp ? (
                  <LocaleAccount.DecidedAt at={localTime(decision.metadata.creationTimestamp)} />
                ) : null}
                {/* The rules that made it; a decision that could not be made had none. */}
                {decision.status.engine === 'bundle' && decision.status.error === null ? (
                  <>
                    {' · '}
                    <Link href={`/policy?revision=${encodeURIComponent(decision.status.revision)}`}>
                      <LocaleAccount.PolicyRevision revision={decision.status.revision} />
                    </Link>
                  </>
                ) : null}
              </span>
            </div>
          </li>
        ))}
      </ul>
      <Note>
        <LocaleAccount.DecisionsNote /> {policy}
      </Note>
    </>
  )
}
