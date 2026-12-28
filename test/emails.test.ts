import { describe, expect, it } from 'vitest'
import { LANGUAGES } from '@fairgarden/id/lib/languages'
import type { Message } from '@fairgarden/id/lib/server/email'
import { detailEmail, invitationEmail, signInEmail, verificationEmail } from '@fairgarden/id/lib/server/emails'

/** What each email says and is made of, whoever sends it. */

const SITE = { name: 'Riverbend <Garden>', base: 'https://garden.test' }
const opens = (html: string) => /<html [^>]*>/.exec(html)![0]
const LINK = 'https://garden.test/somewhere?token=abc_-123'
const to = 'maya@example.com'

const EMAILS: Record<string, (locale?: 'en' | 'ar' | 'es') => Promise<Message>> = {
  signIn: (locale) => signInEmail(SITE, { to, code: '048213', link: LINK, token: 'abc_-123', minutes: 10, locale }),
  verification: (locale) => verificationEmail(SITE, { to, link: LINK, token: 'abc_-123', days: 7, locale }),
  invitation: (locale) => invitationEmail(SITE, { to, link: LINK, locale }),
  detail: (locale) => detailEmail(SITE, { to, link: LINK, detail: 'mailing_address', acts: ['corrected', 'verified'], locale }),
}

describe.each(Object.entries(EMAILS))('the %s email', (_name, write) => {
  it('has one heading, one button, the site’s name as text, and nothing to fetch but its typefaces', async () => {
    const { html } = await write()
    expect(html.match(/<h1\b/g)).toHaveLength(1)
    expect(opens(html)).toBe('<html dir="ltr" lang="en">')
    expect(html).toContain('Riverbend &lt;Garden&gt;')
    expect(html).not.toContain('<Garden>')
    expect(html).toContain(`href="${LINK}"`)
    expect(html).not.toMatch(/<(img|script|form)\b/)
    // Gmail cuts one off at 102 KB, and the link with it.
    expect(Buffer.byteLength(html)).toBeLessThan(96 * 1024)
  })

  it('says all of it in plain text as well, from its heading on', async () => {
    const { html, text } = await write()
    expect(text).toContain(LINK)
    expect(text).not.toMatch(/<\/|undefined|\[object/)
    const heading = /<h1\b[^>]*>([^]*?)<\/h1>/.exec(html)![1].replace(/<[^>]+>/g, '').replaceAll('&lt;', '<').replaceAll('&gt;', '>')
    expect(text.replace(/\s+/g, ' ')).toContain(heading)
    expect(text.match(new RegExp(LINK.replace(/[.?]/g, '\\$&'), 'g'))).toHaveLength(1)
  })

  it('is right to left in Arabic', async () => {
    const { html } = await write('ar')
    expect(opens(html)).toBe('<html dir="rtl" lang="ar">')
  })
})

describe('what an email says', () => {
  it('has the code to sign in with in its subject and by itself, and says what of it is a secret', async () => {
    const { subject, html, text, secrets, expiresAt } = await EMAILS.signIn()
    expect(subject).toContain('048213')
    expect(html).toMatch(/>048213</)
    expect(text).toMatch(/^048213$/m)
    expect(secrets).toEqual(['048213', 'abc_-123'])
    expect(expiresAt!.getTime()).toBeGreaterThan(Date.now())
  })

  it('is drawn in every language', async () => {
    const subjects = await Promise.all(LANGUAGES.map(async ({ locale }) => (await signInEmail(SITE, { to, code: '048213', link: LINK, token: 'x', minutes: 10, locale })).subject))
    expect(new Set(subjects).size).toBe(LANGUAGES.length)
  })

  it('names what was done to a detail, and not what it reads', async () => {
    const { text, secrets } = await EMAILS.detail()
    expect(text).toMatch(/mailing address/i)
    expect(text).toContain('Put right, and verified.')
    expect(secrets).toBeUndefined()
  })
})
