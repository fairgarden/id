import { tagsIn } from '@fairgarden/id/lib/pages'
import { TrayPage } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/tags/trays/[tray]/TrayPage'

/** A tray, from name tags that somebody is about to print in it: it leads back to them. */
export default async function Page({ params }: { params: Promise<{ tray: string; tags: string }> }) {
  const { tray, tags: named } = await params
  return <TrayPage tray={tray} tags={tagsIn(named)} />
}
