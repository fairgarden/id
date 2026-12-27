import type { ReactNode } from 'react'
import { SpecList, SpecListItem } from '@fairgarden/design/data/spec-list'
import type { Tray } from '@fairgarden/id/lib/tag/trays'
import { Note } from '@fairgarden/id/lib/ui/Page'
import { LocaleTags } from './_locales'
import styles from './tags.module.css'

/** What a printer's driver calls something: read as English, whatever the page is in. */
const Quoted = ({ children }: { children: string }) => (
  <bdi lang="en" translate="no">
    {children}
  </bdi>
)

/** What to choose in the printer's settings. Nothing is known of a tray of their own. `oneByOne`: only some of the pages are printed at a time. */
export function Settings({ tray, oneByOne = false }: { tray: Tray | undefined; oneByOne?: boolean }) {
  return (
    <div className={`${styles.group} ${styles.settings}`}>
      <SpecList>
        {tray ? (
          <>
            <SpecListItem label={<LocaleTags.SettingPaper />}>
              <Quoted>{tray.settings.paper}</Quoted>
            </SpecListItem>
            {tray.settings.feed ? (
              <SpecListItem label={<LocaleTags.SettingFeed />}>
                <Quoted>{tray.settings.feed}</Quoted>
              </SpecListItem>
            ) : null}
            <SpecListItem label={<LocaleTags.SettingKind />}>{tray.settings.under ? <LocaleTags.SettingUnder kind={tray.settings.kind} menu={tray.settings.under} /> : <Quoted>{tray.settings.kind}</Quoted>}</SpecListItem>
            {tray.settings.paper === 'A4' ? (
              <SpecListItem label={<LocaleTags.SettingBorderless />}>
                <LocaleTags.Off />
              </SpecListItem>
            ) : null}
          </>
        ) : null}
        <SpecListItem label={<LocaleTags.SettingScale />}>100%</SpecListItem>
        {oneByOne ? (
          <SpecListItem label={<LocaleTags.SettingPages />}>
            <LocaleTags.OneByOne />
          </SpecListItem>
        ) : null}
      </SpecList>
      {tray?.name.startsWith('Canon') ? (
        <Note>
          <LocaleTags.CanonHint />
        </Note>
      ) : null}
    </div>
  )
}

/** Having one page printed in a tray: when and how it goes in differs by the printer. `children` is what to print. */
export function Printing({ tray, children }: { tray: Tray | undefined; children: ReactNode }) {
  const print = <li>{children}</li>
  switch (tray?.enters) {
    case 'OutputTray':
    case 'DoorClosed':
      return (
        <>
          <li>{tray.enters === 'OutputTray' ? <LocaleTags.StepOutputTray /> : <LocaleTags.StepDoorClosed />}</li>
          {print}
          <li>
            <LocaleTags.StepWhenScreenAsks />
          </li>
        </>
      )
    case 'SlotAndLight':
    case 'SlotStill':
      return (
        <>
          <li>
            <LocaleTags.StepOpenSlot />
          </li>
          <li>{tray.enters === 'SlotStill' ? <LocaleTags.StepWaitLong /> : <LocaleTags.StepWait />}</li>
          <li>{tray.enters === 'SlotStill' ? <LocaleTags.StepInsertStraight /> : <LocaleTags.StepInsert />}</li>
          {print}
          {tray.enters === 'SlotAndLight' ? (
            <li>
              <LocaleTags.StepYellowLight />
            </li>
          ) : null}
        </>
      )
    default:
      return (
        <>
          {print}
          <li>
            <LocaleTags.StepWhenAsked />
          </li>
        </>
      )
  }
}

/** One thing each, in the order that they are done. */
export const Steps = ({ children }: { children: ReactNode }) => <ol className={styles.steps}>{children}</ol>
