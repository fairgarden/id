import type { ReactNode } from 'react'
import { IndexRows, IndexRowsList } from '@fairgarden/design/content/index-rows'
import styles from './rows.module.css'

/** Rows with a rule between two, in a Section. There is none under the last: the next part of the page begins with one. */
export const Rows = ({ children }: { children: ReactNode }) => (
  <IndexRows kind="article" render={<div />}>
    <IndexRowsList className={styles.rows}>{children}</IndexRowsList>
  </IndexRows>
)
