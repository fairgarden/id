import nodemailer, { type Transporter } from 'nodemailer'
import { Resend } from 'resend'
import { getConfig } from './config.ts'
import { db } from './db.ts'
import { deliver } from './delivering.ts'
import { mockMessages } from './schema.ts'
import { emailFor, type Site } from './site.ts'

/**
 * Sending email: through the service that delivers for all of them, where a
 * site has one (`delivering.ts`). Without it, this service does it: over SMTP
 * when `FG_ID_SMTP_URL` is set, through Resend's API when its Vercel
 * integration has set `RESEND_API_KEY`, and otherwise, on a local host, into
 * the mock mailbox — a table the dev mailbox page reads, so a sign-in can be
 * finished without a mail server. The link is logged too.
 *
 * On a public host with none of them, nothing is sent, because anyone who
 * could read the mock mailbox could sign in as anyone. `FG_ID_MOCK_EMAIL=true`
 * overrides that for a demo. Each site sends from its own domain, unless the
 * deployment names one sender for all, and its mock mail is its own.
 *
 * What each email says is in `emails.tsx`.
 */

export interface Message {
  to: string
  subject: string
  text: string
  html: string
  /** Whose it is, where it is somebody's with an account whose address is proven. */
  account?: string
  /** What in it lets somebody in, as it is written there: a code, or what is in a link. */
  secrets?: string[]
  /** When it is of no more use. */
  expiresAt?: Date
}

export class EmailNotConfigured extends Error {
  constructor() {
    super('Email is not configured: set FG_ID_DELIVERY_URL or FG_ID_SMTP_URL, or connect Resend, which sets RESEND_API_KEY')
    this.name = 'EmailNotConfigured'
  }
}

let transporter: Transporter | undefined
let resend: Resend | undefined

export const sendEmail = async (site: Site, email: Message): Promise<void> => {
  const { smtpUrl, resendApiKey } = getConfig().email
  const { through, from, mock } = emailFor(site)
  if (through) return deliver(site, through, email)
  const { to, subject, text, html } = email
  const message = { to, subject, text, html }

  if (smtpUrl) {
    transporter ??= nodemailer.createTransport(smtpUrl)
    await transporter.sendMail({ from, ...message })
    return
  }

  if (resendApiKey) {
    resend ??= new Resend(resendApiKey)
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
