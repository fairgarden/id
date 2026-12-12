import { randomUUID } from 'node:crypto'
import { and, asc, eq, sql } from 'drizzle-orm'
import { genderOf, pronounsOf, type Gender } from '@fairgarden/id/lib/gender'
import { signOutEverywhere } from './adapter.ts'
import type { Database, Executor, Transaction } from './db.ts'
import { ApiError } from './errors.ts'
import { accounts, emailVerifications, passkeys, type StoredAddress } from './schema.ts'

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

export type Account = typeof accounts.$inferSelect
export type Passkey = typeof passkeys.$inferSelect
export type { StoredAddress }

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
  return account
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
  return account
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
  return account
}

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
  options: { holder?: string; locale?: string } = {}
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
  { holder, locale }: { holder?: string; locale?: string }
): Promise<Proven | undefined> => {
  const [created] = await tx
    .insert(accounts)
    .values({ tenant, id: randomUUID(), email, emailVerified: true, locale })
    .onConflictDoNothing()
    .returning()
  if (created) return { account: created, created: true, passkeysRemoved: false }

  // Held until this commits: a passkey being added or used meanwhile waits,
  // and then finds what it stood on gone (`standing`, in passkeys.ts).
  const [found] = await tx
    .select()
    .from(accounts)
    .where(and(eq(accounts.tenant, tenant), sql`lower(${accounts.email}) = lower(${email})`))
    .for('update')
  if (!found) return undefined
  if (found.emailVerified) return { account: found, created: false, passkeysRemoved: false }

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
  return account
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
  return account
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

export const updateProfile = async (
  database: Executor,
  tenant: string,
  id: string,
  update: ProfileUpdate
): Promise<Account> => {
  const [account] = await database
    .update(accounts)
    .set({ ...update, updatedAt: sql`now()` })
    .where(and(eq(accounts.tenant, tenant), eq(accounts.id, id)))
    .returning()
  return account
}

/** Derive the `formatted` line of an address from its parts. */
export const formatAddress = (address: StoredAddress): StoredAddress => {
  const cityLine = [address.locality, address.region, address.postal_code]
    .filter(Boolean)
    .join(' ')
  return {
    ...address,
    formatted: [address.street_address, cityLine, address.country].filter(Boolean).join('\n'),
  }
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
  counter: number,
  backedUp: boolean
): Promise<void> => {
  await database
    .update(passkeys)
    .set({ counter, backedUp, lastUsedAt: sql`now()` })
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
