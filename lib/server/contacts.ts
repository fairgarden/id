import { and, desc, eq, sql } from 'drizzle-orm'
import type { Account } from './accounts.ts'
import type { Database, Executor } from './db.ts'
import { stillHeld } from './passing.ts'
import { contactUses, type ContactDetail } from './schema.ts'

/**
 * How to reach somebody, for what the organization's services have for them,
 * and when that was last asked. They are not asked whether it may: an
 * organization writes to its members. So they can see which service did, by
 * which of their addresses, and when last.
 */

export type ContactUse = typeof contactUses.$inferSelect

/**
 * Say that somebody is written to. The last time is all there is: how often
 * says more of somebody than they need kept. False once the account is somebody
 * else's than as it was read, and then nothing is said, nor is there any telling where.
 */
export const isWrittenTo = (database: Database, { tenant, id }: Pick<Account, 'tenant' | 'id'>, service: string, detail: ContactDetail): Promise<boolean> =>
  database.transaction(async (tx) => {
    if (!(await stillHeld(tx, tenant, id))) return false
    await tx
      .insert(contactUses)
      .values({ tenant, accountId: id, service, detail })
      .onConflictDoUpdate({ target: [contactUses.tenant, contactUses.accountId, contactUses.service, contactUses.detail], set: { lastAt: sql`now()` } })
    return true
  })

/** Who had something sent to them, the last first. */
export const contactUsesOf = (database: Executor, { tenant, id }: Pick<Account, 'tenant' | 'id'>): Promise<ContactUse[]> =>
  database
    .select()
    .from(contactUses)
    .where(and(eq(contactUses.tenant, tenant), eq(contactUses.accountId, id)))
    .orderBy(desc(contactUses.lastAt), contactUses.service, contactUses.detail)
