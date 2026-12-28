import { createHash, randomUUID } from 'node:crypto'
import { importJWK, SignJWT } from 'jose'
import type { Message } from './email.ts'
import { currentSigningKey } from './provider.ts'
import { WRITER_JWT_TYPE } from './service-token.ts'
import type { Site } from './site.ts'

/**
 * Sending this service's own email through the one that delivers for all of
 * them, which has the mail server and keeps what was sent for whoever looks
 * after it. What lets somebody in is named, and blacked out in what is kept.
 *
 * Most of it is for an address that may have no account yet, so this service
 * says which: it is the one that may, as it keeps them. Where there is an account
 * it says whose, and signs that it writes to them, as any service does: that is
 * what this one is asked for their address with. The request is signed with the
 * key tokens are, for what is in it and once.
 */

export const DELIVERY_JWT_TYPE = 'fg-delivery+jwt'
const DELIVERY_VERSION = 'delivery.fairgarden.org/v1alpha1'
/** It answers once the mail server has. */
const PATIENCE_MS = 20_000
/** What it is about, which is in the address where the organization has one for each thing. */
const MAILBOX = 'account'

/** How long it can be sent again, or another way: less than a key is still published for once the next one signs. */
const WRITES_FOR = '28d'

/** It was not taken, or did not go. */
export class NotDelivered extends Error {
  constructor(message: string, options?: ErrorOptions) {
    super(message, options)
    this.name = 'NotDelivered'
  }
}

export const deliver = async (site: Site, url: string, { to, account, subject, html, text, secrets = [], expiresAt }: Message): Promise<void> => {
  const jwk = await currentSigningKey(site)
  const alg = jwk.alg ?? 'ES256'
  const key = await importJWK(jwk, alg)
  const signed = (claims: Record<string, unknown>, typ: string, audience: string, goodFor: string) =>
    new SignJWT(claims).setProtectedHeader({ alg, kid: jwk.kid, typ }).setIssuer(site.issuer).setAudience(audience).setJti(randomUUID()).setIssuedAt().setExpirationTime(goodFor).sign(key)
  const body = JSON.stringify({
    apiVersion: DELIVERY_VERSION,
    kind: 'Delivery',
    spec: {
      recipient: account ? { account, proof: await signed({ sub: account }, WRITER_JWT_TYPE, site.issuer, WRITES_FOR) } : { email: to },
      method: 'Email',
      from: { name: site.name, mailbox: MAILBOX },
      subject,
      html,
      text,
      secrets,
      ...(expiresAt ? { expiresAt: expiresAt.toISOString() } : {}),
    },
  })
  const token = await signed({ digest: createHash('sha256').update(body).digest('base64url') }, DELIVERY_JWT_TYPE, url, '60s')
  let response: Response
  try {
    response = await fetch(`${url}/api/v1alpha1/deliveries`, {
      method: 'POST',
      headers: { accept: 'application/json', 'content-type': 'application/json', authorization: `Bearer ${token}` },
      body,
      signal: AbortSignal.timeout(PATIENCE_MS),
      redirect: 'error',
    })
  } catch (error) {
    throw new NotDelivered('The service that delivers email could not be reached', { cause: error })
  }
  // Nothing of what it said: it may quote what it was sent.
  if (!response.ok) throw new NotDelivered(`The service that delivers email answered ${response.status}`)
  const { status } = ((await response.json().catch(() => undefined)) ?? {}) as { status?: { phase?: unknown; reason?: unknown } }
  // One that waits goes as soon as it can.
  if (!status || typeof status.phase !== 'string') throw new NotDelivered(`The service that delivers email answered ${response.status}, and nothing of the email`)
  if (status.phase === 'Failed') throw new NotDelivered(`The email could not be delivered: ${typeof status.reason === 'string' ? status.reason : 'no reason was given'}`)
}
