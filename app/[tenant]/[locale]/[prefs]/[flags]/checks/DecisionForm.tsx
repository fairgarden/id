'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Button } from '@fairgarden/design/actions/button'
import { Alert } from '@fairgarden/design/feedback/alert'
import { useToastManager } from '@fairgarden/design/feedback/toast'
import { Checkbox } from '@fairgarden/design/forms/checkbox'
import { Field, FieldDescription, FieldError, FieldLabel } from '@fairgarden/design/forms/field'
import { Fieldset, FieldsetLegend } from '@fairgarden/design/forms/fieldset'
import { Form, FormActions } from '@fairgarden/design/forms/form'
import { Input } from '@fairgarden/design/forms/input'
import { Radio } from '@fairgarden/design/forms/radio'
import { RadioGroup } from '@fairgarden/design/forms/radio-group'
import type { Address, DetailMethod, DetailName, DetailValue } from '@fairgarden/id/lib/api/schemas'
import { ApiFailure, useMessageOf } from '@fairgarden/id/lib/client/api'
import { useSession } from '@fairgarden/id/lib/client/session'
import { nameFrom } from '@fairgarden/id/lib/display-name'
import { Note } from '@fairgarden/id/lib/ui/Page'
import { Refused } from '@fairgarden/id/lib/ui/Refused'
import { useText } from '@fairgarden/localization/locale'
import { Locale } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/_locales'
import { AddressFields, sameAddress, tidy } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/account/AddressFields'
import { LocaleChecks } from './_locales'
import { Whose } from './Whose'

type Outcome = 'Right' | 'Wrong' | 'TurnedDown'

/** What somebody says of a detail, as the API takes it. */
export interface Answer {
  outcome: Outcome
  method?: DetailMethod
  otherMethod?: string
  correction?: DetailValue
  reason?: string
  lock?: boolean
}

/** The ways to check each detail that show it is right, as the API has them too. */
const WAYS: Record<DetailName, readonly DetailMethod[]> = {
  LegalName: ['IdentityDocument', 'VoidedCheck', 'Payment', 'Other'],
  PreferredName: ['InUse', 'InPerson', 'Other'],
  MailingAddress: ['Letter', 'Other'],
  ResidentialAddress: ['IdentityDocument', 'OfficialMail', 'Other'],
}

/** One choice, with its question over it and what is wrong with it under. */
export function Choice<Value extends string>({ name, label, value, onChange, children }: { name: string; label: ReactNode; value: Value | null; onChange: (value: Value) => void; children: ReactNode }) {
  return (
    <Fieldset>
      <FieldsetLegend>{label}</FieldsetLegend>
      {/* Null, not undefined, while nothing is chosen: it is controlled all along. */}
      <RadioGroup<Value> value={value as Value} onValueChange={onChange} aria-describedby={`${name}-error`}>
        {children}
      </RadioGroup>
      <Field name={name}>
        <FieldError id={`${name}-error`} />
      </Field>
    </Fieldset>
  )
}

/** Each way in words: a license shows more of somebody where it is an address that is checked. */
const wayOf = (detail: DetailName, method: DetailMethod): ReactNode =>
  ({
    Letter: <LocaleChecks.HowLetter />,
    OfficialMail: <LocaleChecks.HowOfficialMail />,
    IdentityDocument: detail === 'ResidentialAddress' ? <LocaleChecks.HowDocumentAddress /> : <LocaleChecks.HowDocument />,
    VoidedCheck: <LocaleChecks.HowVoidedCheck />,
    Payment: <LocaleChecks.HowPayment />,
    InUse: <LocaleChecks.HowInUse />,
    InPerson: <LocaleChecks.HowInPerson />,
    Other: <LocaleChecks.HowOther />,
  })[method]

/**
 * What came of checking a detail: that it is right, that it is wrong and what
 * is right, or that it could not be checked. `answers` are those there are:
 * with `Wrong` alone, it is put right with nobody having asked.
 *
 * What is typed stays for as long as the form does: under another answer, and
 * when it is refused. Where the detail is another by then, that is shown over
 * it, for them to look at and answer again. Once the form is gone, with the
 * page or with whose detail it was, that it was refused is still said.
 */
