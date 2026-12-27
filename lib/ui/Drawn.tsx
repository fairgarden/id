import type { Mark, Side } from '@fairgarden/id/lib/tag/side'

/** Where a line of words is held, by which way it is read: SVG has it by the start and the end, and not by the left and the right. */
const ANCHORS = { left: { ltr: 'start', rtl: 'end' }, right: { ltr: 'end', rtl: 'start' }, center: { ltr: 'middle', rtl: 'middle' } } as const

function Marked({ mark }: { mark: Mark }) {
  switch (mark.is) {
    case 'box':
      return <rect x={mark.x} y={mark.y} width={mark.width} height={mark.height} fill={mark.color} />
    case 'picture':
      return <image href={mark.address} x={mark.x} y={mark.y} width={mark.width} height={mark.height} />
    case 'shape':
      return <path d={mark.path} transform={`translate(${mark.x} ${mark.y}) scale(${mark.each})`} shapeRendering="crispEdges" />
    case 'words':
      return (
        <text x={mark.x} y={mark.y} fontSize={mark.tall} fontWeight={mark.weight} textAnchor={ANCHORS[mark.at][mark.from]} direction={mark.from} fill={mark.color}>
          {mark.text}
        </text>
      )
  }
}

/**
 * One side of a name tag as it is printed, by the millimeter: see
 * lib/tag/side.ts. Black on its own color or on white, whatever the page is. For
 * within a drawing.
 * Its letters are where they belong: otherwise a browser may put each at a
 * whole dot of the screen, also on paper, and over a name in large letters
 * that adds up to more than half a millimeter.
 */
export const DrawnSide = ({ side }: { side: Side }) => (
  <>
    <rect width={side.width} height={side.height} fill={side.ground ?? '#fff'} />
    <g fill="#000" textRendering="geometricPrecision">
      {side.marks.map((mark, at) => (
        <Marked key={at} mark={mark} />
      ))}
    </g>
  </>
)

/** A side by itself. */
export function Drawn({ side, label, id, className }: { side: Side; label: string; id?: string; className?: string }) {
  return (
    <svg id={id} role="img" aria-label={label} viewBox={`0 0 ${side.width} ${side.height}`} width={`${side.width}mm`} height={`${side.height}mm`} className={className}>
      <DrawnSide side={side} />
    </svg>
  )
}
