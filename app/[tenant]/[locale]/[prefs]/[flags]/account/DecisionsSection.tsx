'use client'

import type { PolicyDecision } from '@fairgarden/id/lib/api/schemas'
import { Link } from '@fairgarden/id/lib/link'
import { localTime } from '@fairgarden/id/lib/client/time'
import { Note } from '@fairgarden/id/lib/ui/Panel'
import { LocaleAccount } from './_locales'
import styles from './account.module.css'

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