export function DecisionForm({
  detail,
  person,
  value,
  now,
  version,
  answers,
  change = false,
  locked,
  mayLock,
  mayUnlock,
  over,
  entered = false,
  onAnswer,
  onStale,
}: {
  detail: DetailName
  person: string | null
  /** What there is to check: where they ask for a change, what they would have. */
  value: DetailValue | null
  /** What the detail reads now, where that is another. */
  now?: DetailValue | null
  /** Of what they are shown. */
  version: string
  answers: Outcome[]
  /** Whether it is a change they ask for, and not a check. */
  change?: boolean
  locked: boolean
  mayLock: boolean
  mayUnlock: boolean
  /** Somebody has answered it, and how: what is typed here can be read, and not sent. */
  over?: ReactNode
  /** Whether they just asked for the form, for the keyboard to go on in it. */
  entered?: boolean
  /** Send it; what it is refused with is said here, with everything still as it was filled in. */
  onAnswer: (answer: Answer) => Promise<void>
  /** It was not as they were shown it: have it shown as it is, and say what else there is to say of that. */
  onStale: () => Promise<ReactNode>
}) {
  const messageOf = useMessageOf()
  const toasts = useToastManager()
  const me = useSession().session?.status.account?.displayName
  const choose = useText(Locale.GenderMissing)
  const missing = { name: useText(Locale.LegalNameMissing), reason: useText(LocaleChecks.ReasonMissing), address: useText(Locale.ErrorInvalid), way: useText(LocaleChecks.HowOtherMissing) }
  const same = {
    checked: useText(LocaleChecks.CorrectionSame, { answer: useText(LocaleChecks.AnswerRight) }),
    asked: useText(LocaleChecks.CorrectionAsked, { answer: useText(LocaleChecks.AnswerAccept) }),
    kept: useText(LocaleChecks.CorrectionKept, { answer: useText(LocaleChecks.AnswerNone) }),
  }
  const [outcome, setOutcome] = useState<Outcome | null>(answers.length === 1 ? answers[0] : null)
  const [method, setMethod] = useState<DetailMethod | null>(null)
  const [way, setWay] = useState('')
  const [reason, setReason] = useState('')
  /** What they would have it read, once they type: until then, what it does. */
  const [name = value?.name ?? '', setName] = useState<string>()
  const [address = value?.address ?? {}, setAddress] = useState<Address>()
  /** Whether it is to be locked, once they say: until then, as it is. */
  const [lock = locked, setLock] = useState<boolean>()
  const [busy, setBusy] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [error, setError] = useState<ReactNode>()
  const form = useRef<HTMLFormElement>(null)
  const here = useRef(true)
  useEffect(() => {
    here.current = true
    return () => {
      here.current = false
    }
  }, [])
  useEffect(() => {
    if (entered) form.current?.querySelector<HTMLElement>('input:not([type=radio]), textarea')?.focus()
  }, [entered])
  const isName = detail === 'PreferredName' || detail === 'LegalName'
  const settles = outcome === 'Right' || outcome === 'Wrong'
  const offersLock = settles && (locked ? mayUnlock : mayLock)

  // That it is right was said of what it read then. What they typed is theirs whatever it reads.
  const [seen, setSeen] = useState(version)
  if (seen !== version) {
    setSeen(version)
    if (outcome === 'Right' && !over) setOutcome(null)
  }

  const correction: DetailValue = isName ? { name: nameFrom(name) } : { address: tidy(address) }
  const reads = (other: DetailValue | null | undefined) => (isName ? correction.name === nameFrom(other?.name) : sameAddress(correction.address ?? null, other?.address ?? null))
  /** Putting it right with what it is would tell them that something was changed, and nothing was. Where it is not a question, it says that it is right. */
  const unchanged = answers.length === 1 ? undefined : reads(value) ? (change ? same.asked : same.checked) : change && reads(now) ? same.kept : undefined

  const submit = async () => {
    setError(undefined)
    const wrong = {
      ...(outcome ? {} : { outcome: choose }),
      ...(settles && !method ? { method: choose } : {}),
      ...(settles && method === 'Other' && !way.trim() ? { way: missing.way } : {}),
      ...(outcome === 'Wrong' && isName ? (!correction.name ? { name: missing.name } : unchanged ? { name: unchanged } : {}) : {}),
      ...(outcome === 'Wrong' && !isName ? (!correction.address ? { 'correction.streetAddress': missing.address } : unchanged ? { 'correction.streetAddress': unchanged } : {}) : {}),
      ...(outcome === 'TurnedDown' && !reason.trim() ? { reason: missing.reason } : {}),
    }
    setErrors(wrong)
    if (!outcome || Object.keys(wrong).length > 0) return
    setBusy(true)
    try {
      await onAnswer({
        outcome,
        ...(settles ? { method: method!, ...(method === 'Other' ? { otherMethod: way } : {}) } : { reason }),
        // Said wherever it is asked: what it is by then may be another than what it was.
        ...(offersLock ? { lock } : {}),
        ...(outcome === 'Wrong' ? { correction } : {}),
      })
    } catch (failure) {
      /** With the page or the record that it was on: also while they wait for what it is by then. */
      const gone = () => {
        if (!here.current) toasts.add({ status: 'danger', title: failure instanceof ApiFailure && failure.unanswered ? <Locale.ErrorUnanswered /> : <Locale.SaveFailed />, description: <Whose person={person} detail={detail} /> })
        return !here.current
      }
      if (gone()) return
      if (failure instanceof ApiFailure && failure.code === 409) {
        const said = await onStale().then(
          (more) => (
            <>
              <LocaleChecks.Changed /> {more}
            </>
          ),
          () => messageOf(failure)
        )
        if (gone()) return
        setError(said)
      } else {
        const about = failure instanceof ApiFailure ? (failure.status.details?.causes ?? []) : []
        const names: Record<string, string> = { 'spec.reason': 'reason', 'spec.method': 'method', 'spec.otherMethod': 'way', 'spec.correction.name': 'name' }
        setErrors(Object.fromEntries(about.map(({ field = '' }) => [names[field] ?? field.replace(/^spec\.correction\.address/, 'correction'), messageOf(failure)])))
        const code = failure instanceof ApiFailure ? failure.code : 0
        setError(code === 403 ? <LocaleChecks.NotYours /> : code === 404 ? <LocaleChecks.Gone /> : code === 503 ? <LocaleChecks.UnknownNote /> : messageOf(failure))
      }
    }
    setBusy(false)
  }

  return (
    <Form ref={form} errors={errors} onFormSubmit={submit} busy={busy}>
      {over ? (
        <Alert status="danger" statusLabel={<Locale.StatusError />} title={<LocaleChecks.AnsweredTitle />}>
          <LocaleChecks.AnsweredNote /> {over}
        </Alert>
      ) : null}
      {answers.length > 1 ? (
        <Choice name="outcome" label={<LocaleChecks.Answer />} value={outcome} onChange={(next: Outcome) => (setOutcome(next), setErrors({}))}>
          <Radio value="Right">{change ? <LocaleChecks.AnswerAccept /> : detail === 'PreferredName' ? <LocaleChecks.AnswerKnown /> : <LocaleChecks.AnswerRight />}</Radio>
          {answers.includes('Wrong') ? (
            <Radio value="Wrong">
              <LocaleChecks.AnswerWrong />
            </Radio>
          ) : null}
          <Radio value="TurnedDown">{detail === 'PreferredName' ? <LocaleChecks.AnswerOther /> : <LocaleChecks.AnswerNone />}</Radio>
        </Choice>
      ) : null}
      {outcome === 'Wrong' ? (
        isName ? (
          <Field name="name">
            <FieldLabel>
              <Locale.LegalName />
            </FieldLabel>
            <Input value={name} onValueChange={setName} />
            <FieldError />
          </Field>
        ) : (
          <AddressFields prefix="correction" address={address} onChange={(next) => setAddress((before = value?.address ?? {}) => (typeof next === 'function' ? next(before) : next))} />
        )
      ) : null}
      {settles ? (
        <>
          <Choice name="method" label={<LocaleChecks.How />} value={method} onChange={(next: DetailMethod) => (setMethod(next), setErrors(({ method: _chosen, way: _said, ...rest }) => rest))}>
            {WAYS[detail].map((one) => (
              <Radio key={one} value={one}>
                {wayOf(detail, one)}
              </Radio>
            ))}
          </Choice>
          {method === 'Other' ? (
            <Field name="way">
              <FieldLabel>
                <LocaleChecks.HowOtherSaid />
              </FieldLabel>
              <Input value={way} onValueChange={setWay} maxLength={200} />
              <FieldDescription>
                <LocaleChecks.HowOtherNote />
              </FieldDescription>
              <FieldError />
            </Field>
          ) : null}
        </>
      ) : null}
      {outcome === 'TurnedDown' ? (
        <Field name="reason">
          <FieldLabel>
            <LocaleChecks.Reason />
          </FieldLabel>
          <Input multiline rows={3} maxLength={500} value={reason} onValueChange={setReason} />
          <FieldDescription>
            <LocaleChecks.ReasonNote />
          </FieldDescription>
          <FieldError />
        </Field>
      ) : null}
      {offersLock ? (
        <Checkbox checked={lock} onCheckedChange={(checked) => setLock(checked === true)} description={<LocaleChecks.LockNote />}>
          <LocaleChecks.Lock />
        </Checkbox>
      ) : null}
      {over ? null : (
        <>
          {error ? <Refused>{error}</Refused> : null}
          <FormActions>
            <Button type="submit" variant="solid" disabled={busy} aria-busy={busy || undefined}>
              {busy ? <Locale.Saving /> : <LocaleChecks.SaveAnswer />}
            </Button>
          </FormActions>
          {me ? (
            <Note>
              <LocaleChecks.SeenBy name={me} />
            </Note>
          ) : null}
        </>
      )}
    </Form>
  )
}
