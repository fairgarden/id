import nodemailer, { type Transporter } from 'nodemailer'
import { Resend } from 'resend'
import { Locale as LocaleDetails } from '@fairgarden/id/app/_locales'
import { LocaleApi } from '@fairgarden/id/app/api/_locales'
import { DEFAULT_LANGUAGE, languageOf, type LanguageTag } from '@fairgarden/id/lib/languages'
import { getConfig } from './config.ts'
import { db } from './db.ts'
import { mockMessages, type AskedDetail, type DetailAct } from './schema.ts'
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

const INK = 'margin: 0 0 1rem;'
const SMALL = 'color: #555; font-size: 0.875rem; margin: 0;'

/** An email's HTML, in the direction its language is read. */
const page = (locale: LanguageTag, parts: string[]): string => `<!doctype html>
<html lang="${locale}" dir="${languageOf(locale)!.direction}">
  <body style="font-family: system-ui, sans-serif; line-height: 1.5; color: #1a1a1a; max-width: 32rem; margin: 0 auto; padding: 2rem 1rem;">
${parts.map((part) => `    ${part}`).join('\n')}
  </body>
</html>`

const button = (link: string, label: string): string =>
  `<p style="margin: 0 0 1.5rem;"><a href="${escape(link)}" style="display: inline-block; padding: 0.75rem 1.25rem; background: #1f6f43; color: #fff; text-decoration: none; border-radius: 0.5rem;">${escape(label)}</a></p>`

/** The sign-in email: a code to type, and a link for the same browser. */
export const signInEmail = async (
  site: Pick<Site, 'name'>,
  {
    to,
    code,
    link,
    minutes,
    locale = DEFAULT_LANGUAGE,
  }: { to: string; code: string; link: string; minutes: number; locale?: LanguageTag }
): Promise<Message> => {
  const { name } = site
  const [subject, intro, note, label, ignore] = await Promise.all([
    LocaleApi.SignInSubject.text({ code, name }, { locale }),
    LocaleApi.SignInCode.text({ name }, { locale }),
    LocaleApi.SignInLinkNote.text(undefined, { locale }),
    LocaleApi.SignInLink.text({ name }, { locale }),
    LocaleApi.SignInIgnore.text({ minutes }, { locale }),
  ])
  return {
    to,
    subject,
    text: [intro, code, '', note, link, '', ignore].join('\n'),
    html: page(locale, [
      `<p style="${INK}">${escape(intro)}</p>`,
      // Read left to right in any language, or its digits are typed backwards.
      `<p dir="ltr" style="font-size: 2rem; font-weight: 700; letter-spacing: 0.3em; margin: 0 0 1.5rem;">${escape(code)}</p>`,
      `<p style="${INK}">${escape(note)}</p>`,
      button(link, label),
      `<p style="${SMALL}">${escape(ignore)}</p>`,
    ]),
  }
}

/** Asks a new person to prove their address, once they are done setting up. */
export const verificationEmail = async (
  site: Pick<Site, 'name'>,
  { to, link, days, locale = DEFAULT_LANGUAGE }: { to: string; link: string; days: number; locale?: LanguageTag }
): Promise<Message> => {
  const { name } = site
  const [subject, intro, why, label, ignore] = await Promise.all([
    LocaleApi.VerifySubject.text({ name }, { locale }),
    LocaleApi.VerifyIntro.text({ name }, { locale }),
    LocaleApi.VerifyWhy.text(undefined, { locale }),
    LocaleApi.VerifyLink.text(undefined, { locale }),
    LocaleApi.VerifyIgnore.text({ days }, { locale }),
  ])
  return {
    to,
    subject,
    text: [intro, '', why, '', label, link, '', ignore].join('\n'),
    html: page(locale, [
      `<p style="${INK}">${escape(intro)}</p>`,
      `<p style="${INK}">${escape(why)}</p>`,
      button(link, label),
      `<p style="${SMALL}">${escape(ignore)}</p>`,
    ]),
  }
}

/** Tells somebody on the organization's list of members that they can come in: the service that keeps it says whom, and where to. */
export const invitationEmail = async (
  site: Pick<Site, 'name'>,
  { to, link, locale = DEFAULT_LANGUAGE }: { to: string; link: string; locale?: LanguageTag }
): Promise<Message> => {
  const { name } = site
  const [subject, intro, how, label, ignore] = await Promise.all([
    LocaleApi.InviteSubject.text({ name }, { locale }),
    LocaleApi.InviteIntro.text({ name }, { locale }),
    LocaleApi.InviteHow.text(undefined, { locale }),
    LocaleApi.InviteLink.text(undefined, { locale }),
    LocaleApi.InviteIgnore.text(undefined, { locale }),
  ])
  return {
    to,
    subject,
    text: [intro, '', how, '', label, link, '', ignore].join('\n'),
    html: page(locale, [
      `<p style="${INK}">${escape(intro)}</p>`,
      `<p style="${INK}">${escape(how)}</p>`,
      button(link, label),
      `<p style="${SMALL}">${escape(ignore)}</p>`,
    ]),
  }
}

const DETAIL_NAMES = {
  legal_name: LocaleDetails.DetailLegalName,
  preferred_name: LocaleDetails.DetailPreferredName,
  mailing_address: LocaleDetails.DetailMailingAddress,
  residential_address: LocaleDetails.DetailResidentialAddress,
  username: LocaleDetails.DetailUsername,
} as const satisfies Record<AskedDetail, unknown>

const DETAIL_ACTS = {
  verified: LocaleDetails.DetailVerified,
  corrected: LocaleDetails.DetailCorrected,
  accepted: LocaleDetails.DetailAccepted,
  turned_down: LocaleApi.DetailTurnedDown,
  refused: LocaleApi.DetailRefused,
  locked: LocaleDetails.DetailLocked,
  unlocked: LocaleDetails.DetailUnlocked,
  given: LocaleApi.UsernameFound,
} as const satisfies Record<DetailAct, unknown>

/**
 * Tells somebody what was done to one of their details by somebody else: which
 * one and what, and neither what it reads nor why it was turned down, which
 * could say so. Those they read in their account.
 */
export const detailEmail = async (
  site: Pick<Site, 'name'>,
  { to, link, detail, acts, locale = DEFAULT_LANGUAGE }: { to: string; link: string; detail: AskedDetail; acts: DetailAct[]; locale?: LanguageTag }
): Promise<Message> => {
  const { name } = site
  const which = await DETAIL_NAMES[detail].text(undefined, { locale })
  const [subject, intro, label, surprised, ...said] = await Promise.all([
    LocaleApi.DetailSubject.text({ name, detail: which }, { locale }),
    LocaleApi.DetailIntro.text({ name }, { locale }),
    LocaleApi.DetailLink.text(undefined, { locale }),
    LocaleApi.DetailSurprised.text({ name }, { locale }),
    // Nobody verifies a username, so that one was turned down is said in words of its own.
    ...acts.map((act) => (detail === 'username' && act === 'turned_down' ? LocaleApi.UsernameTurnedDown : DETAIL_ACTS[act]).text(undefined, { locale })),
  ])
  return {
    to,
    subject,
    text: [intro, '', which, ...said, '', label, link, '', surprised].join('\n'),
    html: page(locale, [
      `<p style="${INK}">${escape(intro)}</p>`,
      `<p style="${INK}"><strong>${escape(which)}</strong><br>${said.map(escape).join('<br>')}</p>`,
      button(link, label),
      `<p style="${SMALL}">${escape(surprised)}</p>`,
    ]),
  }
}
