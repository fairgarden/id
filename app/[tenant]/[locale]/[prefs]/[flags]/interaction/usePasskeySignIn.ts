'use client'

import { useRef } from 'react'
import type { Interaction, PasskeyChallenge } from '@fairgarden/id/lib/api/schemas'
import { ApiFailure, useApi } from '@fairgarden/id/lib/client/api'
import { pickedIn } from '@fairgarden/id/lib/client/language'
import {
  authenticate,
  autofillSupported,
  forgetPasskeyHere,
  rememberPasskeyHere,
  signalUnknownPasskey,
} from '@fairgarden/id/lib/client/passkeys'

/** How long before a challenge runs out to ask for the next. */
const RENEW_EARLY_MS = 60_000

/** How long a challenge is good for, by the server's clock alone: this one's may be wrong. */
const lifetime = ({ metadata, status }: PasskeyChallenge): number =>
  Date.parse(status.expiresTimestamp) - Date.parse(metadata.creationTimestamp!)

/** Whether it was refused for coming too late, rather than for what it was. */
export const cameTooLate = (failure: unknown): boolean =>
  failure instanceof ApiFailure && failure.status.reason === 'Expired'

/**
 * Whether the API says the passkey itself is not known, or not any more. It
 * refuses a passkey that works with the same codes, when the challenge or the
 * whole sign-in ran out, so the code is not enough to go by: the browser would
 * be told to forget the only way someone has to sign in.
 */
const isUnknown = (failure: unknown): boolean =>
  failure instanceof ApiFailure && failure.status.details?.kind === 'Passkey'

/**
 * Signing in with a passkey, two ways: asked for (`signIn`), and offered in
 * the email field's autofill for as long as the page is open (`offer`).
 */
export const usePasskeySignIn = ({
  uid,
  path,
  onTaken,
  onSignedIn,
  onUnknown,
  onOfferFailed,
}: {
  uid: string
  path: (sub?: string) => string
  /** The browser gave one, and it is being checked. */
  onTaken: () => void
  /** With the address whose account was asked for, where one was. */
  onSignedIn: (interaction: Interaction, email?: string) => void
  /** It is not registered here: the email field is the way in. */
  onUnknown: () => void
  /** One taken up from autofill was refused. */
  onOfferFailed: (failure: unknown) => void
}) => {
  const call = useApi()
  /** Which offer is standing: any later one, or asking outright, takes its place. */
  const offers = useRef(0)
  const renewal = useRef<number>(undefined)

  const attempt = async ({
    autofill,
    email,
    ready = () => true,
    taken,
  }: {
    autofill: boolean
    email?: string
    /** Whether to go on, now there is a challenge. */
    ready?: (challenge: PasskeyChallenge) => boolean
    taken?: () => void
  }) => {
    const challenge = await call<PasskeyChallenge>(path('passkeychallenge'), {
      method: 'POST',
      body: { spec: { purpose: 'Authenticate' } },
    })
    if (!ready(challenge)) return
    const credential = await authenticate(challenge.status.options, { autofill })
    taken?.()
    onTaken()
    try {
      const signedIn = await call<Interaction>(path('login'), {
        method: 'POST',
        body: { spec: { method: 'Passkey', credential, locale: pickedIn(uid) } },
      })
      rememberPasskeyHere()
      onSignedIn(signedIn, email)
    } catch (failure) {
      if (isUnknown(failure)) {
        signalUnknownPasskey(challenge.status.options, credential.id)
        forgetPasskeyHere()
        onUnknown()
      }
      throw failure
    }
  }

  /** Make no more offers. One the browser is showing goes when another is made, or it is cancelled. */
  const withdraw = () => {
    offers.current += 1
    window.clearTimeout(renewal.current)
  }

  /**
   * Offer passkeys in the email field's autofill, where the browser can and
   * there is such a field. A challenge is good for minutes and a page may be
   * open for an hour, so each is replaced before it runs out.
   */
  const offer = async (): Promise<void> => {
    withdraw()
    const mine = offers.current
    const standing = () => offers.current === mine
    if (!document.querySelector('input[autocomplete~="webauthn"]')) return
    if (!(await autofillSupported()) || !standing()) return
    let taken = false
    try {
      await attempt({
        autofill: true,
        ready: (challenge) => {
          if (!standing()) return false
          renewal.current = window.setTimeout(() => void offer(), Math.max(0, lifetime(challenge) - RENEW_EARLY_MS))
          return true
        },
        taken: () => {
          taken = true
          window.clearTimeout(renewal.current)
        },
      })
    } catch (failure) {
      // Nobody asked for this, so only a passkey they took up is worth saying
      // anything about; the browser not offering one is not.
      if (!taken || !standing()) return
      onOfferFailed(failure)
      // The timer can be late: it does not run while the computer is asleep.
      if (cameTooLate(failure)) void offer()
    }
  }

  return {
    signIn: (email?: string) => {
      withdraw()
      return attempt({ autofill: false, email })
    },
    offer,
    withdraw,
  }
}
