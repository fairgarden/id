'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Button } from '@fairgarden/design/actions/button'
import { IndexRows, IndexRowsFooter, IndexRowsList } from '@fairgarden/design/content/index-rows'
import { Alert } from '@fairgarden/design/feedback/alert'
import { useApi, useMessageOf } from '@fairgarden/id/lib/client/api'
import { Locale } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/_locales'
import { LocaleChecks } from './_locales'

interface Listed {
  metadata: { continue?: string; remainingItemCount?: number }
  items: { metadata: { name: string } }[]
}

/**
 * A list that the API gives in pages, from its first: the rest is fetched as
 * they ask for it, and put after what is there, where the keyboard goes on.
 */
export function Pages<List extends Listed>({
  path,
  first,
  empty,
  without,
  children,
}: {
  path: string
  first: List
  /** In place of a list with nothing in it. */
  empty: ReactNode
  /** Those that are no longer in it. */
  without?: ReadonlySet<string>
  children: (item: List['items'][number]) => ReactNode
}) {
  const call = useApi()
  const messageOf = useMessageOf()
  const [{ items, metadata }, setShown] = useState<Pick<List, 'items' | 'metadata'>>(first)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string>()
  const list = useRef<HTMLDivElement>(null)
  /** Where what was fetched last begins. */
  const [from, setFrom] = useState<number>()
  useEffect(() => {
    if (from === undefined) return
    // The last there was, where nothing came of asking: those that were left are gone by now, and the button for them too.
    const rows = list.current?.querySelectorAll('li') ?? []
    ;(rows[from] ?? rows[from - 1])?.querySelector<HTMLElement>('a, button')?.focus()
  }, [from])

  const more = async () => {
    setBusy(true)
    setError(undefined)
    try {
      const next = await call<List>(`${path}?continue=${metadata.continue}`)
      const known = new Set(items.map((item) => item.metadata.name))
      setShown({ metadata: next.metadata, items: [...items, ...next.items.filter((item) => !known.has(item.metadata.name))] })
      setFrom(items.filter((item) => !without?.has(item.metadata.name)).length)
    } catch (failure) {
      setError(messageOf(failure))
    }
    setBusy(false)
  }

  const left = items.filter((item) => !without?.has(item.metadata.name))
  if (left.length === 0 && !metadata.continue) return empty
  return (
    <IndexRows kind="event" render={<div ref={list} />}>
      <IndexRowsList>{left.map(children)}</IndexRowsList>
      {metadata.continue ? (
        <IndexRowsFooter>
          {error ? (
            <Alert status="danger" statusLabel={<Locale.StatusError />} title={<Locale.LoadFailed />}>
              {error}
            </Alert>
          ) : null}
          <Button onClick={more} disabled={busy} focusableWhenDisabled aria-busy={busy || undefined}>
            <LocaleChecks.ShowMore count={metadata.remainingItemCount ?? 0} />
          </Button>
        </IndexRowsFooter>
      ) : null}
    </IndexRows>
  )
}
