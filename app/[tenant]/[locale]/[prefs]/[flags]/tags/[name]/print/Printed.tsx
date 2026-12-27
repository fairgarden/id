'use client'

import { useText } from '@fairgarden/localization/locale'
import type { Colored } from '@fairgarden/id/lib/tag/colors'
import { inGroups, inkOver, inTurns } from '@fairgarden/id/lib/tag/page'
import { onSheet, toFold } from '@fairgarden/id/lib/tag/paper'
import { BLEED, TAG_SIZES, TAGS_A_PAGE, type TagSize } from '@fairgarden/id/lib/tag/size'
import { placesIn, type Layout, type Move, type Place } from '@fairgarden/id/lib/tag/trays'
import { LocaleTags as LocaleBatch } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/tags/[name]/_locales'
import { LocaleTags } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/tags/_locales'
import { useSides } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/tags/Organization'
import { LINE, Paper, Sheet, toMillimeters } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/tags/Sheet'
import styles from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/tags/tags.module.css'

/** What a tag says, with its words made on the server: a browser may know the months of a language by other names. */
export interface PrintedTag extends Colored {
  person: string
  address: string
  since: string | null
}

/** Where the color of a card in a tray goes: over its edges, as far as there is room. */
const overIn = (place: Place) => {
  const { left, top, width, height } = inkOver(place).within
  return { x: toMillimeters(left), y: toMillimeters(top), width: toMillimeters(width), height: toMillimeters(height) }
}
/** The same of what is this large on paper, where there is nothing in the way. */
const overAt = ({ x, y }: { x: number; y: number }, width: number, height: number) => ({ x: x - BLEED, y: y - BLEED, width: width + 2 * BLEED, height: height + 2 * BLEED })

const lines = { fill: 'none', stroke: '#767676', strokeWidth: LINE }

/** Tags on pages as they come out of the printer: nothing else of the page they are on is printed with them. */
export function Printed({ tags, on }: { tags: readonly PrintedTag[]; on: { layout: Layout; move: Move } | { kind: 'Fold' | 'Sheets'; size: TagSize } }) {
  const sidesOf = useSides()
  const [front, back] = [useText(LocaleBatch.Front), useText(LocaleBatch.Back)]
  const comma = useText(LocaleTags.Comma)
  const isColored = ({ color }: PrintedTag) => color !== 'White'
  const labelOf = (which: string, some: readonly PrintedTag[]) => `${which}: ${some.map(({ person }) => person).join(comma)}`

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
            laid={some.map((tag, place) => ({
              side: sidesOf(tag, 'Card')[which],
              x: toMillimeters(places[place].left),
              y: toMillimeters(places[place].top),
              onSide: layout.lies === 'Upright',
              over: isColored(tag) ? overIn(places[place]) : undefined,
            }))}
          />
        ))}
      </div>
    )
  }

  const { kind, size } = on
  const { width, height } = TAG_SIZES[size]
  if (kind === 'Fold') {
    return (
      <div className={`${styles.sheets} ${styles.onPaper}`}>
        <Paper margin="10mm" />
        {tags.map((tag) => {
          const sides = sidesOf(tag, size)
          const { tags: [left, right], cuts, folds, ...paper } = toFold(size, isColored(tag))
          return (
            <Sheet
              key={tag.address}
              {...paper}
              label={`${front}${comma}${back}: ${tag.person}`}
              laid={[
                // The color of both at once, so that it has no edge where it is folded.
                { side: sides.front, ...left, over: isColored(tag) ? overAt(left, 2 * width, height) : undefined },
                { side: sides.back, ...right },
              ]}
            >
              {cuts ? <path d={cuts} {...lines} /> : <rect x={left.x - LINE / 2} y={left.y - LINE / 2} width={2 * width + LINE} height={height + LINE} {...lines} />}
              <path d={folds} {...lines} strokeDasharray={cuts ? '1 0.5' : '2 2'} />
            </Sheet>
          )
        })}
      </div>
    )
  }
  return (
    <div className={`${styles.sheets} ${styles.onPaper}`} data-full="">
      <Paper margin="10mm" />
      {inGroups(tags, TAGS_A_PAGE[size]).flatMap((some, at) => {
        const hasColor = some.some(isColored)
        return (['front', 'back'] as const).map((which) => {
          const { tags: places, cuts, ...paper } = onSheet(size, some.length, which, hasColor)
          return (
            <Sheet
              key={`${which} ${at}`}
              {...paper}
              label={labelOf(which === 'front' ? front : back, some)}
              laid={some.map((tag, place) => ({
                side: sidesOf(tag, size)[which],
                ...places[place],
                cut: which === 'front' && !hasColor,
                over: isColored(tag) ? overAt(places[place], width, height) : undefined,
              }))}
            >
              {cuts ? <path d={cuts} {...lines} /> : null}
            </Sheet>
          )
        })
      })}
    </div>
  )
}
