'use client'

import { use, useId, useState } from 'react'
import { Button } from '@fairgarden/design/actions/button'
import { Skeleton } from '@fairgarden/design/feedback/skeleton'
import { Badge } from '@fairgarden/design/feedback/badge'
import { useToastManager } from '@fairgarden/design/feedback/toast'
import { Field, FieldDescription, FieldError, FieldLabel } from '@fairgarden/design/forms/field'
import { Form } from '@fairgarden/design/forms/form'
import { Input } from '@fairgarden/design/forms/input'
import { Dialog, DialogActions, DialogBody, DialogClose, DialogDescription, DialogPopup, DialogTitle, DialogTopBar } from '@fairgarden/design/overlays/dialog'
import type { Account, Address, DetailName, DetailRequest, DetailRequestList, DetailValue } from '@fairgarden/id/lib/api/schemas'
import { ApiFailure, unlessGone, useApi, useMessageOf } from '@fairgarden/id/lib/client/api'
import { useNameCheck } from '@fairgarden/id/lib/client/preferred-name'
import { localTime } from '@fairgarden/id/lib/client/time'
import { nameFrom } from '@fairgarden/id/lib/display-name'
import { Link } from '@fairgarden/id/lib/link'
import { BothSides, DETAIL_NAMES, Reads, Said, Standing, Verified } from '@fairgarden/id/lib/ui/Standing'
import { NameQuestion } from '@fairgarden/id/lib/ui/NameQuestion'
import { Refused } from '@fairgarden/id/lib/ui/Refused'
import { useText } from '@fairgarden/localization/locale'
import { Locale } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/_locales'
import { LocaleAccount } from './_locales'
import { AddressFields, tidy, Waiting } from './AddressFields'

/** What they can ask of a detail. */
export type Wanted = 'check' | 'change'
/** What they are asking, and the button they pressed for it. */
export interface Asks {
  detail: DetailName
  wants: Wanted
  from: HTMLElement
}

/** What an account has for a detail somebody can check. */
export const valueOf = ({ spec }: Account, detail: DetailName): DetailValue | null => {
  if (detail === 'LegalName' || detail === 'PreferredName') {
    const name = detail === 'LegalName' ? spec.legalName : spec.preferredName
    return name ? { name } : null
  }
  const address = detail === 'MailingAddress' ? spec.mailingAddress : spec.residentialAddress
  return address ? { address } : null
}
const isName = (detail: DetailName) => detail === 'LegalName' || detail === 'PreferredName'

/** Where a detail says how it stands, for what opened from there to go back to. */
const placeOf = (detail: DetailName) => `standing-${detail}`

/**
 * How one detail stands: whether somebody checked it, whether it is locked,
 * and what they asked about it; and what there is to do about that, which
 * opens over the page. It is as tall whatever it says.
 */
export function DetailStanding({
  detail,
  account,
  requests,
  changed,
  onAsk,
}: {
  detail: DetailName
  account: Account
  requests: DetailRequest[]
  /** Whether what is typed is another than what is kept. */
  changed: boolean
  onAsk: (asks: Asks) => void
}) {
  const waiting = use(Waiting)
  if (waiting) {
    return (
      <Standing>
        <Skeleton width="10ch" />
      </Standing>
    )
  }
  const { status } = account
  const value = valueOf(account, detail)
  const verified = status[`${detail[0].toLowerCase()}${detail.slice(1)}Verified` as 'legalNameVerified']
  const lock = status.locks.find((one) => one.detail === detail)
  const request = requests.find(({ spec }) => spec.detail === detail)
  const asked = request?.status.phase === 'Waiting' ? request : undefined
  const change = asked?.spec.change
  /** The lock is on the name they go by, and that is their legal one: there is nothing here to be verified. */
  const goesByLegal = detail === 'PreferredName' && lock && !value
  /** What there is to press: what they asked already, or what they can still ask. */
  const offers: Wanted[] = asked ? [change ? 'change' : 'check'] : [...(value && !verified ? ['check' as const] : []), ...(lock ? ['change' as const] : [])]
  return (
    <div id={placeOf(detail)}>
      <Standing
        action={
          <>
            {request?.status.phase === 'TurnedDown' || request?.status.phase === 'Refused' ? (
              <Button variant="text" size="sm" render={<Link href="/account/checks" />}>
                <LocaleAccount.SeeWhy />
              </Button>
            ) : null}
            {offers.map((wants, at) => (
              // By their place: what was pressed is still there when it says something else.
              <Button key={at} variant="text" size="sm" onClick={({ currentTarget: from }) => onAsk({ detail, wants, from })}>
                {wants === 'check' ? asked ? <LocaleAccount.CancelRequest /> : <LocaleAccount.AskCheck /> : asked ? <LocaleAccount.SeeChange /> : <LocaleAccount.AskChange />}
              </Button>
            ))}
            {verified && !lock ? (
              // In the room there is for a button, so that nothing moves as they type; and there before it says so, to be read out once.
              <span role="status">
                {changed ? (
                  <Said>
                    <LocaleAccount.StandingUnsaved />
                  </Said>
                ) : null}
              </span>
            ) : null}
          </>
        }
      >
        {asked && !change ? (
          <Badge status="info">
            <LocaleAccount.StandingWaiting />
          </Badge>
        ) : goesByLegal ? null : value || lock ? (
          <Verified verified={verified} />
        ) : (
          <Said>
            <LocaleAccount.StandingNone />
          </Said>
        )}
        {lock ? (
          <Said>
            {change ? <LocaleAccount.StandingChange /> : goesByLegal ? <LocaleAccount.StandingLegal /> : lock.onNameTag ? <LocaleAccount.StandingTag /> : <Locale.LockedSince since={localTime(lock.since)} />}
          </Said>
        ) : null}
      </Standing>
    </div>
  )
}

