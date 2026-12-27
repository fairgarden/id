'use client'

import { createContext, use, useMemo, type ReactNode } from 'react'
import { isMark, logoPath, type Brand } from '@fairgarden/id/lib/brand'
import { LANGUAGES } from '@fairgarden/id/lib/languages'
import { useHref, useLocale } from '@fairgarden/id/lib/link'
import type { Colored } from '@fairgarden/id/lib/tag/colors'
import { monthIn } from '@fairgarden/id/lib/tag/month'
import { backOf, frontOf, type Emblem, type Side } from '@fairgarden/id/lib/tag/side'
import type { TagSize } from '@fairgarden/id/lib/tag/size'
import { withoutIsolates } from '@fairgarden/id/lib/tag/words'
import { useText } from '@fairgarden/localization/locale'
import { LocaleTags } from './_locales'

const OrganizationContext = createContext<Brand>({ name: '', logo: null })

/** Whose name and logo are on the tags. */
export const OrganizationProvider = ({ organization, children }: { organization: Brand; children: ReactNode }) => <OrganizationContext value={organization}>{children}</OrganizationContext>

/** Stands for the month in a sentence that is asked for once and used for each tag. */
const MONTH = '\uE000'

/** Since when somebody is a member, in the words that are on their tag. */
export const useSince = (): ((memberSince: string | null) => string | null) => {
  const locale = useLocale()
  const since = useText(LocaleTags.MemberSince, { month: MONTH })
  return (memberSince) => memberSince && since.replace(MONTH, monthIn(locale, memberSince))
}

/** Both sides of somebody's tag, in the language of the page: that of whoever makes it. */
export const useSides = (): ((tag: Colored & { person: string; address: string; since: string | null }, size: TagSize) => { front: Side; back: Side }) => {
  const { name: organization, logo } = use(OrganizationContext)
  const toHref = useHref()
  const locale = useLocale()
  const scan = useText(LocaleTags.ScanThis)
  return useMemo(() => {
    const fromRight = LANGUAGES.find((language) => language.locale === locale)?.direction === 'rtl'
    // The one for light pages, as paper is.
    const emblem: Emblem | null = logo && { address: toHref(logoPath(logo.light)), width: logo.light.width, height: logo.light.height, hasName: !isMark(logo.light) }
    return ({ person, address, since, color, role }, size) => ({
      front: frontOf({ name: person, role, since: since && withoutIsolates(since), address, organization, emblem, color }, size, fromRight),
      back: backOf({ address, color }, scan, size),
    })
  }, [organization, logo, toHref, locale, scan])
}
