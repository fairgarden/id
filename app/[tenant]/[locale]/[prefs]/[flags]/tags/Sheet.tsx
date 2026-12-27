import { useId, type ReactNode } from 'react'
import type { Side } from '@fairgarden/id/lib/tag/side'
import { INCH, POINTS } from '@fairgarden/id/lib/tag/size'
import { DrawnSide } from '@fairgarden/id/lib/ui/Drawn'
import styles from './tags.module.css'

interface Box {
  x: number
  y: number
  width: number
  height: number
}

/** Part of a page that a side is on: `x` and `y` of its top left corner, in millimeters. On its side, its top edge is to the left. */
interface Laid {
  side: Side
  x: number
  y: number
  onSide?: boolean
  /** With a line around it to cut by. */
  cut?: boolean
  /** How much of it is printed, where that isn't all. */
  within?: Box
  /** Where its color goes, which is over its edges. */
  over?: Box
}

/** How wide a line to cut or fold by is. It goes around a tag, which measures what it says. */
export const LINE = 0.2

export const toMillimeters = (points: number) => (points / POINTS) * INCH

/**
 * One drawing for a page, or for as much of it as belongs together, by the
 * millimeter. On a screen it is as wide as there is room for.
 */
export function Sheet({ width, height, label, laid, children }: { width: number; height: number; label: string; laid: readonly Laid[]; children?: ReactNode }) {
  const id = useId()
  return (
    <svg role="img" aria-label={label} viewBox={`0 0 ${width} ${height}`} width={`${width}mm`} height={`${height}mm`} className={styles.sheet}>
      <rect width={width} height={height} fill="#fff" />
      {laid.map(({ side, x, y, onSide, cut, within, over }, at) => (
        <g key={at} clipPath={within && `url(#${id}-${at})`}>
          {within ? (
            <clipPath id={`${id}-${at}`}>
              <rect {...within} />
            </clipPath>
          ) : null}
          {over ? <rect {...over} fill={side.ground} /> : null}
          <g transform={onSide ? `translate(${x} ${y + side.width}) rotate(-90)` : `translate(${x} ${y})`}>
            <DrawnSide side={side} />
            {cut ? <rect x={-LINE / 2} y={-LINE / 2} width={side.width + LINE} height={side.height + LINE} fill="none" stroke="#767676" strokeWidth={LINE} /> : null}
          </g>
        </g>
      ))}
      {children}
    </svg>
  )
}

/** The paper of the page, for a browser's print window. It goes with the page. */
export const Paper = ({ size, margin }: { size?: string; margin: string }) => <style>{`@page { ${size ? `size: ${size}; ` : ''}margin: ${margin} }`}</style>