/**
 * Asking for something of a detail, over the page it is kept on. Outside that
 * page's form, which has its own to send: see `ProfileSection`.
 */
export function AskingDialog({ open, asks, ...rest }: { open: boolean; asks: Asks | undefined } & Omit<AskingProps, 'detail' | 'wants' | 'busy' | 'onBusy'>) {
  const [busy, setBusy] = useState(false)
  /** Back to what they pressed, or to what there is in its place by then. */
  const back = () => (asks?.from.isConnected ? asks.from : asks && document.getElementById(placeOf(asks.detail))?.querySelector<HTMLElement>('button, a')) || true
  return (
    // Not away from what is being sent: its answer would close what they opened next.
    <Dialog open={open} onOpenChange={(next) => (next || busy ? undefined : rest.onClose())}>
      <DialogPopup finalFocus={back}>{open && asks ? <Asking detail={asks.detail} wants={asks.wants} busy={busy} onBusy={setBusy} {...rest} /> : null}</DialogPopup>
    </Dialog>
  )
}

interface AskingProps {
  detail: DetailName
  wants: Wanted
  /** Whether something is being sent. */
  busy: boolean
  onBusy: (busy: boolean) => void
  account: Account
  requests: DetailRequest[]
  /** What they had typed for it as it was found to be locked, for them to ask for that. */
  typed?: DetailValue
  onAsked: (requests: DetailRequest[]) => void
  /** It was not as this page has it: have that asked for again. */
  onStale: () => Promise<Account>
  /** It is not locked any more: this is what they wanted, for them to save themselves. */
  onUnlocked: (value: DetailValue) => void
  onClose: () => void
}

