import { Alert } from '@fairgarden/design/feedback/alert'
import type { Without } from '@fairgarden/id/lib/client/without'
import { Note } from '@fairgarden/id/lib/ui/Page'
import { Locale } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/_locales'
import { LocaleChecks } from './_locales'

/** That there is nothing to show, and why. */
export function Unknown({ without }: { without: Without }) {
  if (without === 'unknown') {
    return (
      <Alert status="warning" statusLabel={<Locale.StatusWarning />} title={<LocaleChecks.UnknownTitle />}>
        <LocaleChecks.UnknownNote />
      </Alert>
    )
  }
  return <Note>{{ refused: <LocaleChecks.NotYours />, unproven: <Locale.ChecksUnproven />, gone: <LocaleChecks.Gone /> }[without]}</Note>
}
