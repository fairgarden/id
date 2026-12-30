import type { ReactNode } from 'react'
import { cookies, headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { returnPageOf } from '@fairgarden/id/lib/pages'
import { isSignedIn } from '@fairgarden/id/lib/server/account-client'
import { AGAIN_COOKIE, whyIn, type NotSignedInWhy } from '@fairgarden/id/lib/server/account-flow'
import { addressOf, signInAddress, signInFirst } from '@fairgarden/id/lib/server/for-page'
import { requireSite } from '@fairgarden/id/lib/server/site'
import { titled } from '@fairgarden/id/lib/titled'
import { NotSignedIn } from '@fairgarden/id/lib/ui/NotSignedIn'
import { Locale } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/_locales'

// It is for whoever asks, and there without JavaScript.
export const dynamic = 'force-dynamic'
export const generateMetadata = titled(Locale.NotSignedIn)

const WHY: Record<NotSignedInWhy, ReactNode> = {
  access_denied: <Locale.NotSignedInCancelled />,
  expired: <Locale.NotSignedInExpired />,
  not_kept: <Locale.NotSignedInNotKept />,
  sign_in_failed: <Locale.NotSignedInFailed />,
}

/**
 * The one page for somebody who could not be signed in to their account: it
 * says why, and tries again only as they say so. With nothing to say, signing
 * in begins.
 */
export default async function Login({
  params,
  searchParams,
}: {
  params: Promise<{ tenant: string; locale: string }>
  searchParams: Promise<{ error?: string | string[] }>
}) {
  const { tenant, locale } = await params
  const { error } = await searchParams
  if (typeof error !== 'string') return signInFirst(tenant, '/')
  const page = returnPageOf((await cookies()).get(AGAIN_COOKIE)?.value ?? null) ?? '/'
  // Signed in since, from another tab or a page back: there is nothing to try again.
  const asked = await headers()
  if (await isSignedIn(await requireSite(tenant, asked), new Request('https://localhost/', { headers: asked }))) redirect(await addressOf(tenant, locale, page))
  return (
    <NotSignedIn why={WHY[whyIn(error)]} href={await signInAddress(tenant, page)}>
      <Locale.TryAgain />
    </NotSignedIn>
  )
}
