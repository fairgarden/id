import { useSyncExternalStore } from 'react'
import {
  browserSupportsWebAuthn,
  browserSupportsWebAuthnAutofill,
  platformAuthenticatorIsAvailable,
  startAuthentication,
  startRegistration,
  WebAuthnAbortService,
  type PublicKeyCredentialCreationOptionsJSON,
  type PublicKeyCredentialRequestOptionsJSON,
} from '@simplewebauthn/browser'

/**
 * The browser half of passkeys, through @simplewebauthn/browser, which turns
 * the server's JSON options into a `navigator.credentials` call and back.
 */

export const passkeysSupported = (): boolean =>
  typeof window !== 'undefined' && browserSupportsWebAuthn()

const unchanging = () => () => undefined

/** Whether this browser can use passkeys; false while rendering on the server. */
export const usePasskeySupport = (): boolean =>
  useSyncExternalStore(unchanging, passkeysSupported, () => false)

/** Whether the browser offers passkeys in an email field's autofill. */
export const autofillSupported = (): Promise<boolean> =>
  passkeysSupported() ? browserSupportsWebAuthnAutofill() : Promise.resolve(false)

/**
 * Whether this device can keep a passkey itself, behind a fingerprint, a face
 * or a screen lock. Without it, a browser asks for a phone or a security key,
 * which is worth offering but not springing on anyone.
 */
export const deviceKeepsPasskeys = (): Promise<boolean> =>
  passkeysSupported() ? platformAuthenticatorIsAvailable() : Promise.resolve(false)

export const authenticate = (options: Record<string, unknown>, { autofill = false } = {}) =>
  startAuthentication({
    optionsJSON: options as unknown as PublicKeyCredentialRequestOptionsJSON,
    useBrowserAutofill: autofill,
  })

export const register = (options: Record<string, unknown>) =>
  startRegistration({ optionsJSON: options as unknown as PublicKeyCredentialCreationOptionsJSON })

/** Stop a passkey request that is waiting, such as the one behind autofill. */
export const cancelPasskeyRequest = () => WebAuthnAbortService.cancelCeremony()

/** The device has a passkey for this account, so it made no other. */
export const alreadyOnDevice = (error: unknown): boolean =>
  (error as { code?: string } | null)?.code === 'ERROR_AUTHENTICATOR_PREVIOUSLY_REGISTERED'

/**
 * Whether a passkey was used or added in this browser, so it is the first
 * thing to offer next time. Only a hint: the browser will not say which
 * passkeys it has until it is asked for one.
 */
const HERE = 'fg_id_passkey_here'

export const rememberPasskeyHere = (): void => {
  try {
    localStorage.setItem(HERE, '1')
  } catch {
    // Storage is off: the email field comes first, with the passkey beside it.
  }
}

export const forgetPasskeyHere = (): void => {
  try {
    localStorage.removeItem(HERE)
  } catch {
    // Nothing was kept.
  }
}

export const passkeyWasHere = (): boolean => {
  try {
    return localStorage.getItem(HERE) !== null
  } catch {
    return false
  }
}

/**
 * Tell the browser a passkey it offered is not known here any more, so that
 * it stops, where it can be told.
 */
export const signalUnknownPasskey = (options: Record<string, unknown>, credentialId: string): void => {
  const told = PublicKeyCredential as unknown as {
    signalUnknownCredential?: (unknown: { rpId: string; credentialId: string }) => Promise<void>
  }
  void told
    .signalUnknownCredential?.({ rpId: String(options.rpId ?? window.location.hostname), credentialId })
    ?.catch(() => undefined)
}

/** The person closed the prompt, or another request replaced this one. */
export const wasCancelled = (error: unknown): boolean => {
  const { name, code } = (error ?? {}) as { name?: string; code?: string }
  return name === 'NotAllowedError' || name === 'AbortError' || code === 'ERROR_CEREMONY_ABORTED'
}
