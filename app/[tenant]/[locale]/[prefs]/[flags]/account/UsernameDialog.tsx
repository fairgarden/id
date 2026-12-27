'use client'

import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { Button } from '@fairgarden/design/actions/button'
import { Alert } from '@fairgarden/design/feedback/alert'
import { useToastManager } from '@fairgarden/design/feedback/toast'
import { Field, FieldDescription, FieldError, FieldLabel } from '@fairgarden/design/forms/field'
import { Fieldset, FieldsetLegend } from '@fairgarden/design/forms/fieldset'
import { Form } from '@fairgarden/design/forms/form'
import { Input } from '@fairgarden/design/forms/input'
import { Radio } from '@fairgarden/design/forms/radio'
import { RadioGroup } from '@fairgarden/design/forms/radio-group'
import { Dialog, DialogActions, DialogBody, DialogClose, DialogDescription, DialogPopup, DialogTitle, DialogTopBar } from '@fairgarden/design/overlays/dialog'
import type { Account, DetailRequest, DetailRequestList } from '@fairgarden/id/lib/api/schemas'
import { ApiFailure, unlessGone, useApi, useMessageOf } from '@fairgarden/id/lib/client/api'
import { useNameCheck } from '@fairgarden/id/lib/client/preferred-name'
import { localTime } from '@fairgarden/id/lib/client/time'
import { nameFrom, sameLetters } from '@fairgarden/id/lib/display-name'
import { tellsLegalName, usernameFrom } from '@fairgarden/id/lib/username'
import { initialFor, lastNameFor, withInitial, withLastName } from '@fairgarden/id/lib/username-ways'
import { NameQuestion } from '@fairgarden/id/lib/ui/NameQuestion'
import { Refused } from '@fairgarden/id/lib/ui/Refused'
import { DETAIL_NAMES } from '@fairgarden/id/lib/ui/Standing'
import { useText } from '@fairgarden/localization/locale'
import { Locale } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/_locales'
import styles from './account.module.css'
import { LocaleAccount } from './_locales'
import { USERNAME_PLACE, type Settling } from './UsernameStanding'

interface SettlingProps {
  /** Whether something is being sent. */
  busy: boolean
  onBusy: (busy: boolean) => void
  account: Account
  requests: DetailRequest[]
  onChanged: (change: { account?: Account; requests?: DetailRequest[] }) => void
  /** It was not as this page has it: have that asked for again. */
  onStale: () => Promise<Account>
  onClose: () => void
}

/**
 * What there is to do about a username, over the page it is on. Outside that
 * page's form, which has its own to send: see `ProfileSection`.
 */
export function UsernameDialog({ open, what, from, ...rest }: { open: boolean; what: Settling; from?: HTMLElement } & Omit<SettlingProps, 'busy' | 'onBusy'>) {
  const [busy, setBusy] = useState(false)
  const back = () => (from?.isConnected ? from : document.getElementById(USERNAME_PLACE)?.querySelector<HTMLElement>('button, a')) || true
  return (
    // Not away from what is being sent: what comes of it is said here.
    <Dialog open={open} onOpenChange={(next) => (next || busy ? undefined : rest.onClose())}>
      <DialogPopup finalFocus={back}>{open ? <Settle what={what} busy={busy} onBusy={setBusy} {...rest} /> : null}</DialogPopup>
    </Dialog>
  )
}

type Way = 'initial' | 'last' | 'other' | 'ask'

/** What there is still to do here, by what stands in the way of a username; nothing for one they have, or that waits for something else. */
const STILL: Partial<Record<NonNullable<Account['status']['usernameHeld']>['reason'], Exclude<Settling, 'cancel'>>> = { LegalName: 'legal', Taken: 'ways', TooMany: 'ways', NotMade: 'ways' }

/** For what comes as they choose or type: seen at once, in a window that may be too short for all there is. */
const useInSight = () => {
  const place = useRef<HTMLDivElement>(null)
  useEffect(() => {
    place.current?.scrollIntoView({ block: 'nearest' })
  }, [])
  return place
}

