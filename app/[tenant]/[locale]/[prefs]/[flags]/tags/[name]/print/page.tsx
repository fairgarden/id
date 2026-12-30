import { Link as TextLink } from '@fairgarden/design/actions/link'
import type { NameTagBatch, NameTagTrayList } from '@fairgarden/id/lib/api/schemas'
import { Link } from '@fairgarden/id/lib/link'
import { returnPageOf, trayPage } from '@fairgarden/id/lib/pages'
import { listNameTagTrays, readNameTagBatch } from '@fairgarden/id/lib/server/api-name-tags'
import { askForPage, signInFirst } from '@fairgarden/id/lib/server/for-page'
import { monthIn } from '@fairgarden/id/lib/tag/month'
import { lengthIn } from '@fairgarden/id/lib/tag/length'
import { laidOut } from '@fairgarden/id/lib/tag/page'
import { Page } from '@fairgarden/id/lib/ui/Page'
import { Locale } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/_locales'
import { LocaleTags as LocaleBatch } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/tags/[name]/_locales'
import { LocaleTags } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/tags/_locales'
import { CheckFirst, TraySteps } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/tags/[name]/TraySteps'
import { NamesOrCount } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/tags/Names'
import { toMillimeters } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/tags/Sheet'
import { notKnownBy, Unknown } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/tags/Unknown'
import { Printed } from './Printed'
import { PrintTags } from './PrintTags'

// It is for whoever asks, and there without JavaScript.
export const dynamic = 'force-dynamic'

type Params = Promise<{ tenant: string; locale: string; name: string }>

/**
 * Name tags to print from the browser, at the size they are: on paper, or
 * where there is no JavaScript to make a PDF with, in a printer's tray as
 * well. Only what would be printed now is here; nothing else of the page
 * comes out of the printer.
 */
export default async function PrintPage({ params }: { params: Params }) {
  const asked = await params
  const [{ code, body: batch, reasons }, { body: trays }] = await Promise.all([askForPage<NameTagBatch>(readNameTagBatch, asked), askForPage<NameTagTrayList>(listNameTagTrays, asked)])
  if (code === 401) return signInFirst(asked.tenant, returnPageOf(`/tags/${asked.name}/print`) ?? '/tags')
  const all = (
    <p>
      <TextLink render={<Link href="/tags" />}>
        <LocaleBatch.AllTags />
      </TextLink>
    </p>
  )
  if (!batch || !trays) {
    return (
      <Page title={<Locale.NameTags />}>
        {code === 404 ? (
          <p>
            <LocaleTags.NoneSuch />
          </p>
        ) : (
          <Unknown without={code === 403 ? 'refused' : (notKnownBy(reasons) ?? 'unknown')} />
        )}
        {all}
      </Page>
    )
  }
  const { locale } = asked
  const { on } = batch.spec
  const { tags, outdated, impossible } = batch.status
  const others = [...outdated, ...impossible]
  const printed = await Promise.all(
    tags.map(async ({ person, address, memberSince, color, role }) => ({ person, address, color, role, since: memberSince && (await LocaleTags.MemberSince.text({ month: monthIn(locale, memberSince) })) }))
  )
  const tray = on.kind === 'Tray' ? trays.items.find(({ metadata }) => metadata.name === on.tray) : undefined
  // Pictures are for a program. Here they are on paper, on both sides.
  const placed = tray && laidOut(tray)
  const hasColor = tags.some(({ color }) => color !== 'White')
  const how = placed ?? ('size' in on ? on : { kind: 'Sheets' as const, size: 'Card' as const })
  return (
    <Page
      title={<Locale.NameTags />}
      lede={
        placed ? (
          <LocaleTags.PrintTray width={lengthIn(locale, toMillimeters(placed.layout.paper.width))} height={lengthIn(locale, toMillimeters(placed.layout.paper.height))} />
        ) : 'kind' in how && how.kind === 'Fold' ? (
          <>
            <LocaleBatch.PrintFold /> {hasColor ? <LocaleBatch.MarksFold /> : null}
          </>
        ) : (
          <>
            <LocaleBatch.PrintSheets /> {hasColor ? <LocaleBatch.MarksSheets /> : null}
          </>
        )
      }
    >
      {others.length > 0 ? (
        <p>
          <LocaleBatch.ImpossibleNote /> <NamesOrCount people={others} />
        </p>
      ) : null}
      {printed.length > 0 && placed ? (
        <>
          <CheckFirst tray={tray} to={`${trayPage(tray.metadata.name!, asked.name)}/print`} />
          <TraySteps tray={tray} people={tags} />
        </>
      ) : null}
      <PrintTags batch={asked.name} usernames={tags.map(({ username }) => username)} />
      {printed.length > 0 ? <Printed tags={printed} on={how} /> : null}
      {all}
    </Page>
  )
}
