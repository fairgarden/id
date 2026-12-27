import type { ReactNode } from 'react'
import { trayOf } from '@fairgarden/id/lib/tag/trays'
import { LocaleTags } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/tags/_locales'
import { Printing, Settings, Steps } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/tags/Steps'
import { LocaleTagsTrays as LocaleTray } from './_locales'

/** Printing the card to check a tray with, and what to make of it. `open` is how somebody comes to that page, where it isn't in front of them already: a file, which is as it was when it was made, while a page is made anew. */
export function CheckSteps({ name, open }: { name: string; open?: ReactNode }) {
  const tray = trayOf(name)
  return (
    <Steps>
      {open ? <li>{open}</li> : null}
      <li>
        <LocaleTray.CheckPaper />
      </li>
      <li>
        <LocaleTray.CheckSettings />
        <Settings tray={tray} />
      </li>
      <li>
        <LocaleTray.CheckFill />
      </li>
      <Printing tray={tray}>
        <LocaleTray.StepPrint />
      </Printing>
      <li>
        <LocaleTray.CheckWipe />
      </li>
      <li>
        <LocaleTray.CheckCount />
      </li>
      <li>
        {open ? <LocaleTray.CheckAgain /> : <LocaleTray.CheckPageAgain />}
      </li>
    </Steps>
  )
}