/** What a way asks for, under it. It is among the radios, where the arrow keys choose: in here they are the field's own. */
function Asked({ children }: { children: ReactNode }) {
  const keep = (event: KeyboardEvent) => {
    if (event.key.startsWith('Arrow')) event.stopPropagation()
  }
  return (
    <div ref={useInSight()} className={styles.asked} onKeyDown={keep}>
      {children}
    </div>
  )
}

/** Before a username is used that would show their legal name. */
function ShowsLegal() {
  return (
    <Alert ref={useInSight()} status="warning" statusLabel={<Locale.StatusWarning />} title={<LocaleAccount.ShowsLegal />}>
      <LocaleAccount.ShowsLegalNote />
    </Alert>
  )
}

/** One way or another to have one. What is typed for each way stays while they look at the others. */
function Settle({ what: opened, busy, onBusy, account, requests, onChanged, onStale, onClose }: { what: Settling } & SettlingProps) {
  const form = useId()
  const call = useApi()
  const messageOf = useMessageOf()
  const check = useNameCheck()
  const toasts = useToastManager()
  const { spec, status } = account
  const held = status.usernameHeld
  const names = { legalName: spec.legalName, preferredName: spec.preferredName }
  const locked = status.locks.some(({ detail }) => detail === 'PreferredName')
  const [what, setWhat] = useState(opened)
  const initial = initialFor(names)
  const lastName = lastNameFor(names)
  // Another like the ones they had is not to be had by another letter, but by a name they had before.
  const letters = held?.reason === 'Taken' && !locked
  const ways: Way[] = [...(letters && initial !== undefined ? ['initial' as const] : []), ...(letters && lastName !== undefined ? ['last' as const] : []), ...(locked ? [] : ['other' as const]), 'ask']
  const [chosen, setWay] = useState<Way | null>(null)
  const way = ways.length === 1 ? ways[0] : chosen && ways.includes(chosen) ? chosen : null
  const [typed, setTyped] = useState<Record<Exclude<Way, 'ask'>, string>>({ initial: initial ?? '', last: lastName ?? '', other: '' })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [error, setError] = useState<ReactNode>()
  /** One that the service says shows their legal name, where this page did not think so. */
  const [shown, setShown] = useState<string>()

  /** The name that a way comes to; null while nothing is typed that makes one. */
  const nameBy = (one: Way): string | null => (one === 'initial' ? withInitial(names, typed.initial) : one === 'last' ? withLastName(names, typed.last) : one === 'other' ? nameFrom(typed.other) : null)
  const name = way && nameBy(way)
  const username = (name && usernameFrom(name)) ?? undefined
  /** Asking somebody, or taking that back, rather than settling it. */
  const asking = what === 'cancel' || (what === 'ways' && way === 'ask')
  const showsLegal = username !== undefined && (shown === username || (spec.legalName !== null && tellsLegalName(username, spec.legalName)))
  const text = {
    choose: useText(Locale.GenderMissing),
    letter: useText(LocaleAccount.InitialMissing),
    lastName: useText(LocaleAccount.LastNameMissing),
    name: useText(LocaleAccount.OtherNameMissing),
    none: useText(LocaleAccount.UsernameNoneOf),
    same: useText(LocaleAccount.UsernameSame, { username: username ?? '' }),
    taken: useText(LocaleAccount.UsernameTakenToo, { username: username ?? '' }),
    stale: useText(LocaleAccount.AskStale),
    tooMany: useText(LocaleAccount.UsernameTooMany),
    useLegal: useText(LocaleAccount.UseLegalName),
    save: useText(LocaleAccount.SavePreferredName),
  }

  const done = async (updated: Account) => {
    const asked = await call<DetailRequestList>('detailrequests').catch(() => undefined)
    onChanged({ account: updated, ...(asked ? { requests: asked.items } : {}) })
    // Said yes to, and somebody else's: what there is to do then is what they see next.
    if (updated.status.usernameHeld?.reason === 'Taken') {
      setWhat('ways')
      setError(<LocaleAccount.UsernameTaken />)
      return
    }
    toasts.add({ id: 'saved', status: 'success', title: <LocaleAccount.Saved />, description: updated.status.username ? <LocaleAccount.UsernameNow username={updated.status.username} /> : undefined })
    onClose()
  }
  /** It was another than this was opened for: what there is to do by now, or nothing any more, as it was done in another window. */
  const goOnFrom = ({ status: { username: theirs, usernameHeld: by } }: Account) => {
    const still = by ? STILL[by.reason] : undefined
    if (!still) {
      toasts.add({ id: 'saved', status: 'info', title: <LocaleAccount.UsernameChanged />, description: theirs ? <LocaleAccount.UsernameNow username={theirs} /> : undefined })
      return onClose()
    }
    if (what !== 'cancel' && by?.reason !== held?.reason) setWhat(still)
    setError(text.stale)
  }
  const send = async (act: () => Promise<void>) => {
    onBusy(true)
    setError(undefined)
    setErrors({})
    try {
      await act()
    } catch (failure) {
      const [cause] = failure instanceof ApiFailure ? (failure.status.details?.causes ?? []) : []
      if (cause?.reason === 'UsernameTaken') setErrors({ typed: text.taken })
      else if (cause?.reason === 'ShowsLegalName') setShown(username)
      else if (cause?.reason === 'TooManyUsernames') setError(text.tooMany)
      else if (failure instanceof ApiFailure && cause?.reason === 'TooManyTries') {
        const until = new Date(Date.now() + (failure.status.details?.retryAfterSeconds ?? 0) * 1000)
        setError(<LocaleAccount.UsernameTooManyTries at={localTime(until.toISOString())} />)
      } else if (failure instanceof ApiFailure && failure.code === 409) {
        const now = await onStale().catch(() => undefined)
        if (now) goOnFrom(now)
        else setError(messageOf(failure))
      }
      else if (cause?.field === 'spec.preferredName') setErrors({ typed: messageOf(failure) })
      else setError(messageOf(failure))
    }
    onBusy(false)
  }
  const settle = (settled: Record<string, unknown>) => send(async () => done(await call<Account>('accounts/me/username', { method: 'POST', body: { spec: settled } })))
  const ask = () =>
    send(async () => {
      await call('detailrequests', { method: 'POST', body: { spec: { detail: 'Username' } } })
      onChanged({ requests: (await call<DetailRequestList>('detailrequests')).items })
      toasts.add({ id: 'asked', status: 'success', title: <LocaleAccount.RequestSent /> })
      onClose()
    })
  const cancel = () =>
    send(async () => {
      const asked = requests.find((one) => one.spec.detail === 'Username')
      if (asked) {
        // Answered or taken back meanwhile: there is nothing waiting any more.
        await call(`detailrequests/${asked.metadata.name}`, { method: 'DELETE' }).catch(unlessGone)
      }
      await onStale()
      toasts.add({ id: 'asked', status: 'success', title: <LocaleAccount.RequestCanceled /> })
      onClose()
    })

  const submit = () => {
    setError(undefined)
    if (what === 'cancel') return cancel()
    if (what === 'legal') return held?.username ? settle({ username: held.username, showsLegalName: true }) : undefined
    if (!way) return setErrors({ way: text.choose })
    if (way === 'ask') return ask()
    if (!name) return setErrors({ typed: { initial: text.letter, last: text.lastName, other: text.name }[way] })
    // All of their legal name is what they go by with no preferred one.
    const isLegal = spec.legalName !== null && sameLetters(name, spec.legalName)
    const fault = isLegal ? undefined : check.faultOf(name, { legalName: spec.legalName, kept: undefined })
    const wrong = fault ?? (!username ? text.none : username === held?.username && held.reason === 'Taken' ? text.same : undefined)
    setErrors(wrong ? { typed: wrong } : {})
    if (wrong || (!isLegal && check.asksOf(name, { kept: undefined, action: showsLegal ? text.useLegal : text.save }))) return
    return settle({ username, preferredName: isLegal ? null : name, ...(showsLegal ? { showsLegalName: true } : {}) })
  }

  const type = (one: Exclude<Way, 'ask'>) => (value: string) => {
    setTyped((before) => ({ ...before, [one]: value }))
    setErrors({})
    setError(undefined)
    check.forget()
  }
  /** What a way comes to, under it: or while that can't be known, what it is. */
  const comesTo = (one: Exclude<Way, 'ask'>, otherwise: ReactNode) => {
    const by = nameBy(one)
    const makes = by && usernameFrom(by)
    return makes ? <LocaleAccount.WayComesTo name={by} username={makes} /> : otherwise
  }
  const radio = (one: Way, label: ReactNode, note: ReactNode) => (
    <Radio key={one} value={one} description={note}>
      {label}
    </Radio>
  )
  /** A way that something is typed for, and once it is chosen, the field for it. */
  const typing = (one: Exclude<Way, 'ask'>, label: ReactNode, note: ReactNode, asked: ReactNode) => [
    radio(one, label, comesTo(one, note)),
    way === one ? (
      <Asked key={`${one}-asked`}>
        <Field name="typed">
          <FieldLabel>{asked}</FieldLabel>
          <Input value={typed[one]} onValueChange={type(one)} autoComplete="off" />
          <FieldDescription>
            <LocaleAccount.ChangesPreferred />
          </FieldDescription>
          <FieldError />
        </Field>
        {showsLegal ? <ShowsLegal /> : null}
      </Asked>
    ) : null,
  ]

  return (
    <>
      <DialogTopBar>
        <DialogTitle>{DETAIL_NAMES.Username}</DialogTitle>
        <DialogClose label={<Locale.Close />} disabled={busy} />
      </DialogTopBar>
      <DialogBody>
        <Form id={form} errors={errors} onFormSubmit={submit} busy={busy}>
          <DialogDescription>
            {what === 'cancel' ? (
              <LocaleAccount.UsernameAsked />
            ) : what === 'legal' ? (
              <LocaleAccount.UsernameWouldBe username={held?.username ?? ''} />
            ) : held?.reason === 'Taken' ? (
              <LocaleAccount.UsernameTakenBy username={held.username ?? ''} />
            ) : held?.reason === 'TooMany' ? (
              <LocaleAccount.UsernameTooMany />
            ) : held?.reason === 'NotMade' ? (
              <LocaleAccount.UsernameNotMade />
            ) : (
              <LocaleAccount.UsernameNote />
            )}
          </DialogDescription>
          {what !== 'ways' ? null : ways.length > 1 ? (
            <Fieldset>
              <FieldsetLegend>
                <LocaleAccount.Ways />
              </FieldsetLegend>
              {/* Null, not undefined, while nothing is chosen: it is controlled all along. */}
              <RadioGroup<Way>
                value={way as Way}
                onValueChange={(next) => {
                  setWay(next)
                  setErrors({})
                  setError(undefined)
                  check.forget()
                }}
                aria-describedby={`${form}-way`}
              >
                {ways.map((one) =>
                  one === 'initial'
                    ? typing(one, <LocaleAccount.WayInitial />, <LocaleAccount.WayInitialNote />, <LocaleAccount.MiddleInitial />)
                    : one === 'last'
                      ? typing(one, <LocaleAccount.WayLast />, <LocaleAccount.WayLastNote />, <LocaleAccount.LastName />)
                      : one === 'other'
                        ? typing(one, <LocaleAccount.WayOther />, <LocaleAccount.WayOtherNote />, <Locale.PreferredName />)
                        : radio(one, <LocaleAccount.WayAsk />, <LocaleAccount.WayAskNote />)
                )}
              </RadioGroup>
              <Field name="way">
                <FieldError id={`${form}-way`} />
              </Field>
            </Fieldset>
          ) : (
            <p>
              <LocaleAccount.UsernameLocked /> <LocaleAccount.WayAskNote />
            </p>
          )}
          {what === 'legal' ? <ShowsLegal /> : null}
          <NameQuestion asked={check.asked} />
          {error ? <Refused>{error}</Refused> : null}
        </Form>
      </DialogBody>
      <DialogActions>
        <Button type="submit" form={form} variant="solid" destructive={what === 'cancel'} disabled={busy} focusableWhenDisabled aria-busy={busy || undefined}>
          {busy ? asking ? <Locale.Sending /> : <Locale.Saving /> : what === 'cancel' ? <LocaleAccount.CancelRequest /> : what === 'legal' || showsLegal ? <LocaleAccount.UseLegalName /> : way === 'ask' ? <LocaleAccount.SendRequest /> : <LocaleAccount.SavePreferredName />}
        </Button>
      </DialogActions>
    </>
  )
}
