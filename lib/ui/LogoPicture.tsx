'use client'

import type { BrandLogo } from '@fairgarden/id/lib/api/schemas'
import { isMark } from '@fairgarden/id/lib/brand'
import { useIndicators } from '@fairgarden/id/lib/link'
import styles from './logo-picture.module.css'

/**
 * A logo, as tall as what holds it lets it be. Its proportions are known from
 * the first paint, so nothing moves when it loads. What it says is beside it
 * in words, so it has none of its own.
 *
 * On a dark page it is the logo's dark picture. A logo without one was drawn
 * for paper, so it is set on a plate of it rather than sink into the ground.
 */
export function LogoPicture({ logo: { light, dark }, className }: { logo: BrandLogo; className?: string }) {
  const { theme } = useIndicators().prefs
  const shown = theme === 'dark' && dark ? dark : light
  const plate = dark ? undefined : isMark(light) ? styles.disc : styles.plate
  const image = (
    // Never optimized: it is small, its URL is kept for good, and an SVG stays one.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      className={[styles.logo, plate, className].filter(Boolean).join(' ')}
      src={shown.url}
      width={shown.width}
      height={shown.height}
      alt=""
    />
  )
  // No theme chosen: the page follows the device, and so does this.
  if (!dark || theme !== undefined) return image
  return (
    <picture className={styles.picture}>
      <source media="(prefers-color-scheme: dark)" srcSet={dark.url} width={dark.width} height={dark.height} />
      {image}
    </picture>
  )
}
