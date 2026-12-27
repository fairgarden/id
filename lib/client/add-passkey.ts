'use client'

import { useState } from 'react'
import type { Passkey, PasskeyChallenge } from '@fairgarden/id/lib/api/schemas'
import { sendAndLook, useApi, useMessageOf } from '@fairgarden/id/lib/client/api'
import { alreadyOnDevice, register, rememberPasskeyHere, wasCancelled } from '@fairgarden/id/lib/client/passkeys'

/**
 * Adding a passkey for this device, wherever that is offered: `at` is where
 * the API asks for a challenge and takes the answer. Saying no to the device's
 * own prompt is not an error; the button is still there.
 */
export const useAddPasskey = (
  at: { challenge: string; passkeys: string },
  {
    onAdded,
    onAlready,
    isThere,
    goOn,
  }: {
    onAdded: () => Promise<void>
    /** The device has one already, which it knows by those the account has. What to say of that, if anything. */
    onAlready: () => Promise<string | void>
    /** Whether the account has one more, where no answer came to that. */
    isThere: () => Promise<boolean>
    /** What else there may be to do about it being refused, and whether that was all of it. */
    goOn?: (failure: unknown) => Promise<boolean>
  }
) => {
  const call = useApi()
  const messageOf = useMessageOf()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string>()

  const create = async () => {
    const challenge = await call<PasskeyChallenge>(at.challenge, {
      method: 'POST',
      body: { spec: { purpose: 'Register' } },
    })
    const credential = await register(challenge.status.options)
    await sendAndLook<unknown>(
      () => call<Passkey>(at.passkeys, { method: 'POST', body: { spec: { credential } } }),
      async () => (await isThere()) || undefined
    )
  }

  const add = async () => {
    setBusy(true)
    setError(undefined)
    try {
      const already = await create().then(
        () => false,
        (failure: unknown) => {
          if (alreadyOnDevice(failure)) return true
          throw failure
        }
      )
      rememberPasskeyHere()
      if (already) setError((await onAlready()) ?? undefined)
      else await onAdded()
    } catch (failure) {
      if (!wasCancelled(failure) && !(await goOn?.(failure))) setError(messageOf(failure))
    } finally {
      setBusy(false)
    }
  }

  return { add, busy, error }
}
