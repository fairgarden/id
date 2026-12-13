import { createHash, timingSafeEqual } from 'node:crypto'
import { eq } from 'drizzle-orm'
import { getConfig } from './config.ts'
import { db, type Transaction } from './db.ts'
import { ApiError } from './errors.ts'
import { operations } from './schema.ts'

/**
 * Something whoever runs this deployment does once, with nothing but being
 * able to change its environment: they set `FG_OPERATOR_TOKEN` to a random
 * value, deploy it, and send it along with what they want done.
 *
 * So nobody has to be handed the database to do it, nor a password that goes
 * on working. Each value is good for one thing, done once: it is used up in
 * the same transaction as what it was for, so one that failed can be sent
 * again, and one that was done cannot, by them or by whoever finds it in a
 * terminal's history. What was done, and when, is kept.
 *
 * It is not put to the organization's policy, which is about what people may
 * do: who can change the environment can change that too.
 */

/** Shorter than this, it may have been typed rather than generated. */
const SHORTEST = 32

const digest = (value: string) => createHash('sha256').update(value).digest()

const unauthorized = () =>
  new ApiError(
    401,
    'Unauthorized',
    `Set FG_OPERATOR_TOKEN to a new random value, of ${SHORTEST} characters or more, deploy it, and send it as a bearer token.`
  )

/** Do something for whoever runs the deployment, if this request is theirs and its token is not used up. */
export const operate = async <T>(
  request: Request,
  /** What it is, in words, for the record. */
  operation: string,
  act: (tx: Transaction) => Promise<T>
): Promise<T> => {
  const { operatorToken } = getConfig()
  const sent = /^Bearer (\S+)$/i.exec(request.headers.get('authorization') ?? '')?.[1]
  if (!operatorToken || operatorToken.length < SHORTEST || !sent) throw unauthorized()
  // Digests, so how long it takes says nothing of how much of it was right.
  if (!timingSafeEqual(digest(sent), digest(operatorToken))) throw unauthorized()

  const token = digest(operatorToken).toString('base64url')
  return (await db()).transaction(async (tx) => {
    // Two at once: the second waits here for the first to be done, or not.
    const [first] = await tx.insert(operations).values({ token, operation }).onConflictDoNothing().returning()
    if (!first) {
      const [used] = await tx.select().from(operations).where(eq(operations.token, token))
      throw new ApiError(
        403,
        'Forbidden',
        `This FG_OPERATOR_TOKEN was used on ${used.performedAt.toISOString()}, to ${used.operation}. Each works once: set another, and deploy it.`
      )
    }
    const result = await act(tx)
    console.info(`[id] with FG_OPERATOR_TOKEN: ${operation}`)
    return result
  })
}
