import type * as z from 'zod'
import { GROUP_VERSION } from '@fairgarden/id/lib/api/group'
import { AccountPatch, AccountSpec } from '@fairgarden/id/lib/api/schemas'
import type * as api from '@fairgarden/id/lib/api/schemas'
import { displayNameOf, nameFrom } from '@fairgarden/id/lib/display-name'
import { genderOf } from '@fairgarden/id/lib/gender'
import { languageOf, type LanguageTag } from '@fairgarden/id/lib/languages'
import { nameIn } from '@fairgarden/id/lib/names'
import { faultIn, NAME_LENGTH, type NameFault } from '@fairgarden/id/lib/preferred-name'
import {
  findAccount,
  lockedFor,
  oneName,
  updateProfile,
  type Account,
  type Passkey,
  type ProfileUpdate,
  type StoredAddress,
} from './accounts.ts'
import { mergePatch, parse } from './api-http.ts'
import type { Executor } from './db.ts'
import { FIELDS } from './details.ts'
import { ApiError, invalid } from './errors.ts'
import { worksHere } from './passkeys.ts'
import { ASKED_DETAILS, VERIFIED_DETAILS, type AskedDetail, type VerifiedDetail } from './schema.ts'
import { isPreview, type Site } from './site.ts'
import { standingOf } from './usernames.ts'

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

export const toStoredAddress = (address: api.Address | null): StoredAddress | null => {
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

/** What the API calls a detail that can be checked: `LegalName`. */
const NAMED = { ...FIELDS, username: 'username' }
export const toApiDetail = <Detail extends AskedDetail>(detail: Detail) => `${NAMED[detail][0].toUpperCase()}${NAMED[detail].slice(1)}` as Detail extends VerifiedDetail ? api.DetailName : api.AskedName
export const fromApiDetail = <Name extends api.AskedName>(name: Name) => ASKED_DETAILS.find((detail) => toApiDetail(detail) === name)! as Name extends api.DetailName ? VerifiedDetail : AskedDetail

/** Whether somebody checked each detail, as it reads now. Who did, and when, is only for whose it is: see `DetailEvent`. */
export const toApiVerified = ({ verified }: Account) => ({
  legalNameVerified: verified.legal_name,
  preferredNameVerified: verified.preferred_name,
  mailingAddressVerified: verified.mailing_address,
  residentialAddressVerified: verified.residential_address,
})

/** Their username, or what stands in the way of one; neither for somebody who has not started to join. Of an account that `withUsername` gave, where it may not have been looked at. */
export const toApiUsername = (account: Account): Pick<api.Account['status'], 'username' | 'usernameHeld'> => {
  const standing = standingOf(account)
  if (standing.username !== null) return { username: standing.username, usernameHeld: null }
  if (standing.why === 'NotJoining') return { username: null, usernameHeld: null }
  const { why: reason, would } = standing
  return { username: null, usernameHeld: { reason, username: would, ...(reason === 'TooManyTries' ? { retryAfterTimestamp: standing.until.toISOString() } : {}) } }
}

/** What they can't change by themselves, and why. */
export const toApiLocks = (account: Account): api.Account['status']['locks'] => {
  const locks = lockedFor(account)
  return VERIFIED_DETAILS.flatMap((detail) => {
    const lock = locks[detail]
    return lock ? [{ detail: toApiDetail(detail), since: lock.since.toISOString(), onNameTag: lock.onNameTag }] : []
  })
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
    legalName: nameFrom(account.legalName),
    preferredName: nameFrom(account.preferredName),
    gender: genderOf(account.gender) ?? null,
    pronouns: account.pronouns,
    locale: languageOf(account.locale)?.locale ?? null,
    phoneNumber: account.phoneNumber,
    mailingAddress: toApiAddress(account.address),
    residentialAddress: toApiAddress(account.residentialAddress),
  },
  status: {
    displayName: displayNameOf(account),
    ...toApiVerified(account),
    locks: toApiLocks(account),
    ...toApiUsername(account),
    email: account.email,
    emailVerified: account.emailVerified,
  },
})

