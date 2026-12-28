import type { ReactElement } from 'react'
import { render } from 'react-email'
import { plainTextOptions } from '@fairgarden/design/email/email'
import { Locale as LocaleDetails } from '@fairgarden/id/app/_locales'
import { LocaleApi } from '@fairgarden/id/app/api/_locales'
import { Notice } from '@fairgarden/id/emails/Notice'
import { SignIn } from '@fairgarden/id/emails/SignIn'
import { DEFAULT_LANGUAGE, type LanguageTag } from '@fairgarden/id/lib/languages'
import type { Message } from './email.ts'
import type { AskedDetail, DetailAct } from './schema.ts'
import type { Site } from './site.ts'

/**
 * What each email this service sends says, in the language of whoever gets it.
 * How it looks is in `emails/`, made of the design system's email components.
 */

type From = Pick<Site, 'name' | 'base'>

/** Both versions of an email. The plain one begins with what the drawn one does, not with the line for an inbox. */
const drawn = async (draw: (preview?: string) => ReactElement, preview: string): Promise<Pick<Message, 'html' | 'text'>> => ({
  html: await render(draw(preview)),
  text: await render(draw(), { plainText: true, htmlToTextOptions: plainTextOptions }),
})

const siteOf = ({ name, base }: From) => ({ name, url: base })

/** The sign-in email: a code to type, and a link for the same browser. `token` is what of the link lets somebody in. */
export const signInEmail = async (
  site: From,
  { to, code, link, token, minutes, locale = DEFAULT_LANGUAGE }: { to: string; code: string; link: string; token: string; minutes: number; locale?: LanguageTag }
): Promise<Message> => {
  const { name } = site
  const [subject, heading, note, label, ignore] = await Promise.all([
    LocaleApi.SignInSubject.text({ code, name }, { locale }),
    LocaleApi.SignInCode.text({ name }, { locale }),
    LocaleApi.SignInLinkNote.text(undefined, { locale }),
    LocaleApi.SignInLink.text({ name }, { locale }),
    LocaleApi.SignInIgnore.text({ minutes }, { locale }),
  ])
  const words = { site: siteOf(site), locale, heading, code, note, link: { url: link, label }, ignore }
  return {
    to,
    subject,
    ...(await drawn((preview) => <SignIn {...words} preview={preview} />, ignore)),
    secrets: [code, token],
    expiresAt: new Date(Date.now() + minutes * 60_000),
  }
}

/** Asks a new person to prove their address, once they are done setting up. */
export const verificationEmail = async (
  site: From,
  { to, link, token, days, locale = DEFAULT_LANGUAGE }: { to: string; link: string; token: string; days: number; locale?: LanguageTag }
): Promise<Message> => {
  const { name } = site
  const [subject, intro, why, label, ignore] = await Promise.all([
    LocaleApi.VerifySubject.text({ name }, { locale }),
    LocaleApi.VerifyIntro.text({ name }, { locale }),
    LocaleApi.VerifyWhy.text(undefined, { locale }),
    LocaleApi.VerifyLink.text(undefined, { locale }),
    LocaleApi.VerifyIgnore.text({ days }, { locale }),
  ])
  const words = { site: siteOf(site), locale, heading: subject, paragraphs: [intro, why], link: { url: link, label }, ignore }
  return {
    to,
    subject,
    ...(await drawn((preview) => <Notice {...words} preview={preview} />, intro)),
    secrets: [token],
    expiresAt: new Date(Date.now() + days * 24 * 60 * 60_000),
  }
}

/** Tells somebody on the organization's list of members that they can come in: the service that keeps it says whom, and where to. */
export const invitationEmail = async (site: From, { to, link, locale = DEFAULT_LANGUAGE }: { to: string; link: string; locale?: LanguageTag }): Promise<Message> => {
  const { name } = site
  const [subject, intro, how, label, ignore] = await Promise.all([
    LocaleApi.InviteSubject.text({ name }, { locale }),
    LocaleApi.InviteIntro.text({ name }, { locale }),
    LocaleApi.InviteHow.text(undefined, { locale }),
    LocaleApi.InviteLink.text(undefined, { locale }),
    LocaleApi.InviteIgnore.text(undefined, { locale }),
  ])
  const words = { site: siteOf(site), locale, heading: subject, paragraphs: [intro, how], link: { url: link, label }, ignore }
  return { to, subject, ...(await drawn((preview) => <Notice {...words} preview={preview} />, intro)) }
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
  site: From,
  { to, account, link, detail, acts, locale = DEFAULT_LANGUAGE }: { to: string; account?: string; link: string; detail: AskedDetail; acts: DetailAct[]; locale?: LanguageTag }
): Promise<Message> => {
  const { name } = site
  const what = await DETAIL_NAMES[detail].text(undefined, { locale })
  const [subject, intro, label, surprised, ...said] = await Promise.all([
    LocaleApi.DetailSubject.text({ name, detail: what }, { locale }),
    LocaleApi.DetailIntro.text({ name }, { locale }),
    LocaleApi.DetailLink.text(undefined, { locale }),
    LocaleApi.DetailSurprised.text({ name }, { locale }),
    // Nobody verifies a username, so that one was turned down is said in words of its own.
    ...acts.map((act) => (detail === 'username' && act === 'turned_down' ? LocaleApi.UsernameTurnedDown : DETAIL_ACTS[act]).text(undefined, { locale })),
  ])
  const words = { site: siteOf(site), locale, heading: subject, paragraphs: [intro], about: { what, said }, link: { url: link, label }, ignore: surprised }
  return { to, ...(account ? { account } : {}), subject, ...(await drawn((preview) => <Notice {...words} preview={preview} />, said.join(' '))) }
}
