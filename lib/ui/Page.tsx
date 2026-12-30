import type { ReactNode } from 'react'
import type from '@fairgarden/design/utils/type.module.css'
import styles from './page.module.css'

/**
 * What every page here is made of: its title, and what is under it, straight
 * on the ground. The bar over it, the sidebar and how wide it runs are the
 * frame's: see `Frame.tsx`.
 */
export function Page({
  trail,
  title,
  lede,
  scripted = false,
  children,
}: {
  /** The page that this one is under, where there is one: a Breadcrumb. */
  trail?: ReactNode
  title: ReactNode
  lede?: ReactNode
  /** Whether all that is under its title is made by scripts. Where there are none that is gone, and what `NoScripts` says is there. */
  scripted?: boolean
  children?: ReactNode
}) {
  return (
    <div className={scripted ? `${styles.page} ${styles.scripted}` : styles.page}>
      <header className={styles.header}>
        {trail}
        <h1 className={type.typeH2}>{title}</h1>
        {lede ? <p className={type.typeLead}>{lede}</p> : null}
      </header>
      {children}
    </div>
  )
}

/** A titled part of a page. `id` is for a link that leads to it. */
export function Section({ id, title, children }: { id?: string; title: ReactNode; children?: ReactNode }) {
  return (
    <section id={id} className={styles.section}>
      <h2 className={type.typeSubhead}>{title}</h2>
      {children}
    </section>
  )
}

/** Lay children out in a wrapping row, or a column: a `tight` one where they say one thing between them. */
export function Stack({
  row = false,
  tight = false,
  children,
}: {
  row?: boolean
  tight?: boolean
  children?: ReactNode
}) {
  return <div className={row ? styles.row : tight ? styles.tight : styles.stack}>{children}</div>
}

/** Small print under a form. */
export function Note({ children }: { children?: ReactNode }) {
  return <p className={`${type.typeSmall} ${styles.note}`}>{children}</p>
}
