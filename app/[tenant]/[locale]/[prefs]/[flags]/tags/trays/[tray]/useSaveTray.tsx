import { useState, type ReactNode } from 'react'
import type { NameTagTray, NameTagTrayList, NameTagTrayPatch } from '@fairgarden/id/lib/api/schemas'
import { ApiFailure, useApi, useMessageOf } from '@fairgarden/id/lib/client/api'
import { OWN_TRAY } from '@fairgarden/id/lib/tag/trays'
import { LocaleTagsTrays as LocaleTray } from './_locales'

/**
 * Save something of a tray, for everybody here. Where somebody else has just
 * changed it nothing is, and it is shown as it is by then, beside what they
 * typed; `changed` is what that means for them, and `isChanged` that it is so.
 * Answers with whether it was saved.
 */
export const useSaveTray = (tray: NameTagTray | undefined, onChanged: (tray: NameTagTray) => void, changed: ReactNode = <LocaleTray.TrayChanged />) => {
  const call = useApi()
  const messageOf = useMessageOf()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<ReactNode>()
  const [isChanged, setIsChanged] = useState(false)
  const name = tray?.metadata.name ?? OWN_TRAY
  const save = async (spec: NameTagTrayPatch['spec'], onRefused?: (failure: ApiFailure) => boolean): Promise<boolean> => {
    setBusy(true)
    setError(undefined)
    setIsChanged(false)
    let saved = false
    try {
      onChanged(await call<NameTagTray>(`nametagtrays/${name}`, { method: 'PATCH', merge: true, body: { metadata: { resourceVersion: tray?.metadata.resourceVersion ?? null }, spec } }))
      saved = true
    } catch (failure) {
      if (failure instanceof ApiFailure && failure.code === 409) {
        const now = await call<NameTagTrayList>('nametagtrays').then(({ items }) => items.find(({ metadata }) => metadata.name === name), () => undefined)
        if (now) onChanged(now)
        setError(changed)
        setIsChanged(true)
      } else if (!(failure instanceof ApiFailure && onRefused?.(failure))) setError(messageOf(failure))
    }
    setBusy(false)
    return saved
  }
  return { save, busy, error, isChanged }
}
