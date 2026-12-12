import { answerLogo } from '@fairgarden/id/lib/server/brand'

type Params = { params: Promise<{ tenant: string; file: string }> }

/**
 * A logo's file, for this service's pages and those of every app that signs
 * in with it. Its name is its digest, so browsers and the CDN keep it for good.
 *
 * An SVG is a document, and this one shares an origin with sign-in: opened by
 * itself rather than drawn in a page, it runs nothing and loads nothing.
 */
export const GET = async (_request: Request, { params }: Params): Promise<Response> => {
  const { tenant, file } = await params
  const answer = await answerLogo(tenant, file)
  if (!answer) return new Response('Not found', { status: 404 })
  return new Response(answer.file.bytes, {
    headers: {
      'Content-Type': answer.file.type,
      'Cache-Control': answer.current ? 'public, max-age=31536000, s-maxage=31536000, immutable' : 'no-store',
      'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; sandbox",
      'X-Content-Type-Options': 'nosniff',
      // Drawn by apps on other origins of the site.
      'Cross-Origin-Resource-Policy': 'cross-origin',
    },
  })
}
