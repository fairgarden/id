'use client'

import { useCallback, useRef, useState } from 'react'
import { Button } from '@fairgarden/design/actions/button'
import { Alert } from '@fairgarden/design/feedback/alert'
import { Skeleton } from '@fairgarden/design/feedback/skeleton'
import { useToastManager } from '@fairgarden/design/feedback/toast'
import { Field, FieldError, FieldLabel } from '@fairgarden/design/forms/field'
import { Form, FormActions } from '@fairgarden/design/forms/form'
import { Input } from '@fairgarden/design/forms/input'
import type { DetailName, DetailRecord } from '@fairgarden/id/lib/api/schemas'
import { ApiFailure, useApi, useMessageOf } from '@fairgarden/id/lib/client/api'
import { useAccess, useCheckingAgain } from '@fairgarden/id/lib/client/checking'
import { focusOnceGone } from '@fairgarden/id/lib/client/focus'
import { localTime } from '@fairgarden/id/lib/client/time'
import type { Without } from '@fairgarden/id/lib/client/without'
import { Loading } from '@fairgarden/id/lib/ui/Loading'
import { Note, Section } from '@fairgarden/id/lib/ui/Page'
import { SignedIn } from '@fairgarden/id/lib/ui/SignedIn'
import { DETAIL_NAMES, Reads, Said, Standing, Verified } from '@fairgarden/id/lib/ui/Standing'
import { Locale } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/_locales'
import { LocaleChecks } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/checks/_locales'
import { Decided } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/checks/Decided'
import { DecisionForm, type Answer } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/checks/DecisionForm'
import { MakeTag } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/checks/MakeTag'
import { Unknown } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/checks/Unknown'
import { Unlock, type Found } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/checks/Unlock'
import { Whose } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/checks/Whose'

type Recorded = DetailRecord['status']['details'][number]

/**
 * Somebody's record as it was opened: those of their details that whoever is
 * here may put right. It goes when the next one is opened, and what is still
 * on its way for it with it: no answer about one person is shown as another's.
 */
function Opened({ record: { spec, status }, onGone }: { record: DetailRecord; onGone: () => void }) {
  const { email } = spec
  const { person } = status
  /** What a tag of theirs would say now: another, once their name is put right. */
  const [nameTag, setNameTag] = useState(status.nameTag)
  const call = useApi()
  const messageOf = useMessageOf()
  const toasts = useToastManager()
  const checkAgain = useCheckingAgain()
  const [details, setDetails] = useState(status.details)
  /** Those being put right: more than one, as what is typed for one stays while they look at another. */
  const [forms, setForms] = useState<DetailName[]>([])
  const [error, setError] = useState<string>()
  const sections = useRef<HTMLDivElement>(null)

  /** One of them as it is now. The others stay as they were read, whatever is typed for them. */
  const show = (now: Recorded) => setDetails((before) => before.map((one) => (one.detail === now.detail ? now : one)))
  const lookAgain = async (detail: DetailName): Promise<Recorded | undefined> => {
    const again = await call<DetailRecord>('detailrecords', { method: 'POST', body: { spec: { email } } })
    const now = again.status.details.find((one) => one.detail === detail)
    if (now) show(now)
    return now
  }
  /** Of one that could not be unlocked: whether it still is, and still theirs to unlock. */
  const stillLocked = async (detail: DetailName): Promise<Found> => {
    try {
      const now = await lookAgain(detail)
      if (now) return !now.lockName ? 'unlocked' : now.may.unlock ? 'locked' : { why: <LocaleChecks.NotYours /> }
    } catch (failure) {
      if (!(failure instanceof ApiFailure && failure.code === 404)) throw failure
    }
    onGone()
    return {}
  }
  const button = (detail: DetailName) => sections.current?.querySelector<HTMLElement>(`[data-detail=${detail}] button`)
  const correct = (detail: Recorded) => async ({ outcome: _outcome, ...answer }: Answer) => {
    const done = await call<DetailRecord>('detailcorrections', {
      method: 'POST',
      body: { metadata: { resourceVersion: detail.resourceVersion }, spec: { email, detail: detail.detail, ...answer } },
    })
    show(done.status.details[0])
    setNameTag(done.status.nameTag)
    setForms((before) => before.filter((one) => one !== detail.detail))
    // Whose it was, as they may have opened another's by now.
    toasts.add({ id: 'saved', status: 'success', title: <LocaleChecks.Told />, description: <Whose person={person} detail={detail.detail} /> })
    checkAgain()
    focusOnceGone(() => button(detail.detail))
  }

  return (
    <>
      {error ? (
        <Alert status="danger" statusLabel={<Locale.StatusError />} title={<Locale.LoadFailed />}>
          {error}
        </Alert>
      ) : null}
      <div ref={sections} style={{ display: 'contents' }}>
        {details.map((one) => {
          const isOpen = forms.includes(one.detail)
          return (
            <div key={one.detail} data-detail={one.detail}>
              <Section title={DETAIL_NAMES[one.detail]}>
                <Said>{person ? <bdi>{person}</bdi> : <LocaleChecks.Nameless />}</Said>
                {one.value.name || one.value.address ? <Reads value={one.value} /> : null}
                <Standing
                  action={
                    <>
                      {isOpen ? null : (
                        <Button size="sm" onClick={() => setForms((before) => [...before, one.detail])}>
                          <LocaleChecks.PutRight />
                        </Button>
                      )}
                      {one.lockName && one.may.unlock ? (
                        <Unlock
                          name={one.lockName}
                          version={one.lockVersion!}
                          detail={one.detail}
                          person={person}
                          onDone={() => lookAgain(one.detail).then(() => undefined, (failure: unknown) => setError(messageOf(failure)))}
                          again={() => stillLocked(one.detail)}
                          next={() => button(one.detail)}
                        />
                      ) : null}
                    </>
                  }
                >
                  <Verified verified={one.verified} />
                  {one.lockedTimestamp ? (
                    <Said>
                      <Locale.LockedSince since={localTime(one.lockedTimestamp)} />
                    </Said>
                  ) : null}
                </Standing>
                {isOpen ? (
                  <DecisionForm
                    detail={one.detail}
                    person={person}
                    value={one.value}
                    version={one.resourceVersion}
                    answers={['Wrong']}
                    entered
                    locked={one.lockedTimestamp !== null}
                    mayLock={one.may.lock}
                    mayUnlock={one.may.unlock}
                    onAnswer={correct(one)}
                    onStale={async () => {
                      const now = await lookAgain(one.detail)
                      // Only where that is what changed: somebody may have checked it long before.
                      return now?.decision && now.decision.timestamp !== one.decision?.timestamp ? <Decided decision={now.decision} /> : null
                    }}
                  />
                ) : null}
              </Section>
            </div>
          )
        })}
      </div>
      {nameTag ? (
        <div>
          <MakeTag of={nameTag} />
        </div>
      ) : null}
    </>
  )
}

