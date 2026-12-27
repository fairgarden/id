import { randomUUID } from 'node:crypto'
import { and, asc, eq, inArray, sql, type SQL } from 'drizzle-orm'
import { displayNameOf, nameFrom, sameLetters, type PersonNames } from '@fairgarden/id/lib/display-name'
import { genderOf, pronounsOf, type Gender } from '@fairgarden/id/lib/gender'
import { passOn } from './adapter.ts'
import type { Database, Executor, Transaction } from './db.ts'
import { changedIn, followChange, locksOf, passDetailsOn, refuseLocked, type Locks } from './details.ts'
import { ApiError } from './errors.ts'
import { passedOnHere, sameHolder } from './passing.ts'
import { NOT_SENSITIVE } from './scopes.ts'
import {
  accounts,
  addresses,
  emailVerifications,
  passkeys,
  verifications,
  type AddressKind,
  type StoredAddress,
  type VerificationMethod,
  type VerifiedDetail,
} from './schema.ts'
import { digestOf, sealedDigest, verifiedOf, type Checkable, type DetailValue, type Verified } from './verifications.ts'

/**
 * People, and the little this service knows about them.
 *
 * Each belongs to one tenant: the same person on two sites is two accounts,
 * and every function here takes the tenant whose rows it may touch.
 *
 * This holds what is sensitive or has to be verified — the email address,
 * phone number and addresses — and what every service has to agree on, their
 * names, language and gender, so each person decides, service by service, who
 * sees it. Everything else about them belongs to the services
 * themselves; the members service is where a profile is filled in.
 */

type AccountRow = typeof accounts.$inferSelect

/** A person, with their addresses as the OIDC claims they are released as. */
interface Person extends Omit<AccountRow, 'oldAddress' | 'oldResidentialAddress' | 'shownName' | 'passedOnAt'> {
  address: StoredAddress | null
  residentialAddress: StoredAddress | null
}
/** And which of their details somebody checked, as they read now, which is all a service is ever told; and which are locked, which is not. */
export interface Account extends Person {
  verified: Verified
  locks: Locks
}

/** The details that somebody can check, as they read. */
export const checkable = ({ legalName, preferredName, address, residentialAddress }: Pick<Person, 'legalName' | 'preferredName' | 'address' | 'residentialAddress'>): Checkable => ({
  legal_name: nameFrom(legalName),
  preferred_name: nameFrom(preferredName),
  mailing_address: address,
  residential_address: residentialAddress,
})
export type Passkey = typeof passkeys.$inferSelect
export type { StoredAddress }

/** An address as a claim: only the parts there are, with the whole of it as lines. */
const toClaim = (row: typeof addresses.$inferSelect): StoredAddress => {
  const address: StoredAddress = {
    ...(row.streetAddress ? { street_address: row.streetAddress } : {}),
    ...(row.locality ? { locality: row.locality } : {}),
    ...(row.region ? { region: row.region } : {}),
    ...(row.postalCode ? { postal_code: row.postalCode } : {}),
    ...(row.country ? { country: row.country } : {}),
  }
  return { ...address, formatted: formatAddress(address) }
}

/**
 * Somebody's names as their row has them. Where the one they are shown by is
 * not what the two come to, the release before this wrote it last, while both
 * ran or after going back to it: it is what they changed their name to there.
 * It has the place of the one it was shown as, so the legal name of somebody
 * who prefers another stays as it was. An empty one says nothing, or the legal
 * name would be shown in its place.
 */
const namesIn = ({ shownName, legalName, preferredName }: AccountRow): PersonNames => {
  const names = { legalName, preferredName }
  const written = nameFrom(shownName)
  if (written === null || written === displayNameOf(names)) return names
  return nameFrom(preferredName) === null ? { legalName: written, preferredName: null } : { legalName, preferredName: written }
}

/**
 * An account's row with what is kept beside it, which every account anybody is
 * given comes from. Not one that has passed on since this request first read of
 * it: whoever asks is out of that. See `passing.ts`.
 */
