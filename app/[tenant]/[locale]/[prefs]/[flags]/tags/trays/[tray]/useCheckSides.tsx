'use client'

import { useLocale } from '@fairgarden/id/lib/link'
import { checkOf } from '@fairgarden/id/lib/tag/check'
import { lengthIn } from '@fairgarden/id/lib/tag/length'
import type { Side } from '@fairgarden/id/lib/tag/side'
import { placesIn, QUARTERS, type Layout, type Move, type Place } from '@fairgarden/id/lib/tag/trays'
import { withoutIsolates } from '@fairgarden/id/lib/tag/words'
import { useText } from '@fairgarden/localization/locale'
import { LocaleTags } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/tags/_locales'
import { LocaleTagsTrays as LocaleTray } from './_locales'

/** How far everything is moved, in the words of the page, as a line on the card: see `SavedNow`. */
const usePosition = ({ right, down }: Move): string => {
  const locale = useLocale()
  const [across, along] = [right, down].map((move) => lengthIn(locale, Math.abs(move) / QUARTERS, 2))
  const [toRight, toLeft] = [useText(LocaleTray.NowRight, { length: across }), useText(LocaleTray.NowLeft, { length: across })]
  const [toFoot, toTop] = [useText(LocaleTray.NowDown, { length: along }), useText(LocaleTray.NowUp, { length: along })]
  const [nothing, comma] = [useText(LocaleTray.NowNothing), useText(LocaleTags.Comma)]
  const ways = [...(right ? [right > 0 ? toRight : toLeft] : []), ...(down ? [down > 0 ? toFoot : toTop] : [])]
  return withoutIsolates(`${useText(LocaleTray.CardPosition)} ${ways.join(comma) || nothing}`)
}

/** The card to check a tray with, for each place in it: where that is, and what is on it. */
export const useCheckSides = ({ layout, move }: { layout: Layout; move: Move }): (() => { place: Place; side: Side }[]) => {
  const words = {
    left: useText(LocaleTray.EdgeLeft),
    right: useText(LocaleTray.EdgeRight),
    top: useText(LocaleTray.EdgeTop),
    bottom: useText(LocaleTray.EdgeBottom),
    edge: useText(LocaleTray.EdgeOfTag),
    count: useText(LocaleTray.CountLines),
    position: usePosition(move),
  }
  return () => placesIn(layout, move).map((place) => ({ place, side: checkOf(place, layout.lies, words) }))
}