/** Somebody's record, by the whole of their address, and nothing of what else there is. */
function Person() {
  const call = useApi()
  const messageOf = useMessageOf()
  const [record, setRecord] = useState<DetailRecord>()
  const [busy, setBusy] = useState(false)
  const [none, setNone] = useState(false)
  const [error, setError] = useState<string>()

  const open = async (values: Record<string, unknown>) => {
    setBusy(true)
    setNone(false)
    setError(undefined)
    // The one there is goes first, so that nothing of it is left in the next: see `Opened`.
    setRecord(undefined)
    try {
      setRecord(await call<DetailRecord>('detailrecords', { method: 'POST', body: { spec: { email: String(values.email ?? '') } } }))
    } catch (failure) {
      if (failure instanceof ApiFailure && failure.code === 404) setNone(true)
      else setError(messageOf(failure))
    }
    setBusy(false)
  }

  return (
    <>
      <Form onFormSubmit={open} busy={busy}>
        <Field name="email">
          <FieldLabel>
            <Locale.EmailAddress />
          </FieldLabel>
          <Input type="email" dir="ltr" autoComplete="off" required />
          <FieldError />
        </Field>
        <FormActions>
          <Button type="submit" variant="solid" disabled={busy} aria-busy={busy || undefined}>
            <LocaleChecks.OpenRecord />
          </Button>
        </FormActions>
      </Form>
      <div role="status">{none ? <Note><LocaleChecks.PersonNone /></Note> : null}</div>
      {error ? (
        <Alert status="danger" statusLabel={<Locale.StatusError />} title={<Locale.LoadFailed />}>
          {error}
        </Alert>
      ) : null}
      {record ? (
        <Opened
          record={record}
          onGone={() => {
            setRecord(undefined)
            setNone(true)
          }}
        />
      ) : null}
    </>
  )
}

export default function PersonPage() {
  const access = useAccess()
  const load = useCallback(async (): Promise<{ without: Without | null }> => {
    const { known, correct, unproven } = await access(true)
    return { without: !known ? 'unknown' : unproven ? 'unproven' : correct.length === 0 ? 'refused' : null }
  }, [access])
  return (
    <SignedIn
      page="/checks/person"
      title={<Locale.ChecksPerson />}
      lede={<LocaleChecks.PersonLede />}
      load={load}
      loading={() => (
        <Loading>
          <Skeleton width="24ch" />
        </Loading>
      )}
    >
      {({ without }) => (without ? <Unknown without={without} /> : <Person />)}
    </SignedIn>
  )
}
