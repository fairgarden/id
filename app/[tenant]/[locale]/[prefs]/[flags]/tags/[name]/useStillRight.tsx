import type { ReactNode } from 'react'
import type { NameTagBatch } from '@fairgarden/id/lib/api/schemas'
import { useApi } from '@fairgarden/id/lib/client/api'
import { Failure } from '@fairgarden/id/lib/ui/Failure'
import { NamesOrCount } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/tags/Names'
import { LocaleTags as LocaleBatch } from './_locales'

/**
 * Ask whether tags are still as whose they are would have them now, before
 * anything is made of them: a page may have been open for long, and somebody
 * may have another name or another role since. Where one is not right any more,
 * nothing is made of any of these, as whoever prints them counts on all of
 * them. `onChanged` gets how they all stand, for the page to show, and the
 * answer is what to say. It throws where that can't be found out.
 */
export const useStillRight = (batch: string, onChanged: (status: NameTagBatch['status']) => void): ((usernames: readonly string[]) => Promise<ReactNode>) => {
  const call = useApi()
  return async function stillRight(usernames) {
    const { status } = await call<NameTagBatch>(`nametagbatches/${batch}`)
    const right = new Set(status.tags.map(({ username }) => username))
    if (usernames.every((username) => right.has(username))) return undefined
    onChanged(status)
    return (
      <Failure title={<LocaleBatch.NothingMadeYet />}>
        <LocaleBatch.ChangedMeanwhile /> <LocaleBatch.ImpossibleNote /> <NamesOrCount people={[...status.outdated, ...status.impossible]} />
      </Failure>
    )
  }
}
