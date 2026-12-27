import { AsyncLocalStorage } from 'node:async_hooks'
import { and, eq } from 'drizzle-orm'
import type { Executor, Transaction } from './db.ts'
import { accounts } from './schema.ts'

/**
 * Whether an account is still whose it was, all through one request.
 *
 * An account nobody has proven passes to whoever proves its address, and
 * everyone who was in it is put out (`settle`, in accounts.ts): what they had
 * is deleted. But a request of theirs may be under way then, for as long as
 * they care to hold it open, with a session or a sign-in it read before, and
 * would save that again as it ends. So a request remembers whose each account
 * was as it first read anything of it, which is when the account last passed
 * on (`passedOnAt`), and keeps nothing for one that has passed on since. It
 * looks with the account held, so either it is done before the account passes
 * on, and what it kept is deleted with the rest, or it finds that it has.
 *
 * It remembers what it read, too. Something that is gone by the time it is
 * saved was taken away meanwhile, by signing out say, and is not put back.
 *
 * Outside a request there is nothing to remember, and nothing is refused.
 */
interface Underway {
  /** By account, when it had passed on as this request first read of it: null for never. */
  holders: Map<string, number | null>
  /** What it read, and has not taken away itself. */
  read: Set<string>
}

const underway = new AsyncLocalStorage<Underway>()

/** Everything `act` does is one request's. */
export const asOneRequest = <T>(act: () => Promise<T>): Promise<T> => underway.run({ holders: new Map(), read: new Set() }, act)

const key = (tenant: string, ...what: string[]) => JSON.stringify([tenant, ...what])
const when = (passedOnAt: Date | null) => passedOnAt?.getTime() ?? null

/** Whether an account, read just now, is still whose it was as this request first read of it. */
export const sameHolder = (tenant: string, accountId: string, passedOnAt: Date | null): boolean => {
  const { holders } = underway.getStore() ?? {}
  const known = holders?.get(key(tenant, accountId))
  if (known === undefined) holders?.set(key(tenant, accountId), when(passedOnAt))
  return known === undefined || known === when(passedOnAt)
}

/** It passed on by this very request, whose it is from here on. */
export const passedOnHere = (tenant: string, accountId: string, passedOnAt: Date | null): void => {
  underway.getStore()?.holders.set(key(tenant, accountId), when(passedOnAt))
}

/**
 * The same, for what is about to be kept or told: which the request has to have
 * read already. If it has not, whatever gave it the account's ID did not say
 * whose the account was then, and whoever it is by now would be taken for them.
 */
const stillWhose = (tenant: string, accountId: string, passedOnAt: Date | null): boolean => {
  const { holders } = underway.getStore() ?? {}
  if (holders && !holders.has(key(tenant, accountId))) {
    throw new Error('An account was gone by without remembering whose it was: call `sameHolder` where its ID is read')
  }
  return sameHolder(tenant, accountId, passedOnAt)
}

/** Hold an account until a transaction ends, and say whether it is still whose it was. One that is gone is nobody's. */
export const stillHeld = async (tx: Transaction, tenant: string, accountId: string): Promise<boolean> => {
  const [account] = await tx
    .select({ passedOnAt: accounts.passedOnAt })
    .from(accounts)
    .where(and(eq(accounts.tenant, tenant), eq(accounts.id, accountId)))
    .for('key share')
  return account !== undefined && stillWhose(tenant, accountId, account.passedOnAt)
}

/** The same without holding it: for before something is told to somebody, which nothing takes back. */
export const isStillTheirs = async (database: Executor, tenant: string, accountId: string): Promise<boolean> => {
  const [account] = await database
    .select({ passedOnAt: accounts.passedOnAt })
    .from(accounts)
    .where(and(eq(accounts.tenant, tenant), eq(accounts.id, accountId)))
  return account !== undefined && stillWhose(tenant, accountId, account.passedOnAt)
}

/** How far apart two computers' clocks can be, and this database's. */
const CLOCKS_MS = 60_000

/**
 * Whether something was issued before the account passed on, by the clocks: no
 * such thing is left, so this is only in case one is.
 */
export const isFromBefore = (issuedAt: Date | null, passedOnAt: Date | null): boolean =>
  issuedAt !== null && passedOnAt !== null && issuedAt.getTime() < passedOnAt.getTime() - CLOCKS_MS

/** This request read something, by the ID it keeps. */
export const wasRead = (tenant: string, model: string, id: string): void => {
  underway.getStore()?.read.add(key(tenant, model, id))
}
/** It took it away itself, to keep it under another ID or not at all. */
export const tookAway = (tenant: string, model: string, id: string): void => {
  underway.getStore()?.read.delete(key(tenant, model, id))
}
/** Whether something it is about to save has to be there already. */
export const isThere = (tenant: string, model: string, id: string): boolean => underway.getStore()?.read.has(key(tenant, model, id)) ?? false
