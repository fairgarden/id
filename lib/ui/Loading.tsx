'use client'

import type { ReactNode } from 'react'
import { SkeletonGroup } from '@fairgarden/design/feedback/skeleton'
import { Locale } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/_locales'

/**
 * What stands in for a part of a page on its way: that part, with a Skeleton
 * for each answer. Its page's title is there already, so it need only say
 * that there is more to come.
 */
export function Loading({ children }: { children: ReactNode }) {
  return <SkeletonGroup label={<Locale.Loading />}>{children}</SkeletonGroup>
}
