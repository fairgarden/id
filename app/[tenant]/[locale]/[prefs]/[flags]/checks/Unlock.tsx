'use client'

import { useId, useState, type ReactNode } from 'react'
import { Button } from '@fairgarden/design/actions/button'
import { useToastManager } from '@fairgarden/design/feedback/toast'
import { Field, FieldDescription, FieldError, FieldLabel } from '@fairgarden/design/forms/field'
import { Form } from '@fairgarden/design/forms/form'
import { Input } from '@fairgarden/design/forms/input'
import { Dialog, DialogActions, DialogBody, DialogClose, DialogDescription, DialogPopup, DialogTitle, DialogTopBar, DialogTrigger } from '@fairgarden/design/overlays/dialog'
import type { DetailName } from '@fairgarden/id/lib/api/schemas'
import { ApiFailure, useApi, useMessageOf } from '@fairgarden/id/lib/client/api'
import { focusOnceGone } from '@fairgarden/id/lib/client/focus'
import { Refused } from '@fairgarden/id/lib/ui/Refused'
import { useText } from '@fairgarden/localization/locale'
import { Locale } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/_locales'
import { LocaleChecks } from './_locales'
import { Whose } from './Whose'

/** What became of a lock that was another by then, or not there: still locked, unlocked by somebody, or no longer theirs to unlock, with `why` where the page itself does not say. */
export type Found = 'locked' | 'unlocked' | { why?: ReactNode }

/**
 * Lifting a lock, with why, which whose detail it is on reads: wherever a
 * locked detail is shown. The lock may be another by then than they were
 * shown: then what there is instead is shown and said, and what they wrote
 * stays for as long as there is one. `next` finds where the keyboard goes on,
 * as the button for it goes with the lock.
 */
export function Unlock({
  name,
  version,
  detail,
  person,
  onDone,
  again,
  next,
}: {
  name: string
  /** Of the lock they are shown. */
  version: string
  detail: DetailName
  person: string | null
  /** Have it shown as it is now, which the keyboard waits for. */
  onDone: () => void | Promise<void>
  /** It was not that lock any more: have what there is now shown, and say what that is. */
  again: () => Promise<Found>
  next: () => HTMLElement | null | undefined
}) {
  const form = useId()
  const call = useApi()
  const messageOf = useMessageOf()
  const toasts = useToastManager()
  const missing = useText(LocaleChecks.ReasonMissing)
  const action = useText(LocaleChecks.UnlockNow)
  const [open, setOpen] = useState(false)
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [error, setError] = useState<ReactNode>()

  const over = (status: 'success' | 'danger', title: ReactNode, more?: ReactNode) => {
    setOpen(false)
    // Whose it was, as they may be at another by now.
    toasts.add({
      id: 'saved',
      status,
      title,
      description: (
        <>
          <Whose person={person} detail={detail} /> {more}
        </>
      ),
    })
  }
  const submit = async () => {
    setError(undefined)
    setErrors(reason.trim() ? {} : { reason: missing })
    if (!reason.trim()) return
    setBusy(true)
    try {
      await call(`detaillocks/${name}`, { method: 'DELETE', body: { metadata: { resourceVersion: version }, spec: { reason } } })
      over('success', <LocaleChecks.Told />)
      await onDone()
      focusOnceGone(next)
    } catch (failure) {
      const another = failure instanceof ApiFailure && (failure.code === 404 || failure.code === 409)
      const found = another ? await again().catch(() => undefined) : undefined
      if (!found) setError(messageOf(failure))
      else if (found === 'locked') setError(<LocaleChecks.LockedAgain action={action} />)
      else {
        // By somebody else, or by this, whose answer was lost.
        if (found === 'unlocked') over('success', <LocaleChecks.UnlockedAlready />)
        else over('danger', <Locale.SaveFailed />, found.why)
        // To the page itself, where nothing of this is left on it.
        focusOnceGone(() => next() ?? document.getElementById('main'))
      }
    }
    setBusy(false)
  }

  return (
    // Not away from what is being sent: what comes of it is said here.
    <Dialog open={open} onOpenChange={(next) => (busy ? undefined : setOpen(next))}>
      <DialogTrigger size="sm">
        <LocaleChecks.UnlockNow />
      </DialogTrigger>
      <DialogPopup>
        <DialogTopBar>
          <DialogTitle>
            <LocaleChecks.UnlockTitle />
          </DialogTitle>
          <DialogClose label={<Locale.Close />} disabled={busy} />
        </DialogTopBar>
        <DialogBody>
          <Form id={form} errors={errors} onFormSubmit={submit} busy={busy}>
            <DialogDescription>
              <LocaleChecks.UnlockNote />
            </DialogDescription>
            <p>
              <Whose person={person} detail={detail} />
            </p>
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
            {error ? <Refused>{error}</Refused> : null}
          </Form>
        </DialogBody>
        <DialogActions>
          <Button type="submit" form={form} variant="solid" disabled={busy} focusableWhenDisabled aria-busy={busy || undefined}>
            {busy ? <Locale.Sending /> : <LocaleChecks.UnlockNow />}
          </Button>
        </DialogActions>
      </DialogPopup>
    </Dialog>
  )
}
