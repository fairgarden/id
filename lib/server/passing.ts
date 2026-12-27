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
 * And whoever is still in an account can have signed out everywhere else since.
 * That puts nobody out of it who proves again that they are who they say, but
 * whatever comes of a sign-in from before is not kept either.
 *
 * Outside a request there is nothing to remember, and nothing is refused.
 */
interface Underway {
  /** By account, when it had passed on as this request first read of it: null for never. */
  holders: Map<string, number | null>
  /** By account, when its holder had last signed out everywhere, as it first read a sign-in to it. */
  signedOut: Map<string, number | null>
  /** What it read, and has not taken away itself; and of a session, the services it was signed in to. */
  read: Map<string, readonly string[]>
  /** What a session goes by until it is saved under another ID. */
  leaving?: string
  /** What it makes a token from. */
  source?: Source
  /** Whether it wrote something that a service is to be told: see signals.ts. */
  tells: boolean
}

/** A code, or a token that others are had for. */
interface Source {
  model: 'AuthorizationCode' | 'RefreshToken'
  /** The ID it keeps. */
  id: string
  /** By the database's clock. */
  readAt: Date
}

const underway = new AsyncLocalStorage<Underway>()

/** Everything `act` does is one request's. Where that is part of another, what it has to tell is the other's to see to. */
export const asOneRequest = async <T>(act: () => Promise<T>): Promise<T> => {
  const around = underway.getStore()
  const own: Underway = { holders: new Map(), signedOut: new Map(), read: new Map(), tells: false }
  try {
    return await underway.run(own, act)
  } finally {
    if (around && own.tells) around.tells = true
  }
}

const key = (tenant: string, ...what: string[]) => JSON.stringify([tenant, ...what])
const when = (passedOnAt: Date | null) => passedOnAt?.getTime() ?? null

/** Whether an account, read just now, is still whose it was as this request first read of it. */
export const sameHolder = (tenant: string, accountId: string, passedOnAt: Date | null): boolean => {
  const { holders } = underway.getStore() ?? {}
  const known = holders?.get(key(tenant, accountId))
  if (known === undefined) holders?.set(key(tenant, accountId), when(passedOnAt))
  return known === undefined || known === when(passedOnAt)
}

/** A sign-in to an account was read, which had last been signed out of everywhere then. */
export const signInRead = (tenant: string, accountId: string, signedOutAt: Date | null): void => {
  const { signedOut } = underway.getStore() ?? {}
  if (!signedOut?.has(key(tenant, accountId))) signedOut?.set(key(tenant, accountId), when(signedOutAt))
}
/** Its holder signed out everywhere by this very request, which goes on. */
export const signedOutHere = (tenant: string, accountId: string, signedOutAt: Date | null): void => {
  underway.getStore()?.signedOut.set(key(tenant, accountId), when(signedOutAt))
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

/** Hold an account until a transaction ends, and say whether it is still whose it was, and what was read of a sign-in still counts. One that is gone is nobody's. */
export const stillHeld = async (tx: Transaction, tenant: string, accountId: string): Promise<boolean> => {
  const [account] = await tx
    .select({ passedOnAt: accounts.passedOnAt, signedOutAt: accounts.signedOutAt })
    .from(accounts)
    .where(and(eq(accounts.tenant, tenant), eq(accounts.id, accountId)))
    .for('key share')
  if (!account || !stillWhose(tenant, accountId, account.passedOnAt)) return false
  const known = underway.getStore()?.signedOut.get(key(tenant, accountId))
  return known === undefined || known === when(account.signedOutAt)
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

/** This request read something, by the ID it keeps, and of a session the services it is signed in to. */
export const wasRead = (tenant: string, model: string, id: string, clients: readonly string[] = []): void => {
  underway.getStore()?.read.set(key(tenant, model, id), clients)
}
/** The services it was signed in to as it was read. */
export const clientsRead = (tenant: string, model: string, id: string): readonly string[] => underway.getStore()?.read.get(key(tenant, model, id)) ?? []
/** It took it away itself, to keep it under another ID or not at all. */
export const tookAway = (tenant: string, model: string, id: string): void => {
  underway.getStore()?.read.delete(key(tenant, model, id))
}
/** Whether something it is about to save has to be there already. */
export const isThere = (tenant: string, model: string, id: string): boolean => underway.getStore()?.read.has(key(tenant, model, id)) ?? false

/** A session goes on under another ID, which it is saved by next. False outside a request, where nothing can be left for then. */
export const isLeaving = (id: string): boolean => {
  const store = underway.getStore()
  if (store) store.leaving = id
  return store !== undefined
}
/** What it went by until now, said once. */
export const wentBy = (): string | undefined => {
  const store = underway.getStore()
  const id = store?.leaving
  if (store) store.leaving = undefined
  return id
}

/** A code or a token was read, which others are made from. The first counts: everything told in them is read after. */
export const madeFrom = (source: Source): void => {
  const store = underway.getStore()
  if (store) store.source ??= source
}
export const sourceRead = (): Source | undefined => underway.getStore()?.source

/** This request wrote something for a service to be told. */
export const somethingToTell = (): void => {
  const store = underway.getStore()
  if (store) store.tells = true
}
export const hasSomethingToTell = (): boolean => underway.getStore()?.tells ?? false
