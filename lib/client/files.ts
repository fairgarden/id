import { pdfOf } from '@fairgarden/id/lib/tag/pdf'
import { checkPage, tagPages } from '@fairgarden/id/lib/tag/page'
import { pngOf } from '@fairgarden/id/lib/tag/picture'
import type { Side } from '@fairgarden/id/lib/tag/side'
import type { Layout, Move } from '@fairgarden/id/lib/tag/trays'
import { zipOf } from '@fairgarden/id/lib/tag/zip'
import { keep, paint } from './paint'

/** The files that name tags are printed from. They are made here, in the browser, and sent nowhere. */

export interface Sides {
  front: Side
  back: Side
}

/** A PDF for a tray: the fronts of the first cards and then their backs, each where its front was, and so on with the next. */
export const keepTags = async (name: string, { layout, move }: { layout: Layout; move: Move }, tags: readonly Sides[]): Promise<void> => {
  const painted = await paint([...tags.map(({ front }) => front), ...tags.map(({ back }) => back)])
  const pictures = tags.map((_, at) => ({ front: painted[at], back: painted[tags.length + at] }))
  keep(pdfOf(tagPages(layout, move, pictures)), `${name}.pdf`, 'application/pdf')
}

/** One page of cards to check a tray with. */
export const keepCheck = async (name: string, { layout, move }: { layout: Layout; move: Move }, sides: readonly Side[]): Promise<void> =>
  keep(pdfOf([checkPage(layout, move, await paint(sides))]), `${name}.pdf`, 'application/pdf')

/** Pictures: one by itself, or several in one file. */
export const keepPictures = async (name: string, sides: readonly { name: string; side: Side }[]): Promise<void> => {
  const painted = await paint(sides.map(({ side }) => side))
  if (sides.length === 1) return keep(pngOf(painted[0]), `${sides[0].name}.png`, 'image/png')
  keep(zipOf(painted.map((picture, at) => ({ name: `${sides[at].name}.png`, bytes: pngOf(picture) }))), `${name}.zip`, 'application/zip')
}
