'use client'

import { useText } from '@fairgarden/localization/locale'
import { inGroups, inTurns } from '@fairgarden/id/lib/tag/page'
import { TAG_SIZES, TAGS_A_PAGE, type TagSize } from '@fairgarden/id/lib/tag/size'
import { placesIn, type Layout, type Move } from '@fairgarden/id/lib/tag/trays'
import { LocaleTags as LocaleBatch } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/tags/[name]/_locales'
import { useSides } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/tags/Organization'
import { LINE, Paper, Sheet, toMillimeters } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/tags/Sheet'
import styles from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/tags/tags.module.css'

/** What a tag says, with its words made on the server: a browser may know the months of a language by other names. */
export interface PrintedTag {
  person: string
  address: string
  since: string | null
}

/** Tags on pages as they come out of the printer: nothing else of the page they are on is printed with them. */
export function Printed({ tags, on }: { tags: readonly PrintedTag[]; on: { layout: Layout; move: Move } | { kind: 'Fold' | 'Sheets'; size: TagSize } }) {
  const sidesOf = useSides()
  const [front, back] = [useText(LocaleBatch.Front), useText(LocaleBatch.Back)]
  const labelOf = (which: string, some: readonly PrintedTag[]) => `${which}: ${some.map(({ person }) => person).join(', ')}`

  if ('layout' in on) {
    const { layout, move } = on
    const [width, height] = [toMillimeters(layout.paper.width), toMillimeters(layout.paper.height)]
    const places = placesIn(layout, move)
    return (
      <div className={`${styles.sheets} ${styles.onPaper}`} data-full="">
        <Paper size={`${layout.paper.width}pt ${layout.paper.height}pt`} margin="0" />
        {inTurns(tags, places.length).map(({ which, some }, page) => (
          <Sheet
            key={page}
            width={width}
            height={height}
            label={labelOf(which === 'front' ? front : back, some)}
            laid={some.map((tag, place) => ({ side: sidesOf(tag, 'Card')[which], x: toMillimeters(places[place].left), y: toMillimeters(places[place].top), onSide: layout.lies === 'Upright' }))}
          />
        ))}
      </div>
    )
  }

  const { kind, size } = on
  const { width, height } = TAG_SIZES[size]
  // Room for the lines around them.
  const EDGE = 1
  if (kind === 'Fold') {
    return (
      <div className={`${styles.sheets} ${styles.onPaper}`}>
        <Paper margin="10mm" />
        {tags.map((tag) => {
          const sides = sidesOf(tag, size)
          return (
            <Sheet
              key={tag.address}
              width={2 * width + 2 * EDGE}
              height={height + 2 * EDGE}
              label={`${front}, ${back}: ${tag.person}`}
              laid={[
                { side: sides.front, x: EDGE, y: EDGE },
                { side: sides.back, x: EDGE + width, y: EDGE },
              ]}
            >
              <rect x={EDGE - LINE / 2} y={EDGE - LINE / 2} width={2 * width + LINE} height={height + LINE} fill="none" stroke="#767676" strokeWidth={LINE} />
              <path d={`M${EDGE + width} ${EDGE}v${height}`} stroke="#767676" strokeWidth={LINE} strokeDasharray="2 2" />
            </Sheet>
          )
        })}
      </div>
    )
  }
  const rows = TAGS_A_PAGE[size] / 2
  return (
    <div className={`${styles.sheets} ${styles.onPaper}`} data-full="">
      <Paper margin="10mm" />
      {inGroups(tags, TAGS_A_PAGE[size]).flatMap((some, at) =>
        // Turned on its long edge, the two in a row change places: each back is then behind its front.
        (['front', 'back'] as const).map((which) => (
          <Sheet
            key={`${which} ${at}`}
            width={2 * width + 2 * EDGE}
            height={rows * height + 2 * EDGE}
            label={labelOf(which === 'front' ? front : back, some)}
            laid={some.map((tag, place) => ({
              side: sidesOf(tag, size)[which],
              x: EDGE + ((which === 'front') === (place % 2 === 0) ? 0 : width),
              y: EDGE + Math.floor(place / 2) * height,
              cut: which === 'front',
            }))}
          />
        ))
      )}
    </div>
  )
}