const withAddresses = async (
  database: Executor,
  row: AccountRow | undefined
): Promise<Account | undefined> => {
  if (!row || !sameHolder(row.tenant, row.id, row.passedOnAt)) return undefined
  const { oldAddress: _address, oldResidentialAddress: _residential, shownName: _shown, passedOnAt: _passedOnAt, ...account } = row
  const kept = await database
    .select()
    .from(addresses)
    .where(and(eq(addresses.tenant, row.tenant), eq(addresses.accountId, row.id)))
  const of = (kind: AddressKind) => {
    const found = kept.find((address) => address.kind === kind)
    return found ? toClaim(found) : null
  }
  const person = { ...account, ...namesIn(row), address: of('mailing'), residentialAddress: of('residential') }
  return { ...person, verified: await verifiedOf(database, row, checkable(person)), locks: await locksOf(database, row) }
}

/**
 * Keep an address, or with null, forget it: in the JSON the release before
 * reads as well, or rolling back to it would show, and give out, one that was
 * changed or taken away. That part goes with the columns.
 */
const saveAddress = async (
  database: Executor,
  { tenant, id }: Pick<Account, 'tenant' | 'id'>,
  kind: AddressKind,
  address: StoredAddress | null
): Promise<void> => {
  const own = and(eq(addresses.tenant, tenant), eq(addresses.accountId, id), eq(addresses.kind, kind))
  const parts = address && {
    streetAddress: address.street_address || null,
    locality: address.locality || null,
    region: address.region || null,
    postalCode: address.postal_code || null,
    country: address.country || null,
  }
  const empty = !parts || Object.values(parts).every((part) => part === null)
  if (empty) {
    await database.delete(addresses).where(own)
  } else {
    await database
      .insert(addresses)
      .values({ tenant, accountId: id, kind, ...parts })
      .onConflictDoUpdate({ target: [addresses.tenant, addresses.accountId, addresses.kind], set: parts })
  }
  const claim = empty ? null : toClaim({ tenant, accountId: id, kind, ...parts })
  await database
    .update(accounts)
    .set(kind === 'mailing' ? { oldAddress: claim } : { oldResidentialAddress: claim })
    .where(and(eq(accounts.tenant, tenant), eq(accounts.id, id)))
}

export const normalizeEmail = (value: unknown): string | undefined => {
  if (typeof value !== 'string') return undefined
  const email = value.trim().toLowerCase()
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return undefined
  return email
}

export const findAccount = async (
  database: Executor,
  tenant: string,
  id: string
): Promise<Account | undefined> => {
  const [account] = await database
    .select()
    .from(accounts)
    .where(and(eq(accounts.tenant, tenant), eq(accounts.id, id)))
  return withAddresses(database, account)
}

export const findAccountByEmail = async (
  database: Executor,
  tenant: string,
  email: string
): Promise<Account | undefined> => {
  const [account] = await database
    .select()
    .from(accounts)
    .where(and(eq(accounts.tenant, tenant), sql`lower(${accounts.email}) = lower(${email})`))
  return withAddresses(database, account)
}

/**
 * An account for an address nobody has proven yet, so someone can start
 * before they open their mail. Undefined when the address has one already.
 *
 * Anyone can type any address, so until it is proven it says nothing about
 * them: no service is told it (`accountClaims`), and whoever does prove it
 * later is given the account, with everyone else put out of it
 * (`proveEmail`).
 */
export const createAccount = async (
  database: Executor,
  tenant: string,
  { email, locale }: { email: string; locale?: string }
): Promise<Account | undefined> => {
  const [account] = await database
    .insert(accounts)
    .values({ tenant, id: randomUUID(), email, locale })
    .onConflictDoNothing()
    .returning()
  return withAddresses(database, account)
}

/** What each of these goes by, and nothing else of them: read together, and none that has passed on since this request first read of it. */
export const displayNamesOf = async (database: Executor, tenant: string, ids: ReadonlySet<string>): Promise<Map<string, string | null>> => {
  if (ids.size === 0) return new Map()
  const rows = await database.select().from(accounts).where(and(eq(accounts.tenant, tenant), inArray(accounts.id, [...ids])))
  return new Map(rows.filter((row) => sameHolder(tenant, row.id, row.passedOnAt)).map((row) => [row.id, displayNameOf(namesIn(row))]))
}

