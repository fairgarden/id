import { createHash } from 'node:crypto'
import { and, eq, inArray } from 'drizzle-orm'
import type { Executor } from './db.ts'
import { sealingSecrets } from './keys.ts'
import { VERIFIED_DETAILS, verifications as table, type AskedDetail, type StoredAddress, type VerifiedDetail } from './schema.ts'
import { seal, secretId, unseal } from './sealing.ts'

/**
 * Which of somebody's details are verified: checked by a person, against a
 * letter that arrived or a document they were shown.
 *
 * What was checked is kept as a digest, sealed as this service's keys are, and
 * a detail is verified while it reads as it did then. So nothing has to be
 * told of a change, whoever makes it and however, and putting it back is
 * enough. The digest is of whose detail it is as well, and sealed, so a copy
 * of the database says neither what was checked nor who has the same.
 *
 * Only whether it is verified leaves this file, and only that is ever told to
 * a service. `recordVerification`, in accounts.ts, is what adds one.
 *
 * Loaded natively by the CLI as well, so it keeps to syntax Node can strip.
 */

/** What a detail can be: a name, or an address. */
export type DetailValue = string | StoredAddress
/** Each detail as it reads. An address is its parts: the lines are made of them. */
export type Checkable = { [Detail in VerifiedDetail]: (Detail extends `${string}_name` ? string : StoredAddress) | null }
export type Verified = Record<VerifiedDetail, boolean>

interface Owner {
  tenant: string
  id: string
}

const PURPOSE = 'verification'
const PARTS = ['street_address', 'locality', 'region', 'postal_code', 'country'] as const

/** What stands for a detail as it reads; undefined for one there is none of. */
export const digestOf = ({ tenant, id }: Owner, detail: AskedDetail, value: DetailValue | null | undefined): string | undefined => {
  if (!value) return undefined
  const parts = typeof value === 'string' ? [value] : PARTS.map((part) => value[part] ?? '')
  if (!parts.some(Boolean)) return undefined
  return createHash('sha256').update(JSON.stringify([tenant, id, detail, ...parts])).digest('base64url')
}

/** A digest as it is kept: sealed with the secret in use. */
export const sealedDigest = async (tenant: string, digest: string) => {
  const secrets = sealingSecrets()
  return { digest: await seal(secrets, PURPOSE, tenant, digest), sealedWith: secretId(secrets.current) }
}

export const verifiedOf = async (database: Executor, owner: Owner, details: Checkable): Promise<Verified> => {
  const rows = await database
    .select({ detail: table.detail, digest: table.digest })
    .from(table)
    .where(and(eq(table.tenant, owner.tenant), eq(table.accountId, owner.id)))
  const verified = Object.fromEntries(VERIFIED_DETAILS.map((detail) => [detail, false])) as Verified
  for (const { detail, digest } of rows) {
    const now = digestOf(owner, detail, details[detail])
    // One that cannot be opened any more says nothing, so it is not verified.
    verified[detail] = now !== undefined && now === (await unseal(sealingSecrets(), PURPOSE, owner.tenant, digest).catch(() => undefined))
  }
  return verified
}

/** Seal again what the secret before this one sealed, a few at a time, as `resealKeys` does the keys: or it would be lost with that. Returns how many were. */
export const resealVerifications = async (database: Executor, limit = 50): Promise<number> => {
  const secrets = sealingSecrets()
  if (secrets.retired.length === 0) return 0
  const rows = await database.select().from(table).where(inArray(table.sealedWith, secrets.retired.map(secretId))).limit(limit)
  let done = 0
  for (const { tenant, accountId, detail, digest } of rows) {
    const opened = await unseal(secrets, PURPOSE, tenant, digest).catch(() => undefined)
    if (opened === undefined) continue
    // Only over what was read: it may have been checked again since.
    await database
      .update(table)
      .set(await sealedDigest(tenant, opened))
      .where(and(eq(table.tenant, tenant), eq(table.accountId, accountId), eq(table.detail, detail), eq(table.digest, digest)))
    done += 1
  }
  return done
}
