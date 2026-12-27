import type { NameTagTray } from '@fairgarden/id/lib/api/schemas'
import { lengthIn } from '@fairgarden/id/lib/tag/length'
import type { Move } from '@fairgarden/id/lib/tag/trays'
import { LocaleTags } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/tags/_locales'
import { LocaleTagsTrays as LocaleTray } from './_locales'

/** How far everything was just moved, in millimeters: a sentence for each way. Nothing, where it was not. */
export function Moved({ by: { right, down }, locale }: { by: Move; locale: string }) {
  const [across, along] = [lengthIn(locale, Math.abs(right), 2), lengthIn(locale, Math.abs(down), 2)]
  return (
    <>
      {right > 0 ? <LocaleTray.MovedRight length={across} /> : right < 0 ? <LocaleTray.MovedLeft length={across} /> : null}
      {right && down ? ' ' : null}
      {down > 0 ? <LocaleTray.MovedDown length={along} /> : down < 0 ? <LocaleTray.MovedUp length={along} /> : null}
    </>
  )
}

/** How far everything is moved on a tray, for everybody here; or that nobody has looked yet whether it has to be. */
export function SavedNow({ tray: { spec, status }, locale }: { tray: NameTagTray; locale: string }) {
  if (!status.checked) return <LocaleTray.NotChecked />
  const { right, down } = spec.move
  const [across, along] = [lengthIn(locale, Math.abs(right), 2), lengthIn(locale, Math.abs(down), 2)]
  return (
    <>
      <LocaleTray.PositionNow />{' '}
      {right > 0 ? <LocaleTray.NowRight length={across} /> : right < 0 ? <LocaleTray.NowLeft length={across} /> : null}
      {right && down ? <LocaleTags.Comma /> : null}
      {down > 0 ? <LocaleTray.NowDown length={along} /> : down < 0 ? <LocaleTray.NowUp length={along} /> : null}
      {right || down ? null : <LocaleTray.NowNothing />}
    </>
  )
}
