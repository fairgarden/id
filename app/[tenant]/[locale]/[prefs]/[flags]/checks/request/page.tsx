'use client'

import { useMemo, useRef, useState, type ReactNode } from 'react'
import { usePathname } from 'next/navigation'
import { Button } from '@fairgarden/design/actions/button'
import { Link as TextLink } from '@fairgarden/design/actions/link'
import { Skeleton } from '@fairgarden/design/feedback/skeleton'
import type { DetailReview } from '@fairgarden/id/lib/api/schemas'
import { ApiFailure, useApi, useMessageOf, type Call } from '@fairgarden/id/lib/client/api'
import { useAccess, useCheckingAgain } from '@fairgarden/id/lib/client/checking'
import { focusOnceGone } from '@fairgarden/id/lib/client/focus'
import { localTime } from '@fairgarden/id/lib/client/time'
import { withoutIt, type Without } from '@fairgarden/id/lib/client/without'
import { Link } from '@fairgarden/id/lib/link'
import { Failure } from '@fairgarden/id/lib/ui/Failure'
import { Loading } from '@fairgarden/id/lib/ui/Loading'
import { Section, Stack } from '@fairgarden/id/lib/ui/Page'
import { SignedIn } from '@fairgarden/id/lib/ui/SignedIn'
import { BothSides, DETAIL_NAMES, Reads, Said, Standing, Verified } from '@fairgarden/id/lib/ui/Standing'
import standing from '@fairgarden/id/lib/ui/standing.module.css'
import { Locale } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/_locales'
import { LocaleChecks } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/checks/_locales'
import { Decided } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/checks/Decided'
import { DecisionForm, type Answer } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/checks/DecisionForm'
import { GiveUsername, type Gives } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/checks/GiveUsername'
import { MakeTag } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/checks/MakeTag'
import { Unknown } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/checks/Unknown'
import { Unlock, type Found } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/checks/Unlock'

/** Each request has an address of its own, and they are all this page: see the rewrites in next.config.ts. */
const nameIn = (path: string): string => /\/checks\/([^/]+)\/?$/.exec(path)?.[1] ?? ''

type Loaded = { review?: DetailReview; without?: Without }
const loadWith = (name: string, access: ReturnType<typeof useAccess>) => (call: Call): Promise<Loaded> =>
  call<DetailReview>(`detailreviews/${name}`).then((review) => ({ review }), withoutIt(access))

const back = (
  <TextLink render={<Link href="/checks" />}>
    <Locale.Checks />
  </TextLink>
)