export const toProfileUpdate = (spec: api.AccountSpec): ProfileUpdate => ({
  legalName: spec.legalName,
  preferredName: spec.preferredName,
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

/** What is said of a preferred name that cannot be one: the pages say the same in their own language. */
export const FAULTS: Record<NameFault, string> = {
  TooLong: `Use ${NAME_LENGTH} characters or fewer.`,
  Initials: 'Write at least one name in full, like “Maya O.”',
  Dotted: 'Do people call you by these letters? If they do, write them without dots, like “TJ”. If they don’t, write at least one name in full, like “Maya O.”',
  Letters: 'Write a name in letters, without emoji, symbols, @, _ or /.',
  Legal: 'That is your legal name. Enter another name, or leave this empty.',
}

/** Refuse what an account has none of, rather than take it and keep nothing: a page from before this release may send it. */
const refuseUnknown = (spec: Record<string, unknown>) => {
  const causes = Object.keys(spec)
    .filter((key) => !(key in AccountSpec.shape))
    .map((key) => ({
      field: `spec.${key}`,
      reason: 'FieldValueInvalid',
      message:
        key === 'displayName'
          ? 'There is no spec.displayName any more. Send spec.legalName and spec.preferredName: status.displayName is made of them.'
          : `An account has no spec.${key}.`,
    }))
  if (causes.length > 0) throw new ApiError(422, 'Invalid', causes[0].message, { causes })
}

/**
 * Apply a merge patch to an account's spec, refusing it if `resourceVersion`
 * says the caller saw an older account. The account is read again here, held by
 * the caller's transaction: what somebody put right for them since is not
 * undone by what was read before. Only a preferred name that changes is
 * looked at: one that is there already stays, whatever is made of such a name
 * now.
 */
export const patchAccount = async (
  database: Executor,
  before: Account,
  body: unknown
): Promise<Account> => {
  const account = (await findAccount(database, before.tenant, before.id)) ?? before
  const patch = parse(AccountPatch, body)
  const version = patch.metadata?.resourceVersion
  if (version && version !== String(account.updatedAt.getTime())) {
    throw new ApiError(409, 'Conflict', 'Your account changed since you loaded it. Reload and try again.')
  }
  refuseUnknown(patch.spec ?? {})
  const merged = mergePatch(toApiAccount(account).spec, patch.spec ?? {}) as Record<string, unknown>
  // One with nothing in it to see is none, however it was sent.
  for (const key of ['legalName', 'preferredName']) {
    if (typeof merged[key] === 'string') merged[key] = nameFrom(merged[key])
  }
  // `formatted` is derived, whatever was sent.
  for (const key of ['mailingAddress', 'residentialAddress']) {
    const address = merged[key] as Record<string, unknown> | undefined
    if (address) delete address.formatted
  }
  const spec = parse(
    AccountSpec,
    {
      legalName: null,
      preferredName: null,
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
  if (nameFrom(account.legalName) && !spec.legalName) throw invalid('spec.legalName', 'Enter your legal name.')
  const { legalName, preferredName } = spec
  if (preferredName && preferredName !== nameFrom(account.preferredName)) {
    const fault = faultIn(preferredName, legalName)
    if (fault) throw invalid('spec.preferredName', FAULTS[fault])
  } else if (legalName !== nameFrom(account.legalName)) {
    // It may be their legal name that they changed, to the very one they went by.
    Object.assign(spec, oneName({ legalName, preferredName }, account))
  }
  return updateProfile(database, account.tenant, account.id, toProfileUpdate(spec))
}

export const list = <K extends string, T>(kind: K, items: T[], metadata: z.infer<typeof api.ListMeta> = {}) => ({
  apiVersion: GROUP_VERSION,
  kind,
  metadata,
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
