import { useCallback, useSyncExternalStore } from 'react'
import type { TagOn } from '@fairgarden/id/lib/api/schemas'
import { useSession } from '@fairgarden/id/lib/client/session'
import { MOST_AT_A_TIME, type TagSize } from '@fairgarden/id/lib/tag/size'

/** Somebody a name tag is to be made for, as they were shown. */
export interface Pick {
  username: string
  person: string
}

/** What tags are printed on, with what was chosen under the others, for when they go back to one. */
export interface Chosen {
  kind: TagOn['kind']
  tray: string
  size: TagSize
}

/** The name tags somebody is about to make. What they have not chosen yet is as it was the last time. */
export interface Making {
  people: readonly Pick[]
  on?: Chosen
  memberSince?: boolean
}

const KEY = 'fg-id:name-tags'
const NOTHING: Making = { people: [] }
const listeners = new Set<() => void>()
let kept: { text: string | null; whose: string; making: Making } = { text: null, whose: '', making: NOTHING }

const textNow = (): string | null => {
  try {
    return sessionStorage.getItem(KEY)
  } catch {
    // Not allowed here: it is kept for as long as this page is open.
    return kept.text
  }
}

/** The same object for as long as it says the same. */
const read = (whose: string): Making => {
  const text = textNow()
  if (text !== kept.text || kept.whose !== whose) {
    let making = NOTHING
    try {
      const { by, ...said } = JSON.parse(text ?? '{}') as Making & { by?: string }
      // What somebody else picked, who was signed in here before, is not theirs to see.
      if (by === whose && Array.isArray(said.people)) making = said
    } catch {
      // Not of this page's making.
    }
    kept = { text, whose, making }
  }
  return kept.making
}

const listen = (changed: () => void) => {
  listeners.add(changed)
  return () => {
    listeners.delete(changed)
  }
}

/**
 * The name tags somebody is about to make, kept for as long as the tab is
 * open: whom they picked, whatever they look for next, while they set up a
 * tray, and on the way here from the page that somebody was checked on.
 */
export const useMaking = (): [Making, (change: (before: Making) => Making) => void] => {
  const whose = useSession().session?.status.account?.name ?? ''
  const making = useSyncExternalStore(listen, () => read(whose), () => NOTHING)
  const change = useCallback(
    (next: (before: Making) => Making) => {
      const { people, ...rest } = next(read(whose))
      const now = { ...rest, people: [...new Map(people.map((one) => [one.username, one])).values()].slice(0, MOST_AT_A_TIME) }
      const text = JSON.stringify({ by: whose, ...now })
      try {
        sessionStorage.setItem(KEY, text)
      } catch {
        // See `textNow`.
      }
      kept = { text, whose, making: now }
      listeners.forEach((changed) => changed())
    },
    [whose]
  )
  return [making, change]
}
