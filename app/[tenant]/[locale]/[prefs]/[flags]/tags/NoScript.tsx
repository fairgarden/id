'use client'

import { useHref } from '@fairgarden/id/lib/link'
import { LocaleTags } from './_locales'

/** The way to the page that prints without JavaScript. An element of the browser's own, as a component's words are not drawn in it once there is JavaScript. */
export function NoScript({ to }: { to: string }) {
  const href = useHref()(to)
  return (
    <noscript>
      <p>
        <LocaleTags.PrintWithout /> <a href={href}>
          <LocaleTags.OpenPrintPage />
        </a>
      </p>
    </noscript>
  )
}
