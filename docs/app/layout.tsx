import type { Metadata } from 'next'
import '@fairgarden/design/utils/global.css'
import '@fairgarden/design/utils/fonts'
import { ClientProvider } from '@fairgarden/design/utils/ClientProvider'
import { DocumentHead } from '@fairgarden/design/utils/document'

export { viewport } from '@fairgarden/design/utils/document'

export const metadata: Metadata = {
  title: '@fairgarden/id',
  description: 'Sign in to every FairGarden service, and decide what each one can see',
}

/**
 * The document: the design system's global stylesheet (tokens, the Radix
 * scales, the follow-OS mode and the roles), its self-hosted fonts with their
 * metric-matched fallbacks, the document's head tags (`text-scale`, so text
 * follows the reader's text size) and viewport, and `ClientProvider`, which
 * gives the components the locale and its direction. The docs chrome is the
 * `(lib)` layout.
 */
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <head>
        <DocumentHead />
      </head>
      <body>
        <ClientProvider locale="en-US">{children}</ClientProvider>
      </body>
    </html>
  )
}
