import { GROUP_VERSION } from '@fairgarden/id/lib/api/group'
import { AccountPatch, AccountSpec } from '@fairgarden/id/lib/api/schemas'
import type * as api from '@fairgarden/id/lib/api/schemas'
import { genderOf } from '@fairgarden/id/lib/gender'
import { languageOf, type LanguageTag } from '@fairgarden/id/lib/languages'
import { nameIn } from '@fairgarden/id/lib/names'
import {
  updateProfile,
  type Account,
  type Passkey,
  type ProfileUpdate,
  type StoredAddress,
} from './accounts.ts'
import { mergePatch, parse } from './api-http.ts'
import type { Executor } from './db.ts'
import { ApiError } from './errors.ts'
import { worksHere } from './passkeys.ts'
import { isPreview, type Site } from './site.ts'

/**
 * Between rows and the API's objects. The API speaks camelCase like any
 * Kubernetes resource; addresses are handled as the OIDC `address` claim, in
 * snake_case, because that is what gets released.
 */

const iso = (date: Date | null | undefined) => (date ? date.toISOString() : undefined)

export const toApiAddress = (address: StoredAddress | null): api.Address | null =>
  address
    ? {
        ...(address.street_address ? { streetAddress: address.street_address } : {}),
        ...(address.locality ? { locality: address.locality } : {}),
        ...(address.region ? { region: address.region } : {}),
        ...(address.postal_code ? { postalCode: address.postal_code } : {}),
        ...(address.country ? { country: address.country } : {}),
        ...(address.formatted ? { formatted: address.formatted } : {}),
      }
    : null

const toStoredAddress = (address: api.Address | null): StoredAddress | null => {
  if (!address) return null
  const stored: StoredAddress = {
    ...(address.streetAddress ? { street_address: address.streetAddress } : {}),
    ...(address.locality ? { locality: address.locality } : {}),
    ...(address.region ? { region: address.region } : {}),
    ...(address.postalCode ? { postal_code: address.postalCode } : {}),
    ...(address.country ? { country: address.country } : {}),
  }
  return Object.keys(stored).length > 0 ? stored : null
}

export const toApiAccount = (account: Account): api.Account => ({
  apiVersion: GROUP_VERSION,
  kind: 'Account',
  metadata: {
    name: account.id,
    creationTimestamp: iso(account.createdAt),
    resourceVersion: String(account.updatedAt.getTime()),
  },
  spec: {
    displayName: account.name,
    gender: genderOf(account.gender) ?? null,
    pronouns: account.pronouns,
    locale: languageOf(account.locale)?.locale ?? null,
    phoneNumber: account.phoneNumber,
    mailingAddress: toApiAddress(account.address),
    residentialAddress: toApiAddress(account.residentialAddress),
  },
  status: { email: account.email, emailVerified: account.emailVerified },
})

export const toProfileUpdate = (spec: api.AccountSpec): ProfileUpdate => ({
  name: spec.displayName,
  gender: spec.gender,
  // Anyone else's go with their gender, so none are left behind when it changes.
  pronouns: spec.gender === 'other' ? spec.pronouns : null,
  locale: spec.locale,
  phoneNumber: spec.phoneNumber,
  address: toStoredAddress(spec.mailingAddress),
  residentialAddress: toStoredAddress(spec.residentialAddress),
})

/** This service, as someone reading a language knows it. */
export const toIssuer = (site: Site, locale: LanguageTag | undefined): api.Issuer => ({
  name: nameIn(site, locale),
  url: site.issuer,
  preview: isPreview(site),
})

export const toApiPasskey = (site: Site, passkey: Passkey): api.Passkey => ({
  apiVersion: GROUP_VERSION,
  kind: 'Passkey',
  metadata: { name: passkey.id, creationTimestamp: iso(passkey.createdAt) },
  spec: { displayName: passkey.name },
  status: {
    domain: passkey.rpId,
    worksHere: worksHere(site, passkey),
    deviceType: passkey.deviceType === 'multiDevice' ? 'multiDevice' : 'singleDevice',
    backedUp: passkey.backedUp,
    transports: passkey.transports,
    lastUsedTimestamp: iso(passkey.lastUsedAt) ?? null,
  },
})

/**
 * Apply a merge patch to an account's spec, refusing it if `resourceVersion`
 * says the caller saw an older account.
 */
export const patchAccount = async (
  database: Executor,
  account: Account,
  body: unknown
): Promise<Account> => {
  const patch = parse(AccountPatch, body)
  const version = patch.metadata?.resourceVersion
  if (version && version !== String(account.updatedAt.getTime())) {
    throw new ApiError(409, 'Conflict', 'Your account changed since you loaded it. Reload and try again.')
  }
  const merged = mergePatch(toApiAccount(account).spec, patch.spec ?? {}) as Record<string, unknown>
  // `formatted` is derived, whatever was sent.
  for (const key of ['mailingAddress', 'residentialAddress']) {
    const address = merged[key] as Record<string, unknown> | undefined
    if (address) delete address.formatted
  }
  const spec = parse(
    AccountSpec,
    {
      displayName: null,
      gender: null,
      pronouns: null,
      locale: null,
      phoneNumber: null,
      mailingAddress: null,
      residentialAddress: null,
      ...merged,
    },
    'spec'
  )
  return updateProfile(database, account.tenant, account.id, toProfileUpdate(spec))
}

export const list = <K extends string, T>(kind: K, items: T[]) => ({
  apiVersion: GROUP_VERSION,
  kind,
  metadata: {},
  items,
})

export const success = (message: string, details?: api.Status['details']): api.Status => ({
  apiVersion: 'v1',
  kind: 'Status',
  metadata: {},
  status: 'Success',
  message,
  code: 200,
  ...(details ? { details } : {}),
})
