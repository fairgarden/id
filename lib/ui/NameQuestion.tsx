import { Alert } from '@fairgarden/design/feedback/alert'
import type { AskedAbout } from '@fairgarden/id/lib/client/preferred-name'
import { Locale } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/_locales'

/**
 * Whether people call them what they typed. Over the button they pressed,
 * which is where they are looking, and what says yes. It is read out as it
 * comes, since nothing else tells somebody who cannot see it that nothing was
 * sent.
 */
export function NameQuestion({ asked }: { asked: AskedAbout | undefined }) {
  if (!asked) return null
  return (
    <Alert key={asked.name} role="alert" status="info" statusLabel={<Locale.StatusInformation />} title={<Locale.PreferredNameAsk name={asked.name} />}>
      <Locale.PreferredNameAskNote action={asked.action} />
    </Alert>
  )
}
