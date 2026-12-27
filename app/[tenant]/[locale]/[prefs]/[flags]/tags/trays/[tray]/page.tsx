import { trayPage } from '@fairgarden/id/lib/pages'
import { NoScript } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/tags/NoScript'
import { TrayPage } from './TrayPage'

/** One of the few trays there are, or the organization's own. */
export default async function Page({ params }: { params: Promise<{ tray: string }> }) {
  const { tray } = await params
  return (
    <>
      <NoScript to={`${trayPage(tray)}/print`} />
      <TrayPage tray={tray} />
    </>
  )
}
