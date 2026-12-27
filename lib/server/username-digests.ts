import { createHmac, randomBytes } from 'node:crypto'
import { eq, inArray } from 'drizzle-orm'
import type { Executor, Transaction } from './db.ts'
import { sealingSecrets } from './keys.ts'
import { usernameDigests as digests, usernameKeys as keys, usernames } from './schema.ts'
import { seal, secretId, unseal } from './sealing.ts'
// Relative, as Node resolves no alias.
// eslint-disable-next-line no-relative-import-paths/no-relative-import-paths
import { looksOf } from '../username.ts'

/**
 * That a username is never given out twice, also once whoever had it has no
 * account any more: a digest of each stays for good, of what it looks like.
 *
 * A digest alone would not do. There are few enough names that somebody with a
 * copy of the database could try them all, and find who was here. So each is
 * made with a key: one a site, random, which can't be another later, as what
 * it stands for is gone. It is sealed with this deployment's secret as the
 * others are, and sealed again as that is rotated.
 *
 * Where a site's key can't be opened, nobody there is given a username that
 * they did not have: whether it was somebody's is not known. Once that key's
 * row is deleted, the next one is made with the digests of all who have an
 * account now; only those who are gone are forgotten.
 *
 * Loaded natively by the CLI as well, so it keeps to syntax Node can strip.
 */

const PURPOSE = 'usernames'

/** What stops one being given out. */
export class NoKeyError extends Error {
  constructor() {
    super('What usernames are kept with can’t be opened with FG_ID_SECRET, so none is given out: see “Usernames” in the docs')
    this.name = 'NoKeyError'
  }
}

const digestWith = (key: Buffer, username: string): string => createHmac('sha256', key).update(looksOf(username)).digest('base64url')

const sealed = async (tenant: string, key: string) => {
  const secrets = sealingSecrets()
  return { sealed: await seal(secrets, PURPOSE, tenant, key), sealedWith: secretId(secrets.current) }
}

/** A site's key, made when there is none. */
const keyOf = async (tx: Transaction, tenant: string): Promise<Buffer> => {
  const find = async () => (await tx.select().from(keys).where(eq(keys.tenant, tenant)))[0]
  let row = await find()
  if (!row) {
    const key = randomBytes(32)
    const [made] = await tx.insert(keys).values({ tenant, ...(await sealed(tenant, key.toString('base64url'))) }).onConflictDoNothing().returning()
    if (made) {
      const had = await tx.select({ username: usernames.username }).from(usernames).where(eq(usernames.tenant, tenant))
      const all = had.map(({ username }) => ({ tenant, digest: digestWith(key, username) }))
      for (let at = 0; at < all.length; at += 1000) await tx.insert(digests).values(all.slice(at, at + 1000)).onConflictDoNothing()
      return key
    }
    // Made by somebody else meanwhile, who is done: that was waited for.
    row = await find()
  }
  const opened = await unseal(sealingSecrets(), PURPOSE, tenant, row.sealed).catch(() => undefined)
  if (opened === undefined) throw new NoKeyError()
  return Buffer.from(opened, 'base64url')
}

/**
 * Have a username be somebody's from now on, for good: true for the first who
 * asks and nobody else. Of two at once, the second waits until the first is
 * done.
 */
export const takeForGood = async (tx: Transaction, tenant: string, username: string): Promise<boolean> => {
  const taken = await tx.insert(digests).values({ tenant, digest: digestWith(await keyOf(tx, tenant), username) }).onConflictDoNothing().returning({ digest: digests.digest })
  return taken.length > 0
}

/** Seal again the keys that the secret before this one sealed, a few at a time, as `resealKeys` does the others. Returns how many were. */
export const resealUsernameKeys = async (database: Executor, limit = 50): Promise<number> => {
  const secrets = sealingSecrets()
  if (secrets.retired.length === 0) return 0
  const rows = await database.select().from(keys).where(inArray(keys.sealedWith, secrets.retired.map(secretId))).limit(limit)
  let done = 0
  for (const { tenant, sealed: before } of rows) {
    const key = await unseal(secrets, PURPOSE, tenant, before).catch(() => undefined)
    if (key === undefined) continue
    await database.update(keys).set(await sealed(tenant, key)).where(eq(keys.tenant, tenant))
    done += 1
  }
  return done
}
