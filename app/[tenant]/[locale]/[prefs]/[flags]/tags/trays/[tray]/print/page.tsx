import { headers } from 'next/headers'
import { Alert } from '@fairgarden/design/feedback/alert'
import type { NameTagTrayList } from '@fairgarden/id/lib/api/schemas'
import { returnPageOf, tagsIn, trayPage } from '@fairgarden/id/lib/pages'
import { listNameTagTrays } from '@fairgarden/id/lib/server/api-name-tags'
import { toldIn, type Told } from '@fairgarden/id/lib/server/count-form'
import { askForPage, signInFirst } from '@fairgarden/id/lib/server/for-page'
import { lengthIn } from '@fairgarden/id/lib/tag/length'
import { laidOut } from '@fairgarden/id/lib/tag/page'
import { MOST_LINES } from '@fairgarden/id/lib/tag/check'
import { Note, Page } from '@fairgarden/id/lib/ui/Page'
import { Locale } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/_locales'
import { LocaleTags } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/tags/_locales'
import { PrintNow } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/tags/[name]/print/PrintNow'
import { toMillimeters } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/tags/Sheet'
import { NameOfTray } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/tags/trays'
import { LocaleTagsTrays as LocaleTray } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/tags/trays/[tray]/_locales'
import { Back } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/tags/trays/[tray]/Back'
import { CheckSteps } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/tags/trays/[tray]/CheckSteps'
import { Moved, SavedNow } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/tags/trays/[tray]/Moved'
import { Not } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/tags/trays/[tray]/Position'
import { Unknown } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/tags/Unknown'
import { CheckCards } from './CheckCards'
import { CountForm } from './CountForm'

// It is for whoever asks, and there without JavaScript.
export const dynamic = 'force-dynamic'

/** What became of what they sent, which this page comes back with. */
function Became({ told, locale }: { told: Told; locale: string }) {
  if ('by' in told) {
    return (
      <p>
        {told.by.right || told.by.down ? (
          <>
            <Moved by={told.by} locale={locale} /> <LocaleTray.PrintPageAgain />
          </>
        ) : (
          <LocaleTray.PositionRight />
        )}
      </p>
    )
  }
  const { why } = told
  return (
    <Alert status="danger" statusLabel={<Locale.StatusError />} title={<Locale.SaveFailed />}>
      {why === 'changed' ? <LocaleTray.CountedForNothingPage /> : why === 'missing' ? <LocaleTray.CountMissing most={MOST_LINES} /> : why === 'failed' ? <Locale.ErrorUnknown /> : <Not why={why} page locale={locale} />}
    </Alert>
  )
}

/** The card to check a tray with, to print from the browser, and what somebody counts on it: for where there is no JavaScript to make a PDF with, or to work it out. */
export default async function PrintPage({ params }: { params: Promise<{ tenant: string; locale: string; tray: string; tags?: string }> }) {
  const { tenant, locale, tray: name, tags: named } = await params
  const tags = named && tagsIn(named)
  const { code, body: trays } = await askForPage<NameTagTrayList>(listNameTagTrays, { tenant, locale, name })
  if (code === 401) return signInFirst(tenant, returnPageOf(`${trayPage(name, tags)}/print`) ?? '/tags')
  const tray = trays?.items.find(({ metadata }) => metadata.name === name)
  const placed = tray && laidOut(tray)
  const back = <Back tags={tags} print />
  if (!placed) {
    return (
      <Page title={<LocaleTray.TrayTitle />}>
        {trays ? (
          <p>
            <LocaleTray.TrayNoneSuch />
          </p>
        ) : (
          <Unknown without={code === 403 ? 'refused' : 'unknown'} />
        )}
        {back}
      </Page>
    )
  }
  const told = toldIn((await headers()).get('cookie'), tray)
  const { width, height } = placed.layout.paper
  return (
    <Page title={<NameOfTray name={name} />} lede={<LocaleTags.PrintTray width={lengthIn(locale, toMillimeters(width))} height={lengthIn(locale, toMillimeters(height))} />}>
      {told ? <Became told={told} locale={locale} /> : null}
      <p>
        <LocaleTray.PositionNote /> <LocaleTray.TrayForAll />
      </p>
      <p>
        <SavedNow tray={tray} locale={locale} />
      </p>
      <Note>
        <LocaleTray.CardSays />
      </Note>
      <CheckSteps name={name} />
      <PrintNow />
      <CheckCards {...placed} label={await LocaleTray.CheckCard.text()} />
      <CountForm tray={tray} at={trayPage(name, tags)} />
      {back}
    </Page>
  )
}
