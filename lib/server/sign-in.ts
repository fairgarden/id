import { createHash, randomBytes, randomInt, timingSafeEqual } from 'node:crypto'
import { and, count, desc, eq, gt, isNull, or, sql } from 'drizzle-orm'
import type { LanguageTag } from '@fairgarden/id/lib/languages'
import { changeUnverifiedEmail, verifyEmail, type Account } from './accounts.ts'
import type { Database } from './db.ts'
import { sendEmail } from './email.ts'
import { signInEmail, verificationEmail } from './emails.tsx'
import { ApiError } from './errors.ts'
import { sameHolder } from './passing.ts'
import { localePath } from './remember.ts'
import { accounts, emailCodes, emailVerifications } from './schema.ts'
import { siteIn, type Site } from './site.ts'

/**
 * Signing in by email, the fallback for people without a passkey here yet,
 * and proving an address once signed in, for people who started with one.
 *
 * One email carries a six-digit code and a link. Both belong to the sign-in
 * that asked for them: the link only works in the browser holding that
 * sign-in's cookie, so a mail scanner opening it, or someone forwarded it,
 * gets nowhere, and the code is typed into that same sign-in. Only a hash of
 * either is stored, each is good once, and a code gets five guesses. Codes
 * are the tenant's, like everything else: a sign-in on one site never finds
 * another's.
 */

const TTL_MINUTES = 15
const RESEND_SECONDS = 30
const MAX_PER_HOUR = 5
const MAX_ATTEMPTS = 5

const sha256 = (value: string): string => createHash('sha256').update(value).digest('hex')
const codeHash = (interactionUid: string, code: string) => sha256(`${interactionUid}:${code}`)

const tooMany = (message: string, retryAfterSeconds: number) =>
  new ApiError(429, 'TooManyRequests', message, { retryAfterSeconds })

export const startEmailChallenge = async (
  database: Database,
  site: Site,
  interactionUid: string,
  email: string,
  locale?: LanguageTag
): Promise<{ expiresAt: Date; resendAfter: Date }> => {
  const { tenant } = site
  const [latest] = await database
    .select({ createdAt: emailCodes.createdAt })
    .from(emailCodes)
    .where(and(eq(emailCodes.tenant, tenant), eq(emailCodes.interactionUid, interactionUid)))
    .orderBy(desc(emailCodes.createdAt))
    .limit(1)
  if (latest) {
    const wait = RESEND_SECONDS - Math.floor((Date.now() - latest.createdAt.getTime()) / 1000)
    if (wait > 0) throw tooMany(`Wait ${wait} seconds before sending another email.`, wait)
  }

  const [{ recent }] = await database
    .select({ recent: count() })
    .from(emailCodes)
    .where(
      and(
        eq(emailCodes.tenant, tenant),
        sql`lower(${emailCodes.email}) = ${email}`,
        gt(emailCodes.createdAt, sql`now() - interval '1 hour'`)
      )
    )
  if (recent >= MAX_PER_HOUR) {
    throw tooMany('Too many sign-in emails to that address. Try again in an hour.', 3600)
  }

  const token = randomBytes(32).toString('base64url')
  const code = String(randomInt(0, 1_000_000)).padStart(6, '0')
  const expiresAt = new Date(Date.now() + TTL_MINUTES * 60 * 1000)

  await database.transaction(async (tx) => {
    // Only the newest email for a sign-in works.
    await tx
      .update(emailCodes)
      .set({ consumedAt: sql`now()` })
      .where(
        and(eq(emailCodes.tenant, tenant), eq(emailCodes.interactionUid, interactionUid), isNull(emailCodes.consumedAt))
      )
    await tx.insert(emailCodes).values({
      tenant,
      id: sha256(token),
      email,
      interactionUid,
      codeHash: codeHash(interactionUid, code),
      expiresAt,
    })
  })

  // The page reads the token and proves it through the API, so the link does
  // nothing when merely fetched.
  const link = `${site.issuer}${localePath(locale, `/interaction/${interactionUid}`)}?token=${token}`
  const named = siteIn(site, locale)
  await sendEmail(named, await signInEmail(named, { to: email, code, link, token, minutes: TTL_MINUTES, locale }))

  return { expiresAt, resendAfter: new Date(Date.now() + RESEND_SECONDS * 1000) }
}

