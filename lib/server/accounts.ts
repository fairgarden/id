import { randomUUID } from 'node:crypto'
import { and, asc, eq, sql } from 'drizzle-orm'
import { genderOf, pronounsOf, type Gender } from '@fairgarden/id/lib/gender'
import { signOutEverywhere } from './adapter.ts'
import type { Database, Executor, Transaction } from './db.ts'
import { ApiError } from './errors.ts'
import { accounts, addresses, emailVerifications, passkeys, type AddressKind, type StoredAddress } from './schema.ts'

/**
 * People, and the little this service knows about them.
 *
 * Each belongs to one tenant: the same person on two sites is two accounts,
 * and every function here takes the tenant whose rows it may touch.
 *
 * This holds what is sensitive or has to be verified — the email address,
 * phone number and addresses — and what every service has to agree on, their
 * name, language and gender, so each person decides, service by service, who
 * sees it. Everything else about them belongs to the services
 * themselves; the members service is where a profile is filled in.
 */

type AccountRow = typeof accounts.$inferSelect

/** A person, with their addresses as the OIDC claims they are released as. */
export interface Account extends Omit<AccountRow, 'oldAddress' | 'oldResidentialAddress'> {
  address: StoredAddress | null
  residentialAddress: StoredAddress | null
}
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

/** An account's row with the addresses kept beside it. */
const withAddresses = async (
  database: Executor,
  row: AccountRow | undefined
): Promise<Account | undefined> => {
  if (!row) return undefined
  const { oldAddress: _address, oldResidentialAddress: _residential, ...account } = row
  const kept = await database
    .select()
    .from(addresses)
    .where(and(eq(addresses.tenant, row.tenant), eq(addresses.accountId, row.id)))
  const of = (kind: AddressKind) => {
    const found = kept.find((address) => address.kind === kind)
    return found ? toClaim(found) : null
  }
  return { ...account, address: of('mailing'), residentialAddress: of('residential') }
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
 * made it, and keeps everything in it: its ID, what they told us, and what
 * they let each service have. Most often they are the same person, back
 * without the passkey they started with. But it may have been somebody else,
 * waiting for the address's owner to turn up, so unless the person is signed
 * in to it already (`holder`), every way back in is taken out of it first:
 * its passkeys, its sessions and tokens, sign-ins left half done, and links
 * still in the mail.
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
  // and then finds what it stood on gone (`standing`, in passkeys.ts).
  const [found] = await tx
    .select()
    .from(accounts)
    .where(and(eq(accounts.tenant, tenant), sql`lower(${accounts.email}) = lower(${email})`))
    .for('update')
  if (!found) return undefined
  if (found.emailVerified) {
    return { account: (await withAddresses(tx, found))!, created: false, passkeysRemoved: false }
  }

  let passkeysRemoved = false
  if (found.id !== holder) {
    const removed = await tx
      .delete(passkeys)
      .where(and(eq(passkeys.tenant, tenant), eq(passkeys.accountId, found.id)))
      .returning({ id: passkeys.id })
    passkeysRemoved = removed.length > 0
    await signOutEverywhere(tx, tenant, found.id)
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
export const isSetUp = (account: Account): boolean => Boolean(account.name)

export interface ProfileUpdate {
  name?: string | null
  gender?: Gender | null
  pronouns?: string | null
  locale?: string | null
  phoneNumber?: string | null
  address?: StoredAddress | null
  residentialAddress?: StoredAddress | null
}

/** Change what someone told us about themselves: what `update` names, and nothing else. */
export const updateProfile = (
  database: Executor,
  tenant: string,
  id: string,
  { address, residentialAddress, ...update }: ProfileUpdate
): Promise<Account> =>
  database.transaction(async (tx) => {
    const [row] = await tx
      .update(accounts)
      .set({ ...update, updatedAt: sql`now()` })
      .where(and(eq(accounts.tenant, tenant), eq(accounts.id, id)))
      .returning()
    if (address !== undefined) await saveAddress(tx, row, 'mailing', address)
    if (residentialAddress !== undefined) await saveAddress(tx, row, 'residential', residentialAddress)
    return (await withAddresses(tx, row))!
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
 */
export const accountClaims = (account: Account): { sub: string; [claim: string]: unknown } => ({
  sub: account.id,
  email: account.emailVerified ? account.email : null,
  email_verified: account.emailVerified,
  ...(account.name ? { name: account.name } : {}),
  ...(genderOf(account.gender) ? { gender: genderOf(account.gender) } : {}),
  pronouns: pronounsOf(account),
  ...(account.locale ? { locale: account.locale } : {}),
  updated_at: Math.floor(account.updatedAt.getTime() / 1000),
  ...(account.phoneNumber
    ? { phone_number: account.phoneNumber, phone_number_verified: false }
    : {}),
  ...(account.address ? { address: account.address } : {}),
  ...(account.residentialAddress ? { residential_address: account.residentialAddress } : {}),
})

/** Every passkey someone has, on whatever domain. To decide by, `passkeysHere` in passkeys.ts. */
export const listPasskeys = (database: Executor, tenant: string, accountId: string): Promise<Passkey[]> =>
  database
    .select()
    .from(passkeys)
    .where(and(eq(passkeys.tenant, tenant), eq(passkeys.accountId, accountId)))
    .orderBy(asc(passkeys.createdAt))

export const findPasskey = async (
  database: Executor,
  tenant: string,
  id: string
): Promise<Passkey | undefined> => {
  const [passkey] = await database
    .select()
    .from(passkeys)
    .where(and(eq(passkeys.tenant, tenant), eq(passkeys.id, id)))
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
