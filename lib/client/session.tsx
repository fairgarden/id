'use client'

import { createContext, use, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { Session } from '@fairgarden/id/lib/api/schemas'
import { useApi, useMessageOf } from '@fairgarden/id/lib/client/api'
import { pageUrl, type AccountPage } from '@fairgarden/id/lib/pages'

interface Asked {
  session?: Session
  error?: string
}

const SessionContext = createContext<Asked & { ask: () => void; refresh: () => Promise<void> }>({
  ask: () => undefined,
  refresh: async () => undefined,
})

/**
 * Who is signed in, asked once for the bar and every page under it. The pages
 * are the same for everyone, and kept, so it is the browser that asks; and
 * only where something wants to know, which a sign-in does not.
 */
export function SessionProvider({ children }: { children: ReactNode }) {
  const call = useApi()
  const messageOf = useMessageOf()
  const [asked, setAsked] = useState<Asked>({})
  /** The newest time it was asked, whose answer is the one that counts. */
  const latest = useRef(0)
  const settled = useRef<'asking' | 'known' | undefined>(undefined)

  const refresh = useCallback(async () => {
    const asking = (latest.current += 1)
    if (settled.current !== 'known') settled.current = 'asking'
    try {
      const session = await call<Session>('sessions/current')
      if (asking !== latest.current) return
      settled.current = 'known'
      setAsked({ session })
    } catch (failure) {
      if (asking !== latest.current) return
      if (settled.current === 'asking') settled.current = undefined
      // Who was signed in is still the best answer there is. With none, say so.
      setAsked((before) => (before.session ? before : { error: messageOf(failure) }))
    }
  }, [call, messageOf])
  const ask = useCallback(() => {
    // Again, by the next page to want it, when the last time failed.
    if (settled.current === undefined) void refresh()
  }, [refresh])

  const value = useMemo(() => ({ ...asked, ask, refresh }), [asked, ask, refresh])
  return <SessionContext value={value}>{children}</SessionContext>
}

/**
 * Who is signed in: neither a session nor an error until it is known.
 * `refresh` asks again, and keeps the last answer until there is another.
 */
export const useSession = (): Asked & { refresh: () => Promise<void> } => {
  const { ask, ...state } = use(SessionContext)
  useEffect(ask, [ask])
  return state
}

/** Where to sign in, to come back to one of the account's pages. */
export const signInUrl = ({ status }: Session, page: AccountPage): string => {
  const url = new URL(status.signInUrl)
  url.searchParams.set('redirect_uri', pageUrl(status.issuer.url, page))
  return url.href
}
