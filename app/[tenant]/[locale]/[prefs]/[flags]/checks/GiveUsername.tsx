'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Button } from '@fairgarden/design/actions/button'
import { Alert } from '@fairgarden/design/feedback/alert'
import { useToastManager } from '@fairgarden/design/feedback/toast'
import { Field, FieldDescription, FieldError, FieldLabel } from '@fairgarden/design/forms/field'
import { Form, FormActions } from '@fairgarden/design/forms/form'
import { Input } from '@fairgarden/design/forms/input'
import { Radio } from '@fairgarden/design/forms/radio'
import { ApiFailure, useMessageOf } from '@fairgarden/id/lib/client/api'
import { useSession } from '@fairgarden/id/lib/client/session'
import { Note } from '@fairgarden/id/lib/ui/Page'
import { Refused } from '@fairgarden/id/lib/ui/Refused'
import { usernameIn } from '@fairgarden/id/lib/username'
import { useText } from '@fairgarden/localization/locale'
import { Locale } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/_locales'
import { LocaleChecks } from './_locales'
import { Choice } from './DecisionForm'
import { Whose } from './Whose'

type Outcome = 'Given' | 'TurnedDown'
export type Gives = { outcome: 'Given'; username: string } | { outcome: 'TurnedDown'; reason: string }

/**
 * Giving somebody a username, where the one that their name makes is taken: by
 * the same rules as one that is made, so what is typed is shown as it will be.
 * What was typed stays, also when it is refused; and once the form is gone,
 * that it was refused is still said.
 */
export function GiveUsername({ person, taken, over, onAnswer, onStale }: {
  person: string | null
  /** The one that their name makes, where it makes one. */
  taken: string | undefined
  /** Somebody has answered it, and how: what is typed here can be read, and not sent. */
  over?: ReactNode
  onAnswer: (answer: Gives) => Promise<void>
  /** It was not as they were shown it: have it shown as it is. */
  onStale: () => Promise<ReactNode>
}) {
  const messageOf = useMessageOf()
  const toasts = useToastManager()
  const me = useSession().session?.status.account?.displayName
  const [outcome, setOutcome] = useState<Outcome | null>(null)
  // Theirs, for them to go on from: another by now, until they type.
  const [typed = taken ?? '', setTyped] = useState<string>()
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [error, setError] = useState<ReactNode>()
  const here = useRef(true)
  useEffect(() => {
    here.current = true
    return () => {
      here.current = false
    }
  }, [])
  const username = usernameIn(typed)
  const text = {
    choose: useText(Locale.GenderMissing),
    username: useText(LocaleChecks.GivenMissing),
    taken: useText(LocaleChecks.GivenTaken, { username: username ?? '' }),
    reason: useText(LocaleChecks.ReasonMissing),
  }

  const submit = async () => {
    setError(undefined)
    const wrong: Record<string, string> = outcome === null ? { outcome: text.choose } : outcome === 'Given' ? (!username ? { username: text.username } : username === taken ? { username: text.taken } : {}) : reason.trim() ? {} : { reason: text.reason }
    setErrors(wrong)
    if (outcome === null || Object.keys(wrong).length > 0) return
    setBusy(true)
    try {
      await onAnswer(outcome === 'Given' ? { outcome, username: username! } : { outcome, reason })
    } catch (failure) {
      const gone = () => {
        if (!here.current) toasts.add({ status: 'danger', title: failure instanceof ApiFailure && failure.unanswered ? <Locale.ErrorUnanswered /> : <Locale.SaveFailed />, description: <Whose person={person} detail="Username" /> })
        return !here.current
      }
      if (gone()) return
      const [code, causes] = failure instanceof ApiFailure ? [failure.code, failure.status.details?.causes ?? []] : [0, []]
      if (causes.some((cause) => cause.reason === 'UsernameTaken')) setErrors({ username: text.taken })
      else if (causes.some(({ field }) => field === 'spec.username')) setErrors({ username: text.username })
      else if (causes.some(({ field }) => field === 'spec.reason')) setErrors({ reason: messageOf(failure) })
      else if (causes.some((cause) => cause.reason === 'UsernameUnavailable')) setError(<LocaleChecks.GivenUnavailable />)
      else if (code === 409) {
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
      } else setError(code === 403 ? <LocaleChecks.NotYours /> : code === 404 ? <LocaleChecks.Gone /> : code === 503 ? <LocaleChecks.UnknownNote /> : messageOf(failure))
    }
    setBusy(false)
  }

  return (
    <Form errors={errors} onFormSubmit={submit} busy={busy}>
      {over ? (
        <Alert status="danger" statusLabel={<Locale.StatusError />} title={<LocaleChecks.AnsweredTitle />}>
          <LocaleChecks.AnsweredNote /> {over}
        </Alert>
      ) : null}
      <Choice name="outcome" label={<LocaleChecks.AnswerUsername />} value={outcome} onChange={(next: Outcome) => (setOutcome(next), setErrors({}))}>
        <Radio value="Given">
          <LocaleChecks.AnswerGiven />
        </Radio>
        <Radio value="TurnedDown">
          <LocaleChecks.AnswerOther />
        </Radio>
      </Choice>
      {outcome === 'Given' ? (
        <Field name="username">
          <FieldLabel>
            <LocaleChecks.GivenUsername />
          </FieldLabel>
          <Input
            value={typed}
            onValueChange={(next) => {
              setTyped(next)
              setErrors({})
            }}
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
          />
          <FieldDescription>
            {username && username !== taken ? <LocaleChecks.GivenBecomes username={username} /> : null} <LocaleChecks.GivenNote />
          </FieldDescription>
          <FieldError />
        </Field>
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