/** Whether somebody may be given an account at all, asked before they are: see `admitAccount` in `organization.ts`. */
export type Admit = (tx: Transaction) => Promise<(accountId: string) => Promise<void>>

export interface Proven {
  account: Account
  created: boolean
  /** Its passkeys were someone's who never proved the address, and are gone. */
  passkeysRemoved: boolean
}

/**
 * The account of someone who just proved an address is theirs, by a code or a
 * link sent to it: the one it has, or a new one.
 *
 * An account made with the address and never proven is theirs too, whoever
 * made it, and keeps what is in it: its ID, what they told us, and what they
 * let each service have that everybody is taken to, with what is locked still
 * locked. Most often they are the
 * same person, back without the passkey they started with. But it may have been
 * somebody else, waiting for the address's owner to turn up, so unless the
 * person is signed in to it already (`holder`), every way back in is taken out
 * of it first: its passkeys, its sessions and tokens, sign-ins left half done,
 * and links still in the mail. So is every answer about something sensitive, yes or no:
 * it was theirs, and would now be about whoever is let in.
 *
 * Keeping the phone number and addresses is deliberate. Someone who mistyped
 * their email address leaves them to whoever reads that mailbox. The other
 * way around, someone who gave as a guest loses the address their donation is
 * accounted for under, and that is the one that cannot be put right.
 */
export const proveEmail = async (
  database: Database,
  tenant: string,
  email: string,
  options: { holder?: string; locale?: string; admit?: Admit } = {}
): Promise<Proven> => {
  // An account leaving the address just as this looks for it is the one way
  // to find neither room for a new one nor one that has it. The code is used
  // up by now, so look again rather than fail.
  const attempt = () => database.transaction((tx) => settle(tx, tenant, email, options))
  const proven = (await attempt()) ?? (await attempt())
  if (!proven) throw new ApiError(409, 'Conflict', 'That address is changing hands. Try again.')
  return proven
}

const settle = async (
  tx: Transaction,
  tenant: string,
  email: string,
  { holder, locale, admit }: { holder?: string; locale?: string; admit?: Admit }
): Promise<Proven | undefined> => {
  // Refused, the code is used up all the same: whoever sent it has nothing to use it for.
  const admitted = admit && !(await findAccountByEmail(tx, tenant, email)) ? await admit(tx) : undefined
  const [created] = await tx
    .insert(accounts)
    .values({ tenant, id: randomUUID(), email, emailVerified: true, locale })
    .onConflictDoNothing()
    .returning()
  if (created) {
    await admitted?.(created.id)
    return { account: (await withAddresses(tx, created))!, created: true, passkeysRemoved: false }
  }

  // Held until this commits: a passkey being added or used meanwhile waits,
  // and then finds what it stood on gone (`standing`, in standing.ts).
  const [found] = await tx
    .select()
    .from(accounts)
    .where(and(eq(accounts.tenant, tenant), sql`lower(${accounts.email}) = lower(${email})`))
    .for('update')
  if (!found) return undefined
  if (found.emailVerified) {
    // They proved its address, so it is theirs, whoever this request was from as it began.
    passedOnHere(tenant, found.id, found.passedOnAt)
    return { account: (await withAddresses(tx, found))!, created: false, passkeysRemoved: false }
  }

  let passkeysRemoved = false
  if (found.id !== holder) {
    const removed = await tx
      .delete(passkeys)
      .where(and(eq(passkeys.tenant, tenant), eq(passkeys.accountId, found.id)))
      .returning({ id: passkeys.id })
    passkeysRemoved = removed.length > 0
    await passOn(tx, tenant, found.id, NOT_SENSITIVE)
    // And whatever of theirs is under way finds that it has, whenever it ends.
    const [{ passedOnAt }] = await tx
      .update(accounts)
      .set({ passedOnAt: sql`now()` })
      .where(and(eq(accounts.tenant, tenant), eq(accounts.id, found.id)))
      .returning({ passedOnAt: accounts.passedOnAt })
    passedOnHere(tenant, found.id, passedOnAt)
    // What was checked was of whoever had it until now, who may be somebody else.
    await tx
      .delete(verifications)
      .where(and(eq(verifications.tenant, tenant), eq(verifications.accountId, found.id)))
    await passDetailsOn(tx, { tenant, id: found.id })
    await tx
      .delete(emailVerifications)
      .where(and(eq(emailVerifications.tenant, tenant), eq(emailVerifications.accountId, found.id)))
  }
  const account = await verifyEmail(tx, tenant, found.id, email)
  return account && { account, created: false, passkeysRemoved }
}

