import { and, asc, eq, inArray, or } from 'drizzle-orm'
import type { Account } from './accounts.ts'
import type { Executor, Transaction } from './db.ts'
import { ApiError } from './errors.ts'
import { sameHolder } from './passing.ts'
import { accounts, interactions, sessions } from './schema.ts'

/** What a person signed in with: the row oidc-provider keeps, which is gone once they are put out of the account. */
export type SignedInBy = { type: 'Session'; uid: string } | { type: 'Interaction'; id: string }

/**
 * Keep something for an account only while whoever asks is still in it.
 *
 * Someone else proving the account's address puts everyone out (`proveEmail`)
 * with the account held. A request that looked just before would otherwise
 * still go through just after: a passkey added then would be a way back in, and
 * a yes given then would be taken for the new owner's. Waits for that to
 * commit, then looks again, and holds the account until `act` is done.
 *
 * `act` has the transaction for everything it does: the embedded database is
 * one connection, and another query would wait for this to end.
 *
 * What somebody does to another's account holds that too (`also`): both at
 * once, by their IDs, as two people doing it to each other would otherwise
 * each wait for the other.
 */
export const standing = <T>(
  database: Executor,
  account: Pick<Account, 'tenant' | 'id'>,
  by: SignedInBy,
  act: (tx: Transaction) => Promise<T>,
  also: readonly string[] = []
): Promise<T> =>
  database.transaction(async (tx) => {
    const { tenant, id } = account
    const all = await tx
      .select({ id: accounts.id, passedOnAt: accounts.passedOnAt })
      .from(accounts)
      .where(and(eq(accounts.tenant, tenant), inArray(accounts.id, [id, ...also])))
      .orderBy(asc(accounts.id))
      .for('update')
    const held = all.find((account) => account.id === id)
    const [row] =
      by.type === 'Session'
        ? await tx
            .select({ id: sessions.id })
            .from(sessions)
            .where(and(eq(sessions.tenant, tenant), eq(sessions.uid, by.uid), eq(sessions.accountId, id)))
        : await tx
            .select({ id: interactions.id })
            .from(interactions)
            .where(
              and(
                eq(interactions.tenant, tenant),
                eq(interactions.id, by.id),
                or(eq(interactions.loginAccountId, id), eq(interactions.sessionAccountId, id))
              )
            )
    if (!row || !held || !sameHolder(tenant, id, held.passedOnAt)) throw new ApiError(410, 'Gone', 'You were signed out. Sign in again.')
    return act(tx)
  })
