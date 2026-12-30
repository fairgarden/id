import { TrayPage } from './TrayPage'

/** One of the few trays there are, or the organization's own. */
export default async function Page({ params }: { params: Promise<{ tray: string }> }) {
  const { tray } = await params
  return <TrayPage tray={tray} />
}
