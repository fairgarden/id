import type { ReactNode } from 'react'
import { Button } from '@fairgarden/design/actions/button'
import { Alert } from '@fairgarden/design/feedback/alert'
import type { NameTagTray } from '@fairgarden/id/lib/api/schemas'
import { Link } from '@fairgarden/id/lib/link'
import type { TagColor } from '@fairgarden/id/lib/tag/colors'
import { inGroups, laidOut } from '@fairgarden/id/lib/tag/page'
import { trayOf } from '@fairgarden/id/lib/tag/trays'
import { Said } from '@fairgarden/id/lib/ui/Standing'
import type from '@fairgarden/design/utils/type.module.css'
import { Locale } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/_locales'
import { LocaleTags } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/tags/_locales'
import { Names } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/tags/Names'
import { Printing, Settings, Steps } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/tags/Steps'
import styles from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/tags/tags.module.css'
import { LocaleTags as LocaleBatch } from './_locales'

/** That nobody has seen yet whether this tray's cards are printed where they lie, with the way there, `to`: a tag costs a card. */
export function CheckFirst({ tray, to }: { tray: NameTagTray; to: string }) {
  if (tray.status.checked) return null
  return (
    <Alert
      status="warning"
      statusLabel={<Locale.StatusWarning />}
      title={<LocaleBatch.CheckFirst />}
      action={
        <Button render={<Link href={to} />} nativeButton={false}>
          <LocaleBatch.CheckPosition />
        </Button>
      }
    >
      <LocaleBatch.CheckFirstNote />
    </Alert>
  )
}

/**
 * Printing cards in a tray: whose are on which pages, and then what to do, one
 * thing after the other, with the page that each prints. `open` is how
 * somebody comes to those pages, where they aren't in front of them already.
 * With a color there is ink beside the cards too, which would be on the next:
 * they come out before their backs, and each has to go back to its own place.
 */
export function TraySteps({ tray: api, people, open }: { tray: NameTagTray; people: readonly { username: string; person: string; color: TagColor }[]; open?: ReactNode }) {
  const tray = trayOf(api.metadata.name!)
  const turns = inGroups(people, laidOut(api)!.layout.cards.length)
  const hasColor = people.some(({ color }) => color !== 'White')
  return (
    <>
      <div className={styles.group}>
        <h3 className={type.typeFieldLabel}>
          <LocaleBatch.WhichPages />
        </h3>
        <ul className={styles.pages}>
          {turns.map((some, at) => (
            <li key={at}>
              <Said>
                <LocaleBatch.PagesOf front={2 * at + 1} back={2 * at + 2} />
              </Said>{' '}
              <Names people={some} />
            </li>
          ))}
        </ul>
      </div>
      <Steps>
        {open ? <li>{open}</li> : null}
        <li>
          <LocaleBatch.StepSettings />
          <Settings tray={tray} oneByOne />
        </li>
        <li>
          <LocaleBatch.StepFill />
        </li>
        <Printing tray={tray}>
          <LocaleBatch.StepPrintFronts page={1} />
        </Printing>
        <li>{hasColor ? <LocaleBatch.StepDryWipe /> : <LocaleBatch.StepDry />}</li>
        <li>{hasColor ? <LocaleBatch.StepTurnBack page={1} /> : <LocaleBatch.StepTurn />}</li>
        <li>{hasColor ? <LocaleBatch.StepBacksWipe page={2} /> : <LocaleBatch.StepBacks page={2} />}</li>
        {turns.length > 1 ? <li>{turns.length > 2 ? <LocaleBatch.StepNextOnes front={3} back={4} /> : <LocaleBatch.StepNext front={3} back={4} />}</li> : null}
      </Steps>
    </>
  )
}
