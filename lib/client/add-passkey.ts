'use client'

import { useState } from 'react'
import type { Passkey, PasskeyChallenge } from '@fairgarden/id/lib/api/schemas'
import { useApi, useMessageOf } from '@fairgarden/id/lib/client/api'
import { alreadyOnDevice, register, rememberPasskeyHere, wasCancelled } from '@fairgarden/id/lib/client/passkeys'

/**
 * Adding a passkey for this device, wherever that is offered: `at` is where
 * the API asks for a challenge and takes the answer. Saying no to the device's
 * own prompt is not an error; the button is still there.
 */
export const useAddPasskey = (
  at: { challenge: string; passkeys: string },
  onAdded: () => Promise<void>,
  /** The device has one already. An error to show, unless this says what to do instead. */
  onAlready?: () => Promise<void>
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
    await call<Passkey>(at.passkeys, { method: 'POST', body: { spec: { credential } } })
  }

  const add = async () => {
    setBusy(true)
    setError(undefined)
    try {
      const already = await create().then(
        () => false,
        (failure: unknown) => {
          if (onAlready && alreadyOnDevice(failure)) return true
          throw failure
        }
      )
      rememberPasskeyHere()
      await (already ? onAlready!() : onAdded())
    } catch (failure) {
      if (!wasCancelled(failure)) setError(messageOf(failure))
    } finally {
      setBusy(false)
    }
  }

  return { add, busy, error }
}