/** Asking for something of a detail, or taking that back, and what becomes of it: who sees what, before they do. */
function Asking({ detail, wants, busy, onBusy, account, requests, typed, onAsked, onStale, onUnlocked, onClose }: AskingProps) {
  const form = useId()
  const call = useApi()
  const messageOf = useMessageOf()
  const check = useNameCheck()
  const toasts = useToastManager()
  const action = useText(LocaleAccount.SendRequest)
  const missing = useText(Locale.LegalNameMissing)
  const noOther = useText(LocaleAccount.OtherNameMissing)
  const changedMeanwhile = useText(LocaleAccount.AskStale)
  const unlockedMeanwhile = useText(LocaleAccount.AskUnlocked)
  const now = valueOf(account, detail)
  const lock = account.status.locks.find((one) => one.detail === detail)
  const asked = requests.find(({ spec, status }) => spec.detail === detail && status.phase === 'Waiting')
  const [name, setName] = useState(typed?.name ?? now?.name ?? '')
  const [address, setAddress] = useState<Address>(typed?.address ?? now?.address ?? {})
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [error, setError] = useState<string>()
  const changing = wants === 'change' && !asked
  const { displayName } = account.status
  /** Whoever checks it sees that name with it: the legal one where there is no other, which they may not think of. */
  const known = { which: !displayName || (detail === 'LegalName' && !account.spec.preferredName) ? 'none' : account.spec.preferredName ? 'preferred' : 'legal', name: displayName ?? '' }

  const wanted = (): DetailValue => (isName(detail) ? { name: nameFrom(name) } : { address: tidy(address) })

  const send = async (act: () => Promise<unknown>, done: React.ReactNode) => {
    onBusy(true)
    setError(undefined)
    try {
      await act()
      onAsked((await call<DetailRequestList>('detailrequests')).items)
      toasts.add({ id: 'asked', status: 'success', title: done })
      onBusy(false)
      onClose()
    } catch (failure) {
      const about = failure instanceof ApiFailure ? failure.status.details?.causes?.[0]?.field : undefined
      if (about === 'spec.change.name') setErrors({ name: messageOf(failure) })
      else if (failure instanceof ApiFailure && failure.code === 409) {
        const fresh = await onStale().catch(() => undefined)
        const unlocked = changing && fresh && !fresh.status.locks.some((one) => one.detail === detail)
        if (unlocked) onUnlocked(wanted())
        setError(!fresh ? messageOf(failure) : unlocked ? unlockedMeanwhile : changedMeanwhile)
      } else setError(messageOf(failure))
      onBusy(false)
    }
  }
  const ask = (change?: DetailValue) => send(() => call('detailrequests', { method: 'POST', body: { spec: { detail, ...(change ? { change } : {}) } } }), <LocaleAccount.RequestSent />)

  const submit = () => {
    if (!changing) return ask()
    const value = wanted()
    if (!isName(detail)) return ask(value)
    const fault = !value.name && !now ? noOther : detail === 'LegalName' ? (value.name ? check.legalFault(value.name) : missing) : check.faultOf(name, { legalName: account.spec.legalName, kept: now?.name })
    setErrors(fault ? { name: fault } : {})
    if (fault || (detail === 'PreferredName' && check.asksOf(name, { kept: now?.name, action }))) return
    return ask(value)
  }

  return (
    <>
      <DialogTopBar>
        <DialogTitle>{DETAIL_NAMES[detail]}</DialogTitle>
        <DialogClose label={<Locale.Close />} disabled={busy} />
      </DialogTopBar>
      <DialogBody>
        <Form id={form} errors={errors} onFormSubmit={submit} busy={busy}>
          <DialogDescription>{wants === 'change' ? lock?.onNameTag ? <LocaleAccount.ChangeNoteTag /> : <LocaleAccount.ChangeNote /> : detail === 'PreferredName' ? <LocaleAccount.AskNotePreferred /> : <LocaleAccount.AskNote {...known} how={detail === 'MailingAddress' ? 'letter' : 'show'} />}</DialogDescription>
          {lock ? (
            <Said>
              <Locale.LockedSince since={localTime(lock.since)} />
            </Said>
          ) : null}
          {/* As it is kept, which may not be what is typed on the page. */}
          {asked?.spec.change ? <BothSides now={now} then={asked.spec.change} /> : wants === 'check' ? <Reads value={now} /> : null}
          {!changing ? null : isName(detail) ? (
            <Field name="name">
              <FieldLabel>{detail === 'LegalName' ? <Locale.LegalName /> : <Locale.PreferredName />}</FieldLabel>
              <Input
                value={name}
                onValueChange={(next) => {
                  setName(next)
                  setErrors({})
                  check.forget()
                }}
              />
              {detail === 'PreferredName' && now ? (
                <FieldDescription>
                  <LocaleAccount.ChangeEmpty />
                </FieldDescription>
              ) : null}
              <FieldError />
            </Field>
          ) : (
            <>
              <AddressFields prefix="change" address={address} onChange={setAddress} />
              <Said>
                <LocaleAccount.ChangeEmpty />
              </Said>
            </>
          )}
          {changing ? (
            <Said>
              <LocaleAccount.ChangeSeen {...known} />
            </Said>
          ) : null}
          <NameQuestion asked={check.asked} />
          {error ? <Refused>{error}</Refused> : null}
        </Form>
      </DialogBody>
      <DialogActions>
        {asked ? (
          <Button
            variant="solid"
            destructive
            disabled={busy}
            focusableWhenDisabled
            aria-busy={busy || undefined}
            onClick={() =>
              send(
                // Decided or taken back meanwhile: there is nothing waiting any more.
                () => call(`detailrequests/${asked.metadata.name}`, { method: 'DELETE' }).catch(unlessGone),
                <LocaleAccount.RequestCanceled />
              )
            }
          >
            {busy ? <Locale.Sending /> : <LocaleAccount.CancelRequest />}
          </Button>
        ) : (
          <Button type="submit" form={form} variant="solid" disabled={busy} focusableWhenDisabled aria-busy={busy || undefined}>
            {busy ? <Locale.Sending /> : <LocaleAccount.SendRequest />}
          </Button>
        )}
      </DialogActions>
    </>
  )
}
