'use client'

import type { ReactNode } from 'react'
import type from '@fairgarden/design/utils/type.module.css'
import { isMark, logoPath, type Brand, type LogoImage } from '@fairgarden/id/lib/brand'
import { useHref } from '@fairgarden/id/lib/link'
import { LogoPicture } from './LogoPicture'
import styles from './brand-mark.module.css'

/** The logo in the bar, and what it stands for: the site, and this service on it. */
export function BrandMark({ logo, name }: { logo: Brand['logo']; name: string }) {
  const toHref = useHref()
  const words = (children: ReactNode) => <span className={`${type.typeKicker} ${styles.name}`}>{children}</span>
  if (!logo) return words(name)

  const { light, dark } = logo
  const image = ({ file, ...size }: LogoImage) => ({ ...size, url: toHref(logoPath({ file, ...size })) })
  const picture = <LogoPicture logo={{ light: image(light), dark: dark ? image(dark) : null }} />
  if (!isMark(light)) return picture
  return (
    <span className={styles.lockup}>
      {picture}
      {words(name)}
    </span>
  )
}
