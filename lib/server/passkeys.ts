import {
  generateAuthenticationOptions,
  generateRegistrationOptions,
  verifyAuthenticationResponse,
  verifyRegistrationResponse,
  type AuthenticationResponseJSON,
  type PublicKeyCredentialCreationOptionsJSON,
  type PublicKeyCredentialRequestOptionsJSON,
  type RegistrationResponseJSON,
} from '@simplewebauthn/server'
import { and, eq, gt, isNull, or, sql } from 'drizzle-orm'
import {
  addPasskey,
  findPasskey,
  listPasskeys,
  recordPasskeyUse,
  type Account,
  type Passkey,
} from './accounts.ts'
import type { Executor, Transaction } from './db.ts'
import { ApiError } from './errors.ts'
import { accounts, challenges, interactions, passkeys, sessions, TRANSPORTS, type Transport } from './schema.ts'
import { isPreview, passkeysFor, type Site } from './site.ts'

/**
 * Passkeys, through @simplewebauthn — the WebAuthn ceremony and nothing else.
 *
 * Every challenge is stored under a key naming what it is for (a sign-in, or
 * a person adding a passkey) and taken out when answered, so each can be
 * answered once. Signing in asks for a discoverable credential, so a person
 * does not have to say who they are first. Everything is the site's: its
 * challenges and passkeys are its tenant's, and its own domain is the relying
 * party, so a passkey made for one site is no use on another.
 */

const CHALLENGE_TTL_SECONDS = 5 * 60

const storeChallenge = async (database: Executor, tenant: string, key: string, challenge: string) => {
  const expiresAt = sql`now() + ${CHALLENGE_TTL_SECONDS} * interval '1 second'`
  await database
    .insert(challenges)
    .values({ tenant, id: key, challenge, expiresAt })
    .onConflictDoUpdate({ target: [challenges.tenant, challenges.id], set: { challenge, expiresAt } })
  return new Date(Date.now() + CHALLENGE_TTL_SECONDS * 1000)
}

const takeChallenge = async (database: Executor, tenant: string, key: string): Promise<string> => {
  const [row] = await database
    .delete(challenges)
    .where(and(eq(challenges.tenant, tenant), eq(challenges.id, key), gt(challenges.expiresAt, sql`now()`)))
    .returning({ challenge: challenges.challenge })
  if (!row) {
    throw new ApiError(410, 'Expired', 'That passkey request expired. Try again.')
  }
  return row.challenge
}

/** What a person signed in with: the row oidc-provider keeps, which is gone once they are put out of the account. */
export type SignedInBy = { type: 'Session'; uid: string } | { type: 'Interaction'; id: string }

/**
 * Do something for an account only while whoever asks is still in it.
 *
 * Someone else proving the account's address puts everyone out (`proveEmail`)
 * with the account held. A request that looked just before would otherwise
 * still go through just after, and a passkey added then would be a way back
 * in. Waits for that to commit, then looks again.
 */
const standing = <T>(
  database: Executor,
  account: Pick<Account, 'tenant' | 'id'>,
  by: SignedInBy,
  act: (tx: Transaction) => Promise<T>
): Promise<T> =>
  database.transaction(async (tx) => {
    await tx
      .select({ id: accounts.id })
      .from(accounts)
      .where(and(eq(accounts.tenant, account.tenant), eq(accounts.id, account.id)))
      .for('key share')
    const [row] =
      by.type === 'Session'
        ? await tx
            .select({ id: sessions.id })
            .from(sessions)
            .where(and(eq(sessions.tenant, account.tenant), eq(sessions.uid, by.uid)))
        : await tx
            .select({ id: interactions.id })
            .from(interactions)
            .where(and(eq(interactions.tenant, account.tenant), eq(interactions.id, by.id)))
    if (!row) throw new ApiError(410, 'Gone', 'You were signed out. Sign in again.')
    return act(tx)
  })

/**
 * Whether a passkey is still there, once anything taking it away is done.
 * For after signing in with one, which takes longer than removing it does.
 */
export const passkeyStands = async (database: Executor, tenant: string, id: string): Promise<boolean> => {
  const rows = await database
    .select({ id: passkeys.id })
    .from(passkeys)
    .where(and(eq(passkeys.tenant, tenant), eq(passkeys.id, id)))
    .for('key share')
  return rows.length > 0
}

const relyingParty = (site: Site) => {
  const { rpId, origins } = passkeysFor(site)
  return { rpID: rpId, rpName: site.name, origins }
}

/**
 * The domains whose passkeys work on a site: its own. And null, for one from
 * before its domain was kept, which may; but not on a preview, whose domain is
 * newer than that.
 */
const domainsHere = (site: Site): (string | null)[] => {
  const { rpId } = passkeysFor(site)
  return isPreview(site) ? [rpId] : [rpId, null]
}

/**
 * Whether a passkey works on this site. The browser never offers one made on
 * another domain, so nobody should be asked for it. It is still a way in to
 * the account over there, so its owner is always shown it.
 */
export const worksHere = (site: Site, { rpId }: Pick<Passkey, 'rpId'>): boolean => domainsHere(site).includes(rpId)

/** The passkeys someone has that work on this site. */
export const passkeysHere = async (database: Executor, site: Site, accountId: string): Promise<Passkey[]> =>
  (await listPasskeys(database, site.tenant, accountId)).filter((passkey) => worksHere(site, passkey))

/** Whether anybody has a passkey that works on this site, so that there is one to ask a browser for. */
export const anyPasskeyHere = async (database: Executor, site: Site): Promise<boolean> => {
  const made = domainsHere(site).map((domain) => (domain === null ? isNull(passkeys.rpId) : eq(passkeys.rpId, domain)))
  const rows = await database
    .select({ id: passkeys.id })
    .from(passkeys)
    .where(and(eq(passkeys.tenant, site.tenant), or(...made)))
    .limit(1)
  return rows.length > 0
}

