'use client'

import { createContext, use, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { DetailAccess } from '@fairgarden/id/lib/api/schemas'
import { useApi } from '@fairgarden/id/lib/client/api'
import { useSession } from '@fairgarden/id/lib/client/session'

type May = DetailAccess['status']

const CheckingContext = createContext<{
  known?: { whose: string; may: May }
  ask: (whose: string, anew?: boolean) => Promise<May>
  again: () => void
  waits: (waiting: number) => void
}>({ ask: () => Promise.reject(new Error('CheckingProvider is missing')), again: () => undefined, waits: () => undefined })

/**
 * Which details of other people whoever is signed in may do something about,
 * and how many of them wait, asked once, and apart from who they are: another
 * service is asked for their roles, and nobody else's pages wait for that.
 * For which pages to offer alone: each asks again itself.
 */
export function CheckingProvider({ children }: { children: ReactNode }) {
  const call = useApi()
  const [known, setKnown] = useState<{ whose: string; may: May }>()
  /** The last time it was asked, and for whom: its answer is the one that counts. */
  const asked = useRef<{ whose: string; answer: Promise<May>; waits: boolean }>(undefined)
  const fetchFor = useCallback(
    (whose: string) => {
      const answer = call<DetailAccess>('detailaccess/current').then(({ status }) => status)
      const mine = { whose, answer, waits: true }
      asked.current = mine
      answer.then(
        (may) => {
          mine.waits = false
          if (asked.current === mine) setKnown({ whose, may })
        },
        // With no answer nothing more is offered, and the next page to want it asks again.
        () => asked.current === mine && (asked.current = undefined)
      )
      return answer
    },
    [call]
  )
  // The same functions whatever is known: a page that waits for an answer asks anew where they are others.
  const asking = useMemo(
    () => ({
      ask: (whose: string, anew = false) => (asked.current?.whose === whose && (asked.current.waits || !anew) ? asked.current.answer : fetchFor(whose)),
      again: () => {
        if (asked.current) void fetchFor(asked.current.whose)
      },
      waits: (waiting: number) => setKnown((before) => before && { ...before, may: { ...before.may, waiting } }),
    }),
    [fetchFor]
  )
  const value = useMemo(() => ({ known, ...asking }), [known, asking])
  return <CheckingContext value={value}>{children}</CheckingContext>
}

/** Who is signed in: another once they prove their address, before which they may nothing. */
const useWhose = (): string | undefined => {
  const account = useSession().session?.status.account
  return account ? `${account.name} ${account.emailVerified}` : undefined
}

/** Undefined until it is known, and while nobody is signed in. */
export const useChecking = (): May | undefined => {
  const { known, ask } = use(CheckingContext)
  const whose = useWhose()
  useEffect(() => {
    // Where there is no answer it stays unknown.
    if (whose) ask(whose).catch(() => undefined)
  }, [whose, ask])
  return known && known.whose === whose ? known.may : undefined
}

/**
 * The same for a page that waits for it: what was said last, or `anew` what is
 * so now. Neither asks a second time while an answer is on its way. Another
 * function once somebody else is signed in.
 */
export const useAccess = (): ((anew?: boolean) => Promise<May>) => {
  const { ask } = use(CheckingContext)
  const whose = useWhose()
  return useCallback((anew?: boolean) => ask(whose ?? '', anew), [ask, whose])
}

/** Have it asked again: something was just decided, and there may be more of them by now. */
export const useCheckingAgain = (): (() => void) => use(CheckingContext).again

/** Say how many wait, where a page has just been told. */
export const useWaiting = (waiting: number): void => {
  const { waits, known } = use(CheckingContext)
  const other = known !== undefined && known.may.waiting !== waiting
  const said = useRef<number>(undefined)
  useEffect(() => {
    // Once: what is decided from here on is asked for again.
    if (!other || said.current === waiting) return
    said.current = waiting
    waits(waiting)
  }, [other, waiting, waits])
}
