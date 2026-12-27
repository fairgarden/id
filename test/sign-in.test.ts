import { and, desc, eq, sql } from 'drizzle-orm'
import { describe, expect, it } from 'vitest'
import { db } from '@fairgarden/id/lib/server/db'
import { emailCodes, mockMessages } from '@fairgarden/id/lib/server/schema'
import {
  pendingEmailChallenge,
  startEmailChallenge,
  verifyEmailCode,
  verifyEmailLink,
} from '@fairgarden/id/lib/server/sign-in'
import { useDatabase } from './helpers/database'
import { OTHER_SITE, SITE } from './helpers/site'

/** The code and token from the last mock email to this address. */
const lastEmail = async (to: string, tenant = SITE.tenant) => {
  const [message] = await (await db())
    .select()
    .from(mockMessages)
    .where(and(eq(mockMessages.tenant, tenant), eq(mockMessages.to, to)))
    .orderBy(desc(mockMessages.id))
    .limit(1)
  return {
    code: /(\d{6})/.exec(message.subject)?.[1] ?? '',
    token: new URL(/https?:\/\/\S+/.exec(message.text)![0]).searchParams.get('token')!,
    text: message.text,
  }
}

let n = 0
const fresh = () => {
  n += 1
  return { uid: `interaction-${n}-${Date.now()}`, email: `person${n}@example.com` }
}

describe('signing in by email', () => {
  useDatabase()

  it('sends a code and a link to the sign-in that asked', async () => {
    const { uid, email } = fresh()
    const { expiresAt, resendAfter } = await startEmailChallenge(await db(), SITE, uid, email)
    expect(expiresAt.getTime() - Date.now()).toBeGreaterThan(14 * 60 * 1000)
    expect(resendAfter.getTime()).toBeGreaterThan(Date.now())

    const { code, token, text } = await lastEmail(email)
    expect(code).toMatch(/^\d{6}$/)
    expect(text).toContain(`/interaction/${uid}?token=`)
    expect(token.length).toBeGreaterThan(20)
    expect(await pendingEmailChallenge(await db(), SITE.tenant, uid)).toMatchObject({ email })
  })

  it('accepts the right code once', async () => {
    const { uid, email } = fresh()
    await startEmailChallenge(await db(), SITE, uid, email)
    const { code } = await lastEmail(email)
    expect(await verifyEmailCode(await db(), SITE.tenant, uid, code)).toBe(email)
    await expect(verifyEmailCode(await db(), SITE.tenant, uid, code)).rejects.toMatchObject({ code: 410 })
  })

  it('counts wrong guesses, and gives up after five', async () => {
    const { uid, email } = fresh()
    await startEmailChallenge(await db(), SITE, uid, email)
    const { code } = await lastEmail(email)
    const wrong = code === '000000' ? '111111' : '000000'

    await expect(verifyEmailCode(await db(), SITE.tenant, uid, wrong)).rejects.toMatchObject({
      code: 422,
      message: expect.stringContaining('4 tries left'),
    })
    for (let i = 0; i < 4; i++) await verifyEmailCode(await db(), SITE.tenant, uid, wrong).catch(() => undefined)
    await expect(verifyEmailCode(await db(), SITE.tenant, uid, code)).rejects.toMatchObject({ code: 429 })
  })

  it('only takes a code for the sign-in it was sent to', async () => {
    const one = fresh()
    const other = fresh()
    await startEmailChallenge(await db(), SITE, one.uid, one.email)
    const { code } = await lastEmail(one.email)
    await expect(verifyEmailCode(await db(), SITE.tenant, other.uid, code)).rejects.toMatchObject({ code: 410 })
  })

  it('binds the link to its sign-in, and uses it up', async () => {
    const { uid, email } = fresh()
    await startEmailChallenge(await db(), SITE, uid, email)
    const { token } = await lastEmail(email)
    await expect(verifyEmailLink(await db(), SITE.tenant, 'someone-elses', token)).rejects.toMatchObject({ code: 403 })
    expect(await verifyEmailLink(await db(), SITE.tenant, uid, token)).toBe(email)
    await expect(verifyEmailLink(await db(), SITE.tenant, uid, token)).rejects.toMatchObject({ code: 410 })
  })

  it('makes people wait before sending again, and only the newest email works', async () => {
    const { uid, email } = fresh()
    await startEmailChallenge(await db(), SITE, uid, email)
    const first = await lastEmail(email)
    await expect(startEmailChallenge(await db(), SITE, uid, email)).rejects.toMatchObject({
      code: 429,
      details: { retryAfterSeconds: expect.any(Number) },
    })
    // Whoever opens the sign-in again is told when they can.
    const { resendAfter } = (await pendingEmailChallenge(await db(), SITE.tenant, uid))!
    expect(resendAfter.getTime() - Date.now()).toBeGreaterThan(20_000)
    expect(resendAfter.getTime() - Date.now()).toBeLessThanOrEqual(30_000)

    // Pretend the wait is over.
    await (await db())
      .update(emailCodes)
      .set({ createdAt: sql`now() - interval '1 minute'` })
      .where(and(eq(emailCodes.tenant, SITE.tenant), eq(emailCodes.interactionUid, uid)))
    await startEmailChallenge(await db(), SITE, uid, email)
    const second = await lastEmail(email)
    expect(second.code === first.code && second.token === first.token).toBe(false)
    await expect(verifyEmailLink(await db(), SITE.tenant, uid, first.token)).rejects.toMatchObject({ code: 410 })
    expect(await verifyEmailLink(await db(), SITE.tenant, uid, second.token)).toBe(email)
  })

  it("never takes a code or a link on another tenant's site, nor shows it there", async () => {
    const { uid, email } = fresh()
    await startEmailChallenge(await db(), SITE, uid, email)
    const { code, token, text } = await lastEmail(email)
    expect(text).toContain('http://localhost:3010/interaction/')
    // The same sign-in, asked for on the other site: nothing there.
    expect(await pendingEmailChallenge(await db(), OTHER_SITE.tenant, uid)).toBeUndefined()
    await expect(verifyEmailCode(await db(), OTHER_SITE.tenant, uid, code)).rejects.toMatchObject({ code: 410 })
    await expect(verifyEmailLink(await db(), OTHER_SITE.tenant, uid, token)).rejects.toMatchObject({ code: 410 })
    // Nor did anything reach its mailbox.
    await expect(lastEmail(email, OTHER_SITE.tenant)).rejects.toThrow()
    // Still good where it was sent.
    expect(await verifyEmailCode(await db(), SITE.tenant, uid, code)).toBe(email)
  })

  it('limits how often an address is emailed per site, not across them', async () => {
    const email = `limited-${Date.now()}@example.com`
    for (let i = 0; i < 5; i++) await startEmailChallenge(await db(), SITE, `limit-${i}-${Date.now()}`, email)
    await expect(startEmailChallenge(await db(), SITE, `limit-6-${Date.now()}`, email)).rejects.toMatchObject({
      code: 429,
    })
    await expect(startEmailChallenge(await db(), OTHER_SITE, `limit-7-${Date.now()}`, email)).resolves.toBeTruthy()
  })
})
