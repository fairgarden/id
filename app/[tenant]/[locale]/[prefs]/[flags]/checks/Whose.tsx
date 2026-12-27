import type { DetailName } from '@fairgarden/id/lib/api/schemas'
import { DETAIL_NAMES } from '@fairgarden/id/lib/ui/Standing'
import { LocaleChecks } from './_locales'

/** Whose detail and which, where that has to be said: over a dialog, and once another may be on the page. */
export function Whose({ person, detail }: { person: string | null; detail: DetailName }) {
  return (
    <>
      {person ? <bdi>{person}</bdi> : <LocaleChecks.Nameless />} · {DETAIL_NAMES[detail]}
    </>
  )
}
