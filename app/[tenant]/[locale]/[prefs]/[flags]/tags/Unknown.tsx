import { Alert } from '@fairgarden/design/feedback/alert'
import type { Without } from '@fairgarden/id/lib/client/without'
import { Note } from '@fairgarden/id/lib/ui/Page'
import { Locale } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/_locales'
import { LocaleTags } from './_locales'

/** Or of name tags, that nobody can say now who is a member: another reason than that it can't be told whether they may. */
export type WithoutTags = Without | 'members'

/** That there is nothing to show, and why. */
export function Unknown({ without }: { without: WithoutTags }) {
  if (without === 'unknown' || without === 'members') {
    return (
      <Alert status="warning" statusLabel={<Locale.StatusWarning />} title={<LocaleTags.UnknownTitle />}>
        {without === 'members' ? <LocaleTags.UnknownMembers /> : <LocaleTags.UnknownNote />}
      </Alert>
    )
  }
  return <Note>{{ refused: <LocaleTags.NotYours />, unproven: <LocaleTags.Unproven />, gone: <LocaleTags.NoneSuch /> }[without]}</Note>
}
