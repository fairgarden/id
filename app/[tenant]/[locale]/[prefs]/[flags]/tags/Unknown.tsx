import type { ReactNode } from 'react'
import { Alert } from '@fairgarden/design/feedback/alert'
import type { Without } from '@fairgarden/id/lib/client/without'
import { Note } from '@fairgarden/id/lib/ui/Page'
import { Locale } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/_locales'
import { LocaleTags } from './_locales'

/** What can't be found out right now of name tags, for somebody who may make them: who is a member, or what color a tag has. */
export type NotKnown = 'members' | 'color'
/** That, in words. */
export const NOT_KNOWN: Record<NotKnown, ReactNode> = { members: <LocaleTags.UnknownMembers />, color: <LocaleTags.UnknownColor /> }
const CAUSES: Partial<Record<string, NotKnown>> = { MembershipUnknown: 'members', ColorUnknown: 'color' }
/** Which of them the reasons are that the API gave; none of them, for any other. */
export const notKnownBy = (reasons: readonly (string | undefined)[] = []): NotKnown | undefined => reasons.flatMap((reason) => (reason && CAUSES[reason]) || [])[0]

/** Another reason than that it can't be told whether they may. */
export type WithoutTags = Without | NotKnown

/** That there is nothing to show, and why. */
export function Unknown({ without }: { without: WithoutTags }) {
  if (without === 'unknown' || without === 'members' || without === 'color') {
    return (
      <Alert status="warning" statusLabel={<Locale.StatusWarning />} title={<LocaleTags.UnknownTitle />}>
        {{ unknown: <LocaleTags.UnknownNote />, ...NOT_KNOWN }[without]}
      </Alert>
    )
  }
  return <Note>{{ refused: <LocaleTags.NotYours />, unproven: <LocaleTags.Unproven />, gone: <LocaleTags.NoneSuch /> }[without]}</Note>
}
