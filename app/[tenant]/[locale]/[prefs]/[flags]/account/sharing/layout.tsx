import type { ReactNode } from 'react'
import { titled } from '@fairgarden/id/lib/titled'
import { Locale } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/_locales'

export const generateMetadata = titled(Locale.WhatYouShare)

export default function Layout({ children }: { children: ReactNode }) {
  return children
}
