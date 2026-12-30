import type { ReactNode } from 'react'
import { EmptyState, EmptyStateHeading, EmptyStateText } from '@fairgarden/design/content/empty-state'
import { Alert } from '@fairgarden/design/feedback/alert'
import { Page } from '@fairgarden/id/lib/ui/Page'
import { Locale } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/_locales'
import { LocalePositions } from './_locales'

/** One of these pages with nothing on it, and why: they may not, there is no such position, or nobody can say now whether they may. */
export function Without({ code, children }: { code: number; children?: ReactNode }) {
  return (
    <Page title={<Locale.Positions />}>
      {children}
      {code === 403 || code === 404 ? (
        <EmptyState>
          <EmptyStateHeading render={<h2 />}>{code === 404 ? <LocalePositions.NoneSuch /> : <LocalePositions.NotYoursTitle />}</EmptyStateHeading>
          {code === 404 ? null : (
            <EmptyStateText>
              <LocalePositions.NotYoursNote />
            </EmptyStateText>
          )}
        </EmptyState>
      ) : code === 503 ? (
        <Alert status="warning" statusLabel={<Locale.StatusWarning />} title={<LocalePositions.UnknownTitle />}>
          <LocalePositions.UnknownNote />
        </Alert>
      ) : (
        <Alert status="danger" statusLabel={<Locale.StatusError />} title={<Locale.LoadFailed />}>
          <Locale.ErrorUnknown />
        </Alert>
      )}
    </Page>
  )
}
