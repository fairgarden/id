'use client'

import { BLEED } from '@fairgarden/id/lib/tag/size'
import type { Layout, Move } from '@fairgarden/id/lib/tag/trays'
import { Paper, Sheet, toMillimeters } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/tags/Sheet'
import styles from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/tags/tags.module.css'
import { useCheckSides } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/tags/trays/[tray]/useCheckSides'

/** The cards to check a tray with, on a page as it comes out of the printer: the same as in the PDF. */
export function CheckCards({ layout, move, label }: { layout: Layout; move: Move; label: string }) {
  const sides = useCheckSides({ layout, move })
  const { width, height } = layout.paper
  return (
    <div className={`${styles.sheets} ${styles.onPaper}`} data-full="">
      <Paper size={`${width}pt ${height}pt`} margin="0" />
      <Sheet
        width={toMillimeters(width)}
        height={toMillimeters(height)}
        label={label}
        laid={sides().map(({ side, place: { left, top, width: wide, height: tall, rooms } }) => ({
          side,
          x: toMillimeters(left) - BLEED,
          y: toMillimeters(top) - BLEED,
          within: { x: toMillimeters(left - rooms.left), y: toMillimeters(top - rooms.top), width: toMillimeters(rooms.left + wide + rooms.right), height: toMillimeters(rooms.top + tall + rooms.bottom) },
        }))}
      />
    </div>
  )
}