export const pendingEmailChallenge = async (
  database: Database,
  tenant: string,
  interactionUid: string
): Promise<{ email: string; expiresAt: Date; resendAfter: Date } | undefined> => {
  const [row] = await database
    .select({ email: emailCodes.email, expiresAt: emailCodes.expiresAt, createdAt: emailCodes.createdAt })
    .from(emailCodes)
    .where(
      and(
        eq(emailCodes.tenant, tenant),
        eq(emailCodes.interactionUid, interactionUid),
        isNull(emailCodes.consumedAt),
        gt(emailCodes.expiresAt, sql`now()`)
      )
    )
    .orderBy(desc(emailCodes.createdAt))
    .limit(1)
  return row && { email: row.email, expiresAt: row.expiresAt, resendAfter: new Date(row.createdAt.getTime() + RESEND_SECONDS * 1000) }
}

const expired = () =>
  new ApiError(410, 'Expired', 'That sign-in email has expired or was already used. Send a new one.')

/** Mark it used, unless something else got there first. */
const consume = async (database: Database, tenant: string, id: string): Promise<string> => {
  const [row] = await database
    .update(emailCodes)
    .set({ consumedAt: sql`now()` })
    .where(and(eq(emailCodes.tenant, tenant), eq(emailCodes.id, id), isNull(emailCodes.consumedAt)))
    .returning({ email: emailCodes.email })
  if (!row) throw expired()
  return row.email
}

/** The email address the code was sent to, once it is right. */
export const verifyEmailCode = async (
  database: Database,
  tenant: string,
  interactionUid: string,
  code: string
): Promise<string> => {
  const [row] = await database
    .update(emailCodes)
    .set({ attempts: sql`${emailCodes.attempts} + 1` })
    .where(
      and(
        eq(emailCodes.tenant, tenant),
        eq(
          emailCodes.id,
          database
            .select({ id: emailCodes.id })
            .from(emailCodes)
            .where(
              and(
                eq(emailCodes.tenant, tenant),
                eq(emailCodes.interactionUid, interactionUid),
                isNull(emailCodes.consumedAt),
                gt(emailCodes.expiresAt, sql`now()`)
              )
            )
            .orderBy(desc(emailCodes.createdAt))
            .limit(1)
        )
      )
    )
    .returning()
  if (!row) throw expired()

  if (row.attempts > MAX_ATTEMPTS) {
    await consume(database, tenant, row.id).catch(() => undefined)
    throw new ApiError(429, 'TooManyRequests', 'Too many wrong codes. Send a new email.')
  }

  const matches = timingSafeEqual(
    Buffer.from(row.codeHash, 'hex'),
    Buffer.from(codeHash(interactionUid, code), 'hex')
  )
  if (!matches) {
    const left = MAX_ATTEMPTS - row.attempts
    throw new ApiError(422, 'Invalid', left > 0 ? `That code is not right. ${left} tries left.` : 'That code is not right.', {
      causes: [{ field: 'spec.code', reason: 'FieldValueInvalid', message: 'That code is not right.' }],
    })
  }
  return consume(database, tenant, row.id)
}

/** The email address the link was sent to, when this is the sign-in it was for. */
export const verifyEmailLink = async (
  database: Database,
  tenant: string,
  interactionUid: string,
  token: string
): Promise<string> => {
  const [row] = await database
    .select({ id: emailCodes.id, interactionUid: emailCodes.interactionUid })
    .from(emailCodes)
    .where(and(eq(emailCodes.tenant, tenant), eq(emailCodes.id, sha256(token)), gt(emailCodes.expiresAt, sql`now()`)))
  if (!row) throw expired()
  if (row.interactionUid !== interactionUid) {
    throw new ApiError(403, 'Forbidden', 'That link is for a different sign-in.')
  }
  return consume(database, tenant, row.id)
}

const VERIFY_DAYS = 7

/** Whether an account's address was ever asked to be proven, so nobody is asked twice unasked. */
export const verificationSent = async (
  database: Database,
  tenant: string,
  accountId: string
): Promise<boolean> => {
  const [{ sent }] = await database
    .select({ sent: count() })
    .from(emailVerifications)
    .where(and(eq(emailVerifications.tenant, tenant), eq(emailVerifications.accountId, accountId)))
  return sent > 0
}

/** Postgres's, however deep the driver wrapped it. */
const isTaken = (error: unknown): boolean =>
  error instanceof Error && ((error as { code?: string }).code === '23505' || isTaken(error.cause))

const taken = () =>
  new ApiError(409, 'AlreadyExists', 'Another account uses that address. Sign in to it instead.', {
    causes: [{ field: 'spec.email', reason: 'FieldValueDuplicate', message: 'Another account uses that address.' }],
  })

