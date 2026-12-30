'use client'

import { useMemo, useState } from 'react'
import { Skeleton } from '@fairgarden/design/feedback/skeleton'
import type { NameTagTray, NameTagTrayList } from '@fairgarden/id/lib/api/schemas'
import type { Call } from '@fairgarden/id/lib/client/api'
import { useAccess } from '@fairgarden/id/lib/client/checking'
import { keepCheck } from '@fairgarden/id/lib/client/files'
import { withoutIt, type Without } from '@fairgarden/id/lib/client/without'
import { trayPage } from '@fairgarden/id/lib/pages'
import { laidOut } from '@fairgarden/id/lib/tag/page'
import { OWN_TRAY } from '@fairgarden/id/lib/tag/trays'
import { Loading } from '@fairgarden/id/lib/ui/Loading'
import { Section } from '@fairgarden/id/lib/ui/Page'
import { SignedIn } from '@fairgarden/id/lib/ui/SignedIn'
import { LocaleTags } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/tags/_locales'
import { Download } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/tags/Download'
import { useTrayNames } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/tags/trays'
import { PrintWithout } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/tags/PrintWithout'
import { Unknown } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/tags/Unknown'
import { LocaleTagsTrays as LocaleTray } from './_locales'
import { Back } from './Back'
import { CheckSteps } from './CheckSteps'
import { Measures } from './Measures'
import { Position } from './Position'
import { useCheckSides } from './useCheckSides'

type Loaded = { trays?: NameTagTray[]; without?: Without }
const loadWith = (access: ReturnType<typeof useAccess>) => (call: Call): Promise<Loaded> => call<NameTagTrayList>('nametagtrays').then(({ items }) => ({ trays: items }), withoutIt(access))

/** The card to check a tray with, how it is printed, and what comes of it. */
function Checking({ tray, placed, onChanged }: { tray: NameTagTray; placed: NonNullable<ReturnType<typeof laidOut>>; onChanged: (tray: NameTagTray) => void }) {
  const sides = useCheckSides(placed)
  const name = tray.metadata.name!
  /** For where everything is now, wherever it is pressed. */
  const download = (solid: boolean) => (
    <Download solid={solid} make={() => keepCheck(`check-${name}`, placed, sides().map(({ side }) => side))}>
      <LocaleTray.DownloadCheck />
    </Download>
  )
  return (
    <Section title={<LocaleTray.Position />}>
      <p>
        <LocaleTray.PositionNote />
      </p>
      <div>{download(true)}</div>
      <CheckSteps name={name} open={<LocaleTags.StepOpen />} />
      <Position tray={tray} again={download(false)} onChanged={onChanged} />
    </Section>
  )
}

function Tray({ name, trays, tags }: { name: string; trays: NameTagTray[]; tags?: string }) {
  const names = useTrayNames()
  const [tray, setTray] = useState(trays.find(({ metadata }) => metadata.name === name))
  const isOwn = name === OWN_TRAY
  /** Not before one of their own is measured. */
  const placed = tray && laidOut(tray)
  if (!tray && !isOwn) {
    return (
      <>
        <p>
          <LocaleTray.TrayNoneSuch />
        </p>
        <Back tags={tags} />
      </>
    )
  }
  return (
    <>
      <Section title={names[name]}>
        {isOwn ? null : (
          <p>
            <LocaleTray.TraySource />
          </p>
        )}
        <p>
          <LocaleTray.TrayForAll />
        </p>
        {isOwn ? <Measures tray={tray} onChanged={setTray} /> : null}
      </Section>
      {tray && placed ? <Checking tray={tray} placed={placed} onChanged={setTray} /> : null}
      <Back tags={tags} />
    </>
  )
}

/** One tray: a card to see by whether everything is printed where the cards lie, and how far to move it. For one of their own, where they do. `tags` are those that somebody came from. */
export function TrayPage({ tray, tags }: { tray: string; tags?: string }) {
  const access = useAccess()
  const load = useMemo(() => loadWith(access), [access])
  return (
    <SignedIn
      page="/tags"
      at={trayPage(tray, tags)}
      title={<LocaleTray.TrayTitle />}
      without={<PrintWithout to={`${trayPage(tray, tags)}/print`} />}
      load={load}
      loading={() => (
        <Loading>
          <Section title={<Skeleton width="16ch" />}>
            <Skeleton width="24ch" />
          </Section>
        </Loading>
      )}
    >
      {({ trays, without }) => (trays ? <Tray name={tray} trays={trays} tags={tags} /> : <Unknown without={without!} />)}
    </SignedIn>
  )
}