/** One detail of one person, and what whoever checks it says of it. Nothing else of theirs is here. */
function Review({ review, onChanged }: { review: DetailReview; onChanged: (now: Loaded) => void }) {
  const call = useApi()
  const access = useAccess()
  const messageOf = useMessageOf()
  const checkAgain = useCheckingAgain()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<ReactNode>()
  /** Whether somebody had answered it when they did, so that theirs was not saved. */
  const [late, setLate] = useState(false)
  const came = useRef<HTMLDivElement>(null)
  const stands = useRef<HTMLDivElement>(null)
  const { metadata, spec, status } = review
  const { detail, person, value, change } = spec
  const { decision } = status
  const at = `detailreviews/${metadata.name}`
  const seen = { resourceVersion: metadata.resourceVersion! }
  const asksChange = spec.asks === 'Change'
  const isUsername = detail === 'Username'
  const locked = status.lockedTimestamp !== null
  const refetch = async () => {
    const now = await call<DetailReview>(at)
    onChanged({ review: now })
    return now
  }
  const lookAgain = async (): Promise<Found> => {
    const now = await loadWith(metadata.name!, access)(call)
    onChanged({ review: undefined, ...now })
    if (!now.review) return {}
    return now.review.status.lockName ? 'locked' : 'unlocked'
  }

  /** Once it is locked or unlocked, the button for the other is where the one they pressed was. */
  const other = () => stands.current?.querySelector('button') ?? came.current
  const lock = async () => {
    setBusy(true)
    setError(undefined)
    try {
      onChanged({ review: await call<DetailReview>(`${at}/lock`, { method: 'POST', body: { metadata: seen } }) })
      focusOnceGone(other)
    } catch (failure) {
      const stale = failure instanceof ApiFailure && failure.code === 409 && (await refetch().catch(() => undefined))
      setError(stale ? <LocaleChecks.Changed /> : messageOf(failure))
    }
    setBusy(false)
  }

  const answering = {
    over: decision ? <Decided decision={decision} /> : undefined,
    onAnswer: async (answer: Answer | Gives) => {
      onChanged({ review: await call<DetailReview>(`${at}/decision`, { method: 'POST', body: { metadata: seen, spec: answer } }) })
      checkAgain()
      focusOnceGone(() => came.current)
    },
    onStale: async () => {
      const now = await call<DetailReview>(at)
      // With what it is now, so that the form is never gone in between, and what is typed with it.
      setLate(now.status.decision !== null)
      onChanged({ review: now })
      // There is no button to go on from any more, once somebody has answered it: what they did is over it.
      if (now.status.decision) focusOnceGone(() => came.current)
      checkAgain()
      return null
    },
  }

  return (
    <>
      <Section title={DETAIL_NAMES[detail]}>
        <Stack tight>
          <Said>{person ? <bdi>{person}</bdi> : <LocaleChecks.Nameless />}</Said>
          {decision ? (
            // Where the keyboard goes on from once it is decided, and what is read out then.
            <div ref={came} tabIndex={-1}>
              <p>
                <Decided decision={decision} />
              </p>
              {decision.reason ? (
                <p>
                  <q className={standing.lines}>
                    <bdi>{decision.reason}</bdi>
                  </q>
                </p>
              ) : null}
              <Said>
                <LocaleChecks.WereTold />
              </Said>
            </div>
          ) : isUsername ? (
            <p>{value?.name ? <LocaleChecks.UsernameTheirs username={value.name} /> : <LocaleChecks.UsernameNoneMade />}</p>
          ) : asksChange ? (
            <BothSides now={value} then={change} />
          ) : (
            <Reads value={value} />
          )}
          {/* Nothing of one is checked or locked: that is done with the name it is made of. */}
          {isUsername ? null : (
            <div ref={stands}>
              <Standing
                action={
                  !decision ? null : status.lockName && status.may.unlock ? (
                    <Unlock
                      name={status.lockName}
                      version={status.lockVersion!}
                      detail={detail}
                      person={person}
                      onDone={() => refetch().then(() => undefined, (failure: unknown) => setError(messageOf(failure)))}
                      again={lookAgain}
                      next={other}
                    />
                  ) : status.may.lock ? (
                    <Button size="sm" disabled={busy} focusableWhenDisabled aria-busy={busy || undefined} onClick={lock}>
                      {busy ? <Locale.Saving /> : <LocaleChecks.LockNow />}
                    </Button>
                  ) : null
                }
              >
                <Verified verified={status.verified} />
                {status.lockedTimestamp ? (
                  <Said>
                    <Locale.LockedSince since={localTime(status.lockedTimestamp)} />
                  </Said>
                ) : null}
              </Standing>
            </div>
          )}
        </Stack>
        {error ? <Failure title={<Locale.SaveFailed />}>{error}</Failure> : null}
      </Section>
      {decision && !late ? null : isUsername ? (
        <GiveUsername person={person} taken={value?.name ?? undefined} {...answering} />
      ) : (
        <DecisionForm
          detail={detail}
          person={person}
          value={change ?? value}
          now={value}
          version={metadata.resourceVersion!}
          answers={['Right', ...(status.may.correct || late ? (['Wrong'] as const) : []), 'TurnedDown']}
          change={asksChange}
          locked={locked}
          mayLock={status.may.lock}
          mayUnlock={status.may.unlock}
          {...answering}
        />
      )}
      {status.nameTag ? (
        <div>
          <MakeTag of={status.nameTag} />
        </div>
      ) : null}
      {decision ? <p>{back}</p> : null}
    </>
  )
}

export default function CheckPage() {
  const name = nameIn(usePathname() ?? '')
  const access = useAccess()
  const load = useMemo(() => loadWith(name, access), [name, access])
  return (
    // Another for each request, as going back to one comes straight from the next: what is on its way for one is never put in the place of the other.
    <SignedIn
      key={name}
      page="/checks"
      at={`/checks/${name}`}
      title={<LocaleChecks.RequestTitle />}
      load={load}
      loading={() => (
        <Loading>
          <Section title={<Skeleton width="12ch" />}>
            <Skeleton width="20ch" />
          </Section>
        </Loading>
      )}
    >
      {({ review, without }, update) =>
        review ? (
          <Review review={review} onChanged={update} />
        ) : (
          <>
            <Unknown without={without!} />
            <p>{back}</p>
          </>
        )
      }
    </SignedIn>
  )
}
