import type { ReactNode } from 'react'
import { Badge } from '@fairgarden/design/feedback/badge'
import type from '@fairgarden/design/utils/type.module.css'
import type { AskedName, DetailValue } from '@fairgarden/id/lib/api/schemas'
import { Locale as LocaleDetails } from '@fairgarden/id/app/_locales'
import { Locale } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/_locales'
import styles from './standing.module.css'

/** What each detail that somebody can check is called. */
export const DETAIL_NAMES = {
  LegalName: <LocaleDetails.DetailLegalName />,
  PreferredName: <LocaleDetails.DetailPreferredName />,
  MailingAddress: <LocaleDetails.DetailMailingAddress />,
  ResidentialAddress: <LocaleDetails.DetailResidentialAddress />,
  Username: <LocaleDetails.DetailUsername />,
} as const satisfies Record<AskedName, ReactNode>

/** Verified or not, in a word: the one that is has a mark too. */
export function Verified({ verified }: { verified: boolean }) {
  return verified ? (
    <Badge status="success">
      <Locale.Verified />
    </Badge>
  ) : (
    <Said>
      <Locale.NotVerified />
    </Said>
  )
}

export function Said({ children }: { children: ReactNode }) {
  return <span className={`${type.typeSmall} ${styles.muted}`}>{children}</span>
}

/** How a detail stands, and what can be done about it, in one place of one height whatever those are. */
export function Standing({ children, action, note }: { children: ReactNode; action?: ReactNode; note?: ReactNode }) {
  return (
    <div className={`${styles.standing} ${note ? styles.noted : ''}`}>
      <span className={styles.said}>{children}</span>
      <span className={styles.action}>{action}</span>
      {note ? <span className={`${type.typeSmall} ${styles.note}`}>{note}</span> : null}
    </div>
  )
}

/** Something that is said once it is known to be so, and has its room until then. */
export function InRoom({ so, children }: { so: boolean; children: ReactNode }) {
  return <span className={so ? undefined : styles.unsaid}>{children}</span>
}

/** About how much room something takes, in letters: one of Chinese or Korean is as wide as two. */
const widthOf = (text: string) => [...text].reduce((sum, letter) => sum + (letter >= '\u1100' ? 2 : 1), 0)

/**
 * What a field that can only be read has no room for, whole, under it. For who
 * sees it: whoever hears the page has all of it from the field. `half` is for
 * a field that shares its row.
 */
export function Whole({ half = false, children }: { half?: boolean; children: string }) {
  const width = widthOf(children) * (half ? 2 : 1)
  if (width <= 14) return null
  return (
    <p aria-hidden="true" className={`${type.typeSmall} ${styles.whole} ${width > 48 ? styles.long : width > 26 ? styles.middling : ''}`}>
      <bdi>{children}</bdi>
    </p>
  )
}

/** What a detail reads, on as many lines as it has; or what is said where it reads nothing. */
export function Reads({ value, nothing = <Locale.TakenAway /> }: { value: DetailValue | null | undefined; nothing?: ReactNode }) {
  const said = value?.name ?? value?.address?.formatted
  return (
    // Whichever way it is read itself, it starts where the page's own words do.
    <p className={`${type.typeBody} ${styles.lines}`}>{said ? <bdi>{said}</bdi> : nothing}</p>
  )
}

/** What a detail reads beside what it would, for whoever asks for that and whoever decides it. */
export function BothSides({ now, then }: { now: DetailValue | null; then: DetailValue | null }) {
  return (
    <div className={styles.sides}>
      <div>
        <Said>
          <Locale.ReadsNow />
        </Said>
        <Reads value={now} nothing={<Locale.ReadsNothing />} />
      </div>
      <div>
        <Said>
          <Locale.ReadsThen />
        </Said>
        <Reads value={then} />
      </div>
    </div>
  )
}
