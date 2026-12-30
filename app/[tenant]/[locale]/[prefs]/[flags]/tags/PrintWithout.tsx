'use client'

import { useHref } from '@fairgarden/id/lib/link'
import { LocaleTags } from './_locales'

/** The way to the page that prints without JavaScript, for where `NoScripts` says that this one needs it. */
export function PrintWithout({ to }: { to: string }) {
  const href = useHref()(to)
  return (
    <p>
      <LocaleTags.PrintWithout /> <a href={href}>
        <LocaleTags.OpenPrintPage />
      </a>
    </p>
  )
}
