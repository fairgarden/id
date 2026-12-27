import { BLEED, TAG_SIZES, TAGS_A_PAGE, type TagSize } from './size'

/**
 * Name tags on paper that is cut: where each is on its page, in millimeters
 * from the top left corner of what is printed on it.
 *
 * White ones lie edge to edge, each with a line around it to cut by. A color
 * would show a white edge wherever somebody cuts beside that line, so it goes
 * over the line, and what to cut by is marked outside of it. Tags are as far
 * apart then that no two colors come together where anybody cuts.
 */
export interface OnPaper {
  width: number
  height: number
  /** The top left corner of each. */
  tags: { x: number; y: number }[]
  /** What to cut from and to, as an SVG path; none where there are lines around the tags. */
  cuts?: string
}

/** Room for the lines around white ones. */
const EDGE = 1
/** How long a mark is, and how far from the color. */
const [MARK, CLEAR] = [4, 1]
const OUTSIDE = BLEED + CLEAR + MARK

/** Marks for cutting across at each of `across`, and down at each of `down`, outside of what lies between the first and the last. */
const marksAt = (across: readonly number[], down: readonly number[]): string => {
  const [left, right, top, bottom] = [Math.min(...down), Math.max(...down), Math.min(...across), Math.max(...across)]
  const beyond = OUTSIDE - MARK
  return [...down.map((x) => `M${x} ${top - OUTSIDE}v${MARK}M${x} ${bottom + beyond}v${MARK}`), ...across.map((y) => `M${left - OUTSIDE} ${y}h${MARK}M${right + beyond} ${y}h${MARK}`)].join('')
}

/** `count` of them on one page, two in a row. Turned on its long edge, the two change places: each back is then behind its front. */
export const onSheet = (size: TagSize, count: number, which: 'front' | 'back', hasColor: boolean): OnPaper => {
  const { width, height } = TAG_SIZES[size]
  const rows = TAGS_A_PAGE[size] / 2
  const [edge, apart] = hasColor ? [OUTSIDE, 2 * BLEED] : [EDGE, 0]
  const tags = Array.from({ length: count }, (_, place) => ({
    x: edge + ((which === 'front') === (place % 2 === 0) ? 0 : width + apart),
    y: edge + Math.floor(place / 2) * (height + apart),
  }))
  const page = { width: 2 * edge + 2 * width + apart, height: 2 * edge + rows * height + (rows - 1) * apart, tags }
  if (!hasColor || which === 'back') return page
  const edges = (starts: number[], long: number) => [...new Set(starts)].flatMap((start) => [start, start + long])
  return { ...page, cuts: marksAt(edges(tags.map(({ y }) => y), height), edges(tags.map(({ x }) => x), width)) }
}

/** Both sides of one beside each other, and what to fold by in the middle. */
export const toFold = (size: TagSize, hasColor: boolean): OnPaper & { folds: string } => {
  const { width, height } = TAG_SIZES[size]
  const edge = hasColor ? OUTSIDE : EDGE
  const [middle, foot] = [edge + width, edge + height]
  const page = { width: 2 * (edge + width), height: 2 * edge + height, tags: [{ x: edge, y: edge }, { x: middle, y: edge }] }
  if (!hasColor) return { ...page, folds: `M${middle} ${edge}v${height}` }
  return { ...page, cuts: marksAt([edge, foot], [edge, middle + width]), folds: `M${middle} 0v${MARK}M${middle} ${foot + OUTSIDE - MARK}v${MARK}` }
}
