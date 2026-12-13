'use client'

import type from '@fairgarden/design/utils/type.module.css'
import type { Grant } from '@fairgarden/id/lib/api/schemas'
import { LogoPicture } from './LogoPicture'
import styles from './service-mark.module.css'

/** A service's logo, or the first letter of its name where it has none. */
export function ServiceMark({ name, logo }: Pick<Grant['status']['client'], 'name' | 'logo'>) {
  if (logo) return <LogoPicture logo={logo} className={styles.logo} />
  return (
    <span className={`${type.typeH2} ${styles.initial}`} aria-hidden="true">
      {[...name][0]}
    </span>
  )
}
