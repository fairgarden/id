'use client'

import type { ReactNode } from 'react'
import { Breadcrumb } from '@fairgarden/design/navigation/breadcrumb'
import { Link } from '@fairgarden/id/lib/link'
import { useText } from '@fairgarden/localization/locale'
import { Locale } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/_locales'
import { LocalePositions as LocalePosition } from './_locales'

/** The way back from one position to all of them, and from a question about it to that. */
export function Trail({ position, current }: { position?: { title: string; href: string }; current: ReactNode }) {
  const label = useText(LocalePosition.Trail)
  return <Breadcrumb aria-label={label} items={[{ label: <Locale.Positions />, href: '/positions' }, ...(position ? [{ label: <bdi>{position.title}</bdi>, href: position.href }] : [])]} current={current} overflowLabel={<LocalePosition.TrailMore />} renderLink={(href) => <Link href={href} />} />
}
