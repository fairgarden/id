'use client'

import { useMemo, useRef, useState } from 'react'
import { EmptyState, EmptyStateHeading, EmptyStateText, EmptyStateTrail } from '@fairgarden/design/content/empty-state'
import { IndexRow, IndexRowDek, IndexRows, IndexRowsList, IndexRowTitle } from '@fairgarden/design/content/index-rows'
import { Skeleton } from '@fairgarden/design/feedback/skeleton'
import type { DetailLock, DetailLockList, DetailName } from '@fairgarden/id/lib/api/schemas'
import { ApiFailure, useApi, type Call } from '@fairgarden/id/lib/client/api'
import { useAccess } from '@fairgarden/id/lib/client/checking'
import { localTime } from '@fairgarden/id/lib/client/time'
import { withoutIt, type Without } from '@fairgarden/id/lib/client/without'
import { Loading } from '@fairgarden/id/lib/ui/Loading'
import { SignedIn } from '@fairgarden/id/lib/ui/SignedIn'
import { DETAIL_NAMES } from '@fairgarden/id/lib/ui/Standing'
import standing from '@fairgarden/id/lib/ui/standing.module.css'
import { Locale } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/_locales'
import { LocaleChecks } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/checks/_locales'
import { Pages } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/checks/Pages'
import { Unknown } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/checks/Unknown'
import { Unlock, type Found } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/checks/Unlock'

type Loaded = { list?: DetailLockList; without?: Without }
const loadWith = (access: ReturnType<typeof useAccess>) => (call: Call): Promise<Loaded> =>
  call<DetailLockList>('detaillocks').then((list) => ({ list }), withoutIt(access))

function Locked({ list }: { list: DetailLockList }) {
  const call = useApi()
  const access = useAccess()
  /** Another `turn` each time it is loaded: a list drawn anew, from its first page. */
  const [{ turn, list: first, without }, setLoaded] = useState<Loaded & { turn: number }>({ turn: 0, list })
  const [lifted, setLifted] = useState<ReadonlySet<string>>(new Set())
  /** Those that were unlocked and locked again since the list was loaded, as they are now. */
  const [relocked, setRelocked] = useState<Readonly<Record<string, DetailLock>>>({})
  const at = useRef<HTMLDivElement>(null)
  const lift = (name: string) => setLifted((before) => new Set([...before, name]))

  const lookAgain = async (name: string, detail: DetailName): Promise<Found> => {
    const there = await call<DetailLock>(`detaillocks/${name}`).catch((failure: unknown) => {
      if (failure instanceof ApiFailure && failure.code === 404) return undefined
      throw failure
    })
    if (there) {
      setRelocked((before) => ({ ...before, [name]: there }))
      return 'locked'
    }
    // Not there, or not for them any more: the answer is the same, and which it is depends on what they may do.
    const { verify, unlock } = await access(true)
    if (verify.includes(detail) || unlock.includes(detail)) {
      lift(name)
      return 'unlocked'
    }
    const now = await loadWith(access)(call)
    setLoaded({ turn: turn + 1, ...now })
    setLifted(new Set())
    setRelocked({})
    return { why: now.list ? <LocaleChecks.NotYours /> : undefined }
  }

  return (
    // For the keyboard to go on from, once the last of them is lifted, or none is theirs to lift.
    <div ref={at} tabIndex={-1}>
      {first ? (
        <Pages
          key={turn}
          path="detaillocks"
          first={first}
          without={lifted}
          empty={
            <EmptyState>
              <EmptyStateTrail />
              <EmptyStateHeading render={<h2 />}>
                <LocaleChecks.LockedNone />
              </EmptyStateHeading>
              <EmptyStateText>
                <LocaleChecks.LockedNoneNote />
              </EmptyStateText>
            </EmptyState>
          }
        >
          {(listed) => {
            const { metadata, spec } = relocked[listed.metadata.name] ?? listed
            const { person, detail } = spec
            const name = metadata.name!
            return (
              <IndexRow
                key={name}
                date={
                  <time dateTime={metadata.creationTimestamp} className={standing.when}>
                    <Locale.LockedSince since={localTime(metadata.creationTimestamp!)} />
                  </time>
                }
              >
                <IndexRowTitle render={<h2 />}>{person ? <bdi>{person}</bdi> : <LocaleChecks.Nameless />}</IndexRowTitle>
                <IndexRowDek>{DETAIL_NAMES[detail]}</IndexRowDek>
                <div className={standing.under}>
                  <Unlock
                    name={name}
                    version={metadata.resourceVersion!}
                    detail={detail}
                    person={person}
                    onDone={() => lift(name)}
                    again={() => lookAgain(name, detail)}
                    next={() => at.current?.querySelector('button') ?? at.current}
                  />
                </div>
              </IndexRow>
            )
          }}
        </Pages>
      ) : (
        <Unknown without={without!} />
      )}
    </div>
  )
}

/** Whatever is locked of other people's, for whoever may lift that: whose and which, and not what it reads. */
export default function LockedPage() {
  const access = useAccess()
  const load = useMemo(() => loadWith(access), [access])
  return (
    <SignedIn
      page="/checks/locked"
      title={<Locale.ChecksLocked />}
      lede={<LocaleChecks.LockedLede />}
      load={load}
      loading={() => (
        <Loading>
          <IndexRows kind="event" render={<div />}>
            <IndexRowsList>
              <IndexRow date={<Skeleton width="20ch" />}>
                <IndexRowTitle render={<h2 />}>
                  <Skeleton width="10ch" />
                </IndexRowTitle>
              </IndexRow>
            </IndexRowsList>
          </IndexRows>
        </Loading>
      )}
    >
      {({ list, without }) => (list ? <Locked list={list} /> : <Unknown without={without!} />)}
    </SignedIn>
  )
}
