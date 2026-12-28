import { and, desc, eq, sql } from 'drizzle-orm'
import { describe, expect, it } from 'vitest'
import { changeUnverifiedEmail, createAccount, findAccount, proveEmail } from '@fairgarden/id/lib/server/accounts'
import { db } from '@fairgarden/id/lib/server/db'
import { emailVerifications, mockMessages } from '@fairgarden/id/lib/server/schema'
import {
  finishEmailVerification,
  startEmailChallenge,
  startEmailVerification,
  verificationSent,
} from '@fairgarden/id/lib/server/sign-in'
import { useDatabase } from './helpers/database'
import { interleave } from './helpers/interleave'
import { SITE } from './helpers/site'

/** The last mock email to an address, and what is in it. */
const lastEmail = async (to: string) => {
  const [message] = await (await db())
    .select()
    .from(mockMessages)
    .where(and(eq(mockMessages.tenant, SITE.tenant), eq(mockMessages.to, to)))
    .orderBy(desc(mockMessages.id))
    .limit(1)
  return {
    code: /(\d{6})/.exec(message.subject)?.[1],
    token: new URL(/https?:\/\/\S+/.exec(message.text)![0]).searchParams.get('token')!,
    text: message.text,
    html: message.html,
  }
}

let n = 0
const fresh = () => {
  n += 1
  return { uid: `new-${n}-${Date.now()}`, email: `new${n}@example.com` }
}

describe('emailing a new person', () => {
  useDatabase()

  it('writes in their language, right to left where it is, and links to its pages', async () => {
    const { uid, email } = fresh()
    await startEmailChallenge(await db(), SITE, uid, email, 'ar')
    const { code, html, text } = await lastEmail(email)
    expect(code).toMatch(/^\d{6}$/)
    expect(/<html [^>]*>/.exec(html)![0]).toBe('<html dir="rtl" lang="ar">')
    expect(html).not.toContain('sign-in code')
    expect(text).toContain(`/ar/interaction/${uid}?token=`)
  })
  /** Someone who signed up, and the link they were sent. */
  const signedUp = async () => {
    const { email } = fresh()
    const account = (await createAccount(await db(), SITE.tenant, { email }))!
    expect(await verificationSent(await db(), SITE.tenant, account.id)).toBe(false)
    await startEmailVerification(await db(), SITE, account.id)
    expect(await verificationSent(await db(), SITE.tenant, account.id)).toBe(true)
    return { account, email, ...(await lastEmail(email)) }
  }

  it('sends a link that works days later, once, for the account it was sent for', async () => {
    const { account, token, text } = await signedUp()
    expect(text).toContain(`/verify-email?token=`)
    const { tenant } = SITE
    expect(await finishEmailVerification(await db(), tenant, account.id, token)).toMatchObject({
      id: account.id,
      emailVerified: true,
    })
    await expect(finishEmailVerification(await db(), tenant, account.id, token)).rejects.toMatchObject({ code: 410 })
  })

  it('sends a link that does nothing for anyone signed in to another account', async () => {
    // The address belongs to someone who never made the account: opening the
    // link from their own must not prove it for whoever did.
    const { account, token } = await signedUp()
    const { account: owner } = await proveEmail(await db(), SITE.tenant, fresh().email)
    await expect(finishEmailVerification(await db(), SITE.tenant, owner.id, token)).rejects.toMatchObject({ code: 403 })
    expect(await findAccount(await db(), SITE.tenant, account.id)).toMatchObject({ emailVerified: false })
  })

  it('sends links that expire, and no more of them than of any other email', async () => {
    const { account, token } = await signedUp()
    await expect(startEmailVerification(await db(), SITE, account.id)).rejects.toMatchObject({ code: 429 })
    await (await db())
      .update(emailVerifications)
      .set({ expiresAt: sql`now() - interval '1 minute'` })
      .where(eq(emailVerifications.accountId, account.id))
    await expect(finishEmailVerification(await db(), SITE.tenant, account.id, token)).rejects.toMatchObject({ code: 410 })
  })

  /** Pretend every email so far was sent a while ago. */
  const later = async (accountId: string, ago: string) =>
    (await db())
      .update(emailVerifications)
      .set({ createdAt: sql`now() - ${ago}::interval` })
      .where(eq(emailVerifications.accountId, accountId))

  it('changes an address only when it can email the new one', async () => {
    const { account, email } = await signedUp()
    const other = fresh().email
    await later(account.id, '1 minute')
    expect(await startEmailVerification(await db(), SITE, account.id, { email: other })).toMatchObject({ email: other })
    // Back again at once: refused, so the account stays where the last link went.
    await expect(startEmailVerification(await db(), SITE, account.id, { email })).rejects.toMatchObject({ code: 429 })
    expect(await findAccount(await db(), SITE.tenant, account.id)).toMatchObject({ email: other, emailVerified: false })
  })

  it('does not let one account email address after address', async () => {
    const { account } = await signedUp()
    const next = async () => startEmailVerification(await db(), SITE, account.id, { email: fresh().email })
    // A new address does not start the wait afresh…
    await expect(next()).rejects.toMatchObject({ code: 429, details: { retryAfterSeconds: expect.any(Number) } })
    // …nor the hour's count: the first was sent when they signed up.
    for (let sent = 1; sent < 5; sent++) {
      await later(account.id, '1 minute')
      await next()
    }
    await later(account.id, '1 minute')
    await expect(next()).rejects.toMatchObject({ code: 429, details: { retryAfterSeconds: 3600 } })
  })

  it('refuses an address another account has, and any once one is proven', async () => {
    const { account, token } = await signedUp()
    const { account: owner } = await proveEmail(await db(), SITE.tenant, fresh().email)
    await later(account.id, '1 minute')
    await expect(startEmailVerification(await db(), SITE, account.id, { email: owner.email })).rejects.toMatchObject({
      code: 409,
      details: { causes: [{ field: 'spec.email' }] },
    })
    await finishEmailVerification(await db(), SITE.tenant, account.id, token)
    await expect(startEmailVerification(await db(), SITE, account.id)).rejects.toMatchObject({ code: 409 })
  })

  it('takes the link as expired when the address changes as it is being proven', async () => {
    const { account, token } = await signedUp()
    const racing = interleave(await db(), 'transaction', async () =>
      changeUnverifiedEmail(await db(), SITE.tenant, account.id, 'victim@example.com')
    )
    await expect(finishEmailVerification(racing, SITE.tenant, account.id, token)).rejects.toMatchObject({ code: 410 })
    expect(await findAccount(await db(), SITE.tenant, account.id)).toMatchObject({ emailVerified: false })
  })
})