/**
 * The person signed in to an account proved its address, if it is still the
 * one it has. The address is part of the update: looked at first, it could be
 * changed to somebody else's before this marked it proven.
 */
export const verifyEmail = async (
  database: Executor,
  tenant: string,
  id: string,
  email: string
): Promise<Account | undefined> => {
  const [account] = await database
    .update(accounts)
    .set({ emailVerified: true, updatedAt: sql`now()` })
    .where(
      and(eq(accounts.tenant, tenant), eq(accounts.id, id), sql`lower(${accounts.email}) = lower(${email})`)
    )
    .returning()
  return withAddresses(database, account)
}

/**
 * Give an account another address, which it can only do until it proves one:
 * a typing mistake should not be for ever. Undefined when the address is
 * someone else's account's, or this one's is proven.
 */
export const changeUnverifiedEmail = async (
  database: Executor,
  tenant: string,
  id: string,
  email: string
): Promise<Account | undefined> => {
  const taken = await findAccountByEmail(database, tenant, email)
  if (taken && taken.id !== id) return undefined
  const [account] = await database
    .update(accounts)
    .set({ email, updatedAt: sql`now()` })
    .where(and(eq(accounts.tenant, tenant), eq(accounts.id, id), eq(accounts.emailVerified, false)))
    .returning()
  return withAddresses(database, account)
}

/** Whether someone told us what we need of everyone, which finishes setting up. Their gender they may keep to themselves. */
export const isSetUp = (account: Account): boolean => nameFrom(account.legalName) !== null

export interface ProfileUpdate {
  legalName?: string | null
  preferredName?: string | null
  gender?: Gender | null
  pronouns?: string | null
  locale?: string | null
  phoneNumber?: string | null
  address?: StoredAddress | null
  residentialAddress?: StoredAddress | null
}

/**
 * Somebody whose legal name is, letter for letter, the one they went by has
 * one name now, where the other may go. Only for what they save themselves:
 * another's correction of the one leaves the other alone.
 */
export const oneName = ({ legalName, preferredName }: PersonNames, { locks }: Pick<Account, 'locks'>): PersonNames =>
  legalName && preferredName && !locks.preferred_name && sameLetters(legalName, preferredName) ? { legalName, preferredName: null } : { legalName, preferredName }

/** Hold an account and read it. Undefined for one that is gone, or is somebody else's by now. */
const hold = async (tx: Transaction, tenant: string, id: string): Promise<Account | undefined> => {
  const [row] = await tx.select().from(accounts).where(and(eq(accounts.tenant, tenant), eq(accounts.id, id))).for('update')
  return withAddresses(tx, row)
}

/** Write what `update` names over an account that is held, and nothing else. */
const write = async (tx: Transaction, before: Account, { address, residentialAddress, ...update }: ProfileUpdate): Promise<Account> => {
  const { legalName = before.legalName, preferredName = before.preferredName } = update
  const names = { legalName, preferredName, shownName: displayNameOf({ legalName, preferredName }) }
  const [row] = await tx
    .update(accounts)
    .set({ ...update, ...names, updatedAt: sql`now()` })
    .where(and(eq(accounts.tenant, before.tenant), eq(accounts.id, before.id)))
    .returning()
  if (address !== undefined) await saveAddress(tx, row, 'mailing', address)
  if (residentialAddress !== undefined) await saveAddress(tx, row, 'residential', residentialAddress)
  return (await withAddresses(tx, row))!
}