export const authenticationOptions = async (
  database: Executor,
  site: Site,
  key: string
): Promise<{ options: PublicKeyCredentialRequestOptionsJSON; expiresAt: Date }> => {
  const { rpID } = relyingParty(site)
  const options = await generateAuthenticationOptions({ rpID, userVerification: 'preferred' })
  const expiresAt = await storeChallenge(database, site.tenant, key, options.challenge)
  return { options, expiresAt }
}

export const verifyAuthentication = async (
  database: Executor,
  site: Site,
  key: string,
  credential: AuthenticationResponseJSON
): Promise<{ passkey: Passkey; userVerified: boolean }> => {
  const expectedChallenge = await takeChallenge(database, site.tenant, key)
  const passkey = await findPasskey(database, site.tenant, credential.id)
  if (!passkey) {
    throw new ApiError(404, 'NotFound', 'That passkey is not registered here. Sign in with email instead.', {
      kind: 'Passkey',
      name: credential.id,
    })
  }

  const { rpID, origins } = relyingParty(site)
  let verification
  try {
    verification = await verifyAuthenticationResponse({
      response: credential,
      expectedChallenge,
      expectedOrigin: origins,
      expectedRPID: rpID,
      credential: {
        id: passkey.id,
        publicKey: Buffer.from(passkey.publicKey, 'base64url'),
        counter: passkey.counter,
        transports: passkey.transports,
      },
      requireUserVerification: false,
    })
  } catch (error) {
    throw new ApiError(401, 'Unauthorized', `The passkey could not be verified: ${(error as Error).message}`)
  }
  if (!verification.verified) {
    throw new ApiError(401, 'Unauthorized', 'The passkey could not be verified.')
  }

  const { newCounter, credentialBackedUp, userVerified } = verification.authenticationInfo
  await recordPasskeyUse(database, site.tenant, passkey.id, {
    // Proven just now, so one from before this was kept has it from here on.
    rpId: rpID,
    counter: newCounter,
    backedUp: credentialBackedUp,
  })
  return { passkey, userVerified }
}

export const registrationOptions = async (
  database: Executor,
  site: Site,
  key: string,
  account: Account
): Promise<{ options: PublicKeyCredentialCreationOptionsJSON; expiresAt: Date }> => {
  const { rpID, rpName } = relyingParty(site)
  const existing = await passkeysHere(database, site, account.id)
  const options = await generateRegistrationOptions({
    rpID,
    rpName,
    userID: new TextEncoder().encode(account.id),
    userName: account.email,
    userDisplayName: account.name ?? account.email,
    attestationType: 'none',
    excludeCredentials: existing.map((passkey) => ({
      id: passkey.id,
      transports: passkey.transports,
    })),
    authenticatorSelection: { residentKey: 'required', userVerification: 'preferred' },
  })
  const expiresAt = await storeChallenge(database, site.tenant, key, options.challenge)
  return { options, expiresAt }
}

/** A name to start with, from the browser that made it; people can rename it. */
const nameFromUserAgent = (userAgent: string | undefined, synced: boolean): string => {
  const ua = userAgent ?? ''
  const device = /iPhone/.test(ua)
    ? 'iPhone'
    : /iPad/.test(ua)
      ? 'iPad'
      : /Android/.test(ua)
        ? 'Android'
        : /Mac OS X/.test(ua)
          ? 'Mac'
          : /Windows/.test(ua)
            ? 'Windows'
            : /CrOS/.test(ua)
              ? 'ChromeOS'
              : /Linux/.test(ua)
                ? 'Linux'
                : undefined
  if (!device) return synced ? 'Synced passkey' : 'Passkey'
  return synced ? `Passkey synced from ${device}` : `Passkey on ${device}`
}

export const verifyRegistration = async (
  database: Executor,
  site: Site,
  key: string,
  account: Account,
  credential: RegistrationResponseJSON,
  { displayName, userAgent, by }: { displayName?: string; userAgent?: string; by: SignedInBy }
): Promise<Passkey> => {
  const expectedChallenge = await takeChallenge(database, site.tenant, key)
  const { rpID, origins } = relyingParty(site)
  let verification
  try {
    verification = await verifyRegistrationResponse({
      response: credential,
      expectedChallenge,
      expectedOrigin: origins,
      expectedRPID: rpID,
      requireUserVerification: false,
    })
  } catch (error) {
    throw new ApiError(400, 'BadRequest', `The passkey could not be registered: ${(error as Error).message}`)
  }
  if (!verification.verified) {
    throw new ApiError(400, 'BadRequest', 'The passkey could not be registered.')
  }

  const info = verification.registrationInfo
  if (await findPasskey(database, site.tenant, info.credential.id)) {
    throw new ApiError(409, 'AlreadyExists', 'That passkey is already registered.')
  }
  const added = {
    tenant: site.tenant,
    id: info.credential.id,
    accountId: account.id,
    rpId: rpID,
    publicKey: Buffer.from(info.credential.publicKey).toString('base64url'),
    counter: info.credential.counter,
    // Hints for asking for it again. A browser may have a new one to tell of,
    // which is worth less than the passkey.
    transports: (info.credential.transports ?? []).filter((transport): transport is Transport =>
      (TRANSPORTS as readonly string[]).includes(transport)
    ),
    deviceType: info.credentialDeviceType,
    backedUp: info.credentialBackedUp,
    name: displayName ?? nameFromUserAgent(userAgent, info.credentialDeviceType === 'multiDevice'),
  }
  return standing(database, account, by, (tx) => addPasskey(tx, added))
}
