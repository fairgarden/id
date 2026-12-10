import nodemailer, { type Transporter } from 'nodemailer'
import { Resend } from 'resend'
import { getConfig } from './config.ts'
import { db } from './db.ts'
import { mockMessages } from './schema.ts'
import { emailFor, type Site } from './site.ts'

/**
 * Sending email: over SMTP when `FG_ID_SMTP_URL` is set, through Resend's API
 * when its Vercel integration has set `RESEND_API_KEY`, and otherwise, on a
 * local host, into the mock mailbox — a table the dev mailbox page reads, so
 * a sign-in can be finished without a mail server. The link is logged too.
 *
 * On a public host with neither, nothing is sent, because anyone who could
 * read the mock mailbox could sign in as anyone. `FG_ID_MOCK_EMAIL=true`
 * overrides that for a demo. Each site sends from its own domain, unless the
 * deployment names one sender for all, and its mock mail is its own.
 */

export interface Message {
  to: string
  subject: string
  text: string
  html: string
}

export class EmailNotConfigured extends Error {
  constructor() {
    super('Email is not configured: set FG_ID_SMTP_URL, or connect Resend, which sets RESEND_API_KEY')
    this.name = 'EmailNotConfigured'
  }
}

let transporter: Transporter | undefined
let resend: Resend | undefined

export const sendEmail = async (site: Site, message: Message): Promise<void> => {
  const { email } = getConfig()
  const { from, mock } = emailFor(site)

  if (email.smtpUrl) {
    transporter ??= nodemailer.createTransport(email.smtpUrl)
    await transporter.sendMail({ from, ...message })
    return
  }

  if (email.resendApiKey) {
    resend ??= new Resend(email.resendApiKey)
    // It answers a refusal rather than throwing one.
    const { error } = await resend.emails.send({ from, ...message })
    if (error) throw new Error(`Resend did not send the email: ${error.message}`)
    return
  }

  if (!mock) throw new EmailNotConfigured()
  const database = await db()
  await database.insert(mockMessages).values({ tenant: site.tenant, ...message })
  const link = /https?:\/\/\S+/.exec(message.text)?.[0]
  console.info(`[id] mock email to ${message.to}: ${message.subject}${link ? `\n     ${link}` : ''}`)
}

const escape = (value: string): string =>
  value.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`)

/** The sign-in email: a code to type, and a link for the same browser. */
export const signInEmail = (
  site: Pick<Site, 'name'>,
  {
    to,
    code,
    link,
    minutes,
  }: {
    to: string
    code: string
    link: string
    minutes: number
  }
): Message => {
  const brand = { name: site.name }
  const name = escape(brand.name)
  return {
    to,
    subject: `${code} is your ${brand.name} sign-in code`,
    text: [
      `Your ${brand.name} sign-in code is ${code}.`,
      '',
      'Or open this link in the browser where you started signing in:',
      link,
      '',
      `Both expire in ${minutes} minutes. If you did not try to sign in, you can ignore this email.`,
    ].join('\n'),
    html: `<!doctype html>
<html>
  <body style="font-family: system-ui, sans-serif; line-height: 1.5; color: #1a1a1a; max-width: 32rem; margin: 0 auto; padding: 2rem 1rem;">
    <p style="margin: 0 0 1rem;">Your ${name} sign-in code is</p>
    <p style="font-size: 2rem; font-weight: 700; letter-spacing: 0.3em; margin: 0 0 1.5rem;">${escape(code)}</p>
    <p style="margin: 0 0 1rem;">Or sign in with this link, in the browser where you started:</p>
    <p style="margin: 0 0 1.5rem;"><a href="${escape(link)}" style="display: inline-block; padding: 0.75rem 1.25rem; background: #1f6f43; color: #fff; text-decoration: none; border-radius: 0.5rem;">Sign in to ${name}</a></p>
    <p style="color: #555; font-size: 0.875rem; margin: 0;">Both expire in ${minutes} minutes. If you did not try to sign in, you can ignore this email.</p>
  </body>
</html>`,
  }
}
