import type { IncomingMessage, ServerResponse } from 'node:http'
import { getProvider } from './provider.ts'
import { requireSite, TenantNotFound } from './site.ts'

/**
 * Serve oidc-provider from a Pages Router API route, the one kind of Next
 * route that hands over Node's own request and response, which oidc-provider
 * — a Koa app — needs. The route is `pages/api/[tenant]/oidc/[...path].ts`:
 * the tenant segment says whose provider answers.
 *
 * `path` is the catch-all segment. It is used rather than `req.url`, which
 * still holds the path the browser asked for: `/oidc/...` on its own, but
 * `/<mount>/oidc/...` inside a monolith, with a tenant before it on a preview.
 */
export const handleOidc = async (
  req: IncomingMessage & { baseUrl?: string },
  res: ServerResponse,
  path: string[],
  tenant: unknown
): Promise<void> => {
  let site
  try {
    site = await requireSite(tenant, req.headers)
  } catch (error) {
    // `notFound()` means nothing to a Pages Router API route; answer it here.
    if (!(error instanceof TenantNotFound)) throw error
    res.statusCode = 404
    res.setHeader('Content-Type', 'application/json')
    res.end(JSON.stringify({ error: 'not_found', error_description: 'There is no such site.' }))
    return
  }
  const provider = await getProvider(site)
  const search = req.url?.includes('?') ? req.url.slice(req.url.indexOf('?')) : ''
  req.url = `/${path.join('/')}${search}`
  // Where the endpoints are, so discovery advertises them under the site's path.
  req.baseUrl = `${site.basePath}/oidc`
  await provider.callback()(req, res)
}
