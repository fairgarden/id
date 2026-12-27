import type { Colored } from '@fairgarden/id/lib/tag/colors'
import { LocaleTags } from './_locales'

/** What color somebody's tag has, and for which position or committee: two things to know of them among others. Nothing of a white one. */
export function ColorOf({ color, role }: Colored) {
  if (color === 'White') return null
  const named = { Blue: <LocaleTags.ColorBlue />, Green: <LocaleTags.ColorGreen />, Yellow: <LocaleTags.ColorYellow />, Orange: <LocaleTags.ColorOrange />, Red: <LocaleTags.ColorRed />, Purple: <LocaleTags.ColorPurple /> }
  return (
    <>
      <span>{named[color]}</span>
      {role ? (
        <span>
          <bdi>{role}</bdi>
        </span>
      ) : null}
    </>
  )
}