/**
 * Change what someone told us about themselves: what `update` names, and
 * nothing else. Everything they can change of themselves goes through here,
 * wherever they do, so this is where a detail that is locked is refused; what
 * they asked to have checked follows what they change.
 */
export const updateProfile = (
  database: Executor,
  tenant: string,
  id: string,
  update: ProfileUpdate
): Promise<Account> =>
  database.transaction(async (tx) => {
    // Held, as what they are shown by is made of both names, and `update` may have one.
    const before = await hold(tx, tenant, id)
    if (!before) return undefined as never
    const given = Object.fromEntries(Object.entries(update).filter(([, value]) => value !== undefined))
    const after = checkable({ ...before, ...given })
    const changed = changedIn(before, checkable(before), after)
    refuseLocked(before.locks, changed)
    const account = await write(tx, before, update)
    await followChange(tx, account, changed, after)
    return account
  })

const COLUMNS = { legal_name: 'legalName', preferred_name: 'preferredName', mailing_address: 'address', residential_address: 'residentialAddress' } as const

/**
 * Change one detail of somebody's for them, locked or not: what a person who
 * may (checks.ts) put right, or accepted as they asked for it. That one and
 * nothing else of theirs, whatever it comes to beside the others: they did
 * not ask for more, and are told of no more. Undefined for an account that is
 * gone.
 */
export const changeDetailOf = async (tx: Transaction, tenant: string, id: string, detail: VerifiedDetail, value: DetailValue | null): Promise<Account | undefined> => {
  const before = await hold(tx, tenant, id)
  return before && write(tx, before, { [COLUMNS[detail]]: value })
}

/** A detail somebody checked, as they were shown it: `said` is which other way it was, in their words. */
export type Checked = { method: VerificationMethod; said?: string; verifiedBy: string } & (
  | { detail: 'legal_name' | 'preferred_name'; checked: string }
  | { detail: 'mailing_address' | 'residential_address'; checked: StoredAddress }
)

/**
 * Keep that a person checked one of somebody's details, and say whether it
 * was. It is not where the detail reads otherwise by now: they checked
 * something else. What was checked before of the same detail goes.
 *
 * Who may is not asked here: checks.ts has, by the organization's documents,
 * and is the only one to call this.
 */
export const recordVerification = (
  database: Executor,
  tenant: string,
  id: string,
  { detail, method, said, verifiedBy, checked }: Checked
): Promise<boolean> =>
  database.transaction(async (tx) => {
    // Held, or it could be another between being compared and being kept.
    const account = await hold(tx, tenant, id)
    const digest = account && digestOf(account, detail, checkable(account)[detail])
    if (!digest || digest !== digestOf(account, detail, typeof checked === 'string' ? nameFrom(checked) : checked)) return false
    const kept = { method, methodSaid: said ?? null, verifiedBy, verifiedAt: sql`now()`, ...(await sealedDigest(tenant, digest)) }
    await tx
      .insert(verifications)
      .values({ tenant, accountId: id, detail, ...kept })
      .onConflictDoUpdate({ target: [verifications.tenant, verifications.accountId, verifications.detail], set: kept })
    // The account is not marked as changed: `updated_at` goes with the profile, and would say when.
    return true
  })

/** An address as the lines it is written in, from its parts. */
export const formatAddress = (address: StoredAddress): string => {
  const cityLine = [address.locality, address.region, address.postal_code].filter(Boolean).join(' ')
  return [address.street_address, cityLine, address.country].filter(Boolean).join('\n')
}

/**
 * Every claim this account could release; the provider keeps what was
 * granted. An address nobody has proven is null: a service would otherwise
 * take it for the person's, whatever `email_verified` says.
 *
 * `name` is what they are shown by, so their legal name is told as that only
 * where they gave no other. It is told whether or not anybody checked it, as
 * an address is, with which of the two it is: a service decides what it needs,
 * and is not told how it was, by whom or when. `email_shown` and
 * `phone_number_shown` are the same address and number again, for a service
 * that may show them to the people who use it: without one, it was not let.
 */
