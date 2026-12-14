'use client'

import { EmptyState, EmptyStateHeading, EmptyStateText, EmptyStateTrail } from '@fairgarden/design/content/empty-state'
import { Locale } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/_locales'

/** In place of a list of services, for someone who has signed in to none. */
export function NoServices() {
  return (
    <EmptyState>
      <EmptyStateTrail />
      <EmptyStateHeading render={<h2 />}>
        <Locale.ServicesNone />
      </EmptyStateHeading>
      <EmptyStateText>
        <Locale.ServicesNoneNote />
      </EmptyStateText>
    </EmptyState>
  )
}