/**
 * Email someone a link that proves the address their account was made with,
 * or another they say it should have been, which the account then has.
 * They can open it whenever, so it lasts days, and it works only for someone
 * signed in to that account: whoever the address belongs to might open it
 * without having made the account, and must not prove it for whoever did.
 *
 * The limits are the address's, so nobody is flooded, and the account's, so
 * nobody floods others by naming a new address each time. They are checked
 * before anything changes, with the account held: two requests at once would
 * otherwise each find room for one more.
 */
export const startEmailVerification = async (
  database: Database,
  site: Site,
  accountId: string,
  { email, locale }: { email?: string; locale?: LanguageTag } = {}
): Promise<{ email: string; expiresAt: Date; resendAfter: Date }> => {
  const { tenant } = site
  const token = randomBytes(32).toString('base64url')
  const expiresAt = new Date(Date.now() + VERIFY_DAYS * 24 * 60 * 60 * 1000)

  const to = await database
    .transaction(async (tx) => {
      const [account] = await tx
        .select()
        .from(accounts)
        .where(and(eq(accounts.tenant, tenant), eq(accounts.id, accountId)))
        .for('update')
      if (!account || !sameHolder(tenant, accountId, account.passedOnAt)) throw new ApiError(410, 'Gone', 'That account no longer exists.')
      if (account.emailVerified) throw new ApiError(409, 'Conflict', 'Your email address is verified already.')
      const address = email ?? account.email

      const recent = await tx
        .select({
          createdAt: emailVerifications.createdAt,
          toAddress: sql<boolean>`lower(${emailVerifications.email}) = lower(${address})`,
          fromAccount: sql<boolean>`${emailVerifications.accountId} = ${accountId}`,
        })
        .from(emailVerifications)
        .where(
          and(
            eq(emailVerifications.tenant, tenant),
            or(sql`lower(${emailVerifications.email}) = lower(${address})`, eq(emailVerifications.accountId, accountId)),
            gt(emailVerifications.createdAt, sql`now() - interval '1 hour'`)
          )
        )
        .orderBy(desc(emailVerifications.createdAt))
      if (recent.length > 0) {
        const wait = RESEND_SECONDS - Math.floor((Date.now() - recent[0].createdAt.getTime()) / 1000)
        if (wait > 0) throw tooMany(`Wait ${wait} seconds before sending another email.`, wait)
      }
      for (const counted of ['toAddress', 'fromAccount'] as const) {
        if (recent.filter((sent) => sent[counted]).length >= MAX_PER_HOUR) {
          throw tooMany('Too many emails. Try again in an hour.', 3600)
        }
      }

      if (address !== account.email && !(await changeUnverifiedEmail(tx, tenant, accountId, address))) throw taken()
      await tx.insert(emailVerifications).values({ tenant, id: sha256(token), accountId, email: address, expiresAt })
      return address
    })
    .catch((error: unknown) => {
      // Two accounts taking the same address at once: one of them has it.
      throw isTaken(error) ? taken() : error
    })

  // As with signing in, the page proves the token, so fetching it does nothing.
  const link = `${site.issuer}${localePath(locale, '/verify-email')}?token=${token}`
  const named = siteIn(site, locale)
  await sendEmail(named, await verificationEmail(named, { to, link, token, days: VERIFY_DAYS, locale }))
  return { email: to, expiresAt, resendAfter: new Date(Date.now() + RESEND_SECONDS * 1000) }
}

/** The account of the person signed in to it, its address proven by the link sent there. */
export const finishEmailVerification = async (
  database: Database,
  tenant: string,
  accountId: string,
  token: string
): Promise<Account> => {
  const gone = () =>
    new ApiError(410, 'Expired', 'That link has expired or was already used. Send a new one from your account.')
  const [row] = await database
    .select()
    .from(emailVerifications)
    .where(
      and(
        eq(emailVerifications.tenant, tenant),
        eq(emailVerifications.id, sha256(token)),
        gt(emailVerifications.expiresAt, sql`now()`)
      )
    )
  if (!row) throw gone()
  if (row.accountId !== accountId) {
    throw new ApiError(403, 'Forbidden', 'That link is for a different account.')
  }
  const account = await verifyEmail(database, tenant, accountId, row.email)
  if (!account) throw gone()
  // Proven: none of the others sent has anything left to do.
  await database
    .delete(emailVerifications)
    .where(and(eq(emailVerifications.tenant, tenant), eq(emailVerifications.accountId, accountId)))
  return account
}