export const accountClaims = (account: Account): { sub: string; [claim: string]: unknown } => ({
  sub: account.id,
  email: account.emailVerified ? account.email : null,
  email_verified: account.emailVerified,
  ...(account.emailVerified ? { email_shown: account.email } : {}),
  ...(displayNameOf(account) ? { name: displayNameOf(account) } : {}),
  ...(nameFrom(account.preferredName) ? { nickname: nameFrom(account.preferredName) } : {}),
  ...(nameFrom(account.legalName) ? { legal_name: nameFrom(account.legalName), legal_name_verified: account.verified.legal_name } : {}),
  ...(genderOf(account.gender) ? { gender: genderOf(account.gender) } : {}),
  pronouns: pronounsOf(account),
  ...(account.locale ? { locale: account.locale } : {}),
  updated_at: Math.floor(account.updatedAt.getTime() / 1000),
  ...(account.phoneNumber
    ? { phone_number: account.phoneNumber, phone_number_verified: false, phone_number_shown: account.phoneNumber }
    : {}),
  ...(account.address ? { address: account.address, address_verified: account.verified.mailing_address } : {}),
  ...(account.residentialAddress
    ? { residential_address: account.residentialAddress, residential_address_verified: account.verified.residential_address }
    : {}),
})

/** Passkeys, the first made first: none whose account has passed on since this request first read of it. */
const readPasskeys = async (database: Executor, tenant: string, which: SQL): Promise<Passkey[]> => {
  const rows = await database
    .select({ passkey: passkeys, passedOnAt: accounts.passedOnAt })
    .from(passkeys)
    .innerJoin(accounts, and(eq(accounts.tenant, passkeys.tenant), eq(accounts.id, passkeys.accountId)))
    .where(and(eq(passkeys.tenant, tenant), which))
    .orderBy(asc(passkeys.createdAt))
  return rows.filter(({ passkey, passedOnAt }) => sameHolder(tenant, passkey.accountId, passedOnAt)).map(({ passkey }) => passkey)
}

/** Every passkey someone has, on whatever domain. To decide by, `passkeysHere` in passkeys.ts. */
export const listPasskeys = (database: Executor, tenant: string, accountId: string): Promise<Passkey[]> =>
  readPasskeys(database, tenant, eq(passkeys.accountId, accountId))

export const findPasskey = async (
  database: Executor,
  tenant: string,
  id: string
): Promise<Passkey | undefined> => {
  const [passkey] = await readPasskeys(database, tenant, eq(passkeys.id, id))
  return passkey
}

export const addPasskey = async (
  database: Executor,
  passkey: typeof passkeys.$inferInsert
): Promise<Passkey> => {
  const [created] = await database.insert(passkeys).values(passkey).returning()
  return created
}

export const recordPasskeyUse = async (
  database: Executor,
  tenant: string,
  id: string,
  used: { rpId: string; counter: number; backedUp: boolean }
): Promise<void> => {
  await database
    .update(passkeys)
    .set({ ...used, lastUsedAt: sql`now()` })
    .where(and(eq(passkeys.tenant, tenant), eq(passkeys.id, id)))
}

export const renamePasskey = async (
  database: Executor,
  tenant: string,
  accountId: string,
  id: string,
  name: string
): Promise<Passkey | undefined> => {
  const [passkey] = await database
    .update(passkeys)
    .set({ name })
    .where(and(eq(passkeys.tenant, tenant), eq(passkeys.id, id), eq(passkeys.accountId, accountId)))
    .returning()
  return passkey
}

export const deletePasskey = async (
  database: Executor,
  tenant: string,
  accountId: string,
  id: string
): Promise<boolean> => {
  const deleted = await database
    .delete(passkeys)
    .where(and(eq(passkeys.tenant, tenant), eq(passkeys.id, id), eq(passkeys.accountId, accountId)))
    .returning({ id: passkeys.id })
  return deleted.length > 0
}
