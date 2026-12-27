import { IncomingMessage, ServerResponse } from 'node:http'
import { Socket } from 'node:net'
import { withoutValues } from './log.ts'
import { asOneRequest } from './passing.ts'
import { getProvider } from './provider.ts'
import { tellAfter } from './signals-sending.ts'
import { requireSite, TenantNotFound, type Site } from './site.ts'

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
  let site: Site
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
  const search = req.url?.includes('?') ? req.url.slice(req.url.indexOf('?')) : ''
  // Next logs what comes out of here.
  await asOneRequest(async () => {
    try {
      await provide(site, req, res, `/${path.join('/')}${search}`)
    } finally {
      tellAfter(site, afterwards)
    }
  }).catch((error: unknown) => {
    throw withoutValues(error)
  })
}

interface Hosted {
  get?: () => { waitUntil?: (promise: Promise<unknown>) => void } | undefined
}

/**
 * Do something once the answer is given. Next has no `after` for a route like
 * this one. A server goes on by itself, and a host that would stop here says
 * how to ask it not to, in the place where `after` looks for that too.
 */
const afterwards = (task: () => Promise<unknown>): void => {
  const host = (globalThis as Record<symbol, Hosted | undefined>)[Symbol.for('@next/request-context')]
  const going = task()
  host?.get?.()?.waitUntil?.(going)
}

/** Have a site's provider answer; `url` is the endpoint, below where they all are. */
const provide = async (
  site: Site,
  req: IncomingMessage & { baseUrl?: string },
  res: ServerResponse,
  url: string
): Promise<void> => {
  const provider = await getProvider(site)
  req.url = url
  // Where the endpoints are, so discovery advertises them under the site's path.
  req.baseUrl = `${site.basePath}/oidc`
  await asOneRequest(async () => provider.callback()(req, res))
}

/**
 * `fetch`, for a site's own provider and nothing else: the same request a
 * service would make over the network, and the same answer, without leaving
 * this process. So the account's pages can sign in as a service does wherever
 * this runs: on a preview behind a login of its own, or in a container that
 * cannot reach the name the world knows it by.
 */
export const fetchFromProvider =
  (site: Site) =>
  async (input: string, init?: RequestInit): Promise<Response> => {
    const request = new Request(input, { ...init, redirect: 'manual' })
    const { href, pathname, search, host, protocol } = new URL(request.url)
    if (!href.startsWith(`${site.issuer}/`)) throw new Error(`${href} is not the provider of ${site.issuer}`)
    const body = Buffer.from(await request.arrayBuffer())

    const req = Object.assign(new IncomingMessage(new Socket()), {
      method: request.method,
      // As they would be by the time a proxy has passed it on.
      headers: {
        ...Object.fromEntries(request.headers),
        host,
        'x-forwarded-proto': protocol.slice(0, -1),
        ...(body.length > 0 ? { 'content-length': String(body.length) } : {}),
      },
    })
    if (body.length > 0) req.push(body)
    req.push(null)

    const res = new ServerResponse(req)
    const chunks: Buffer[] = []
    const keep = (chunk: unknown) => {
      if (typeof chunk === 'string' || chunk instanceof Uint8Array) chunks.push(Buffer.from(chunk as string))
    }
    return new Promise((resolve, reject) => {
      res.write = ((chunk: unknown) => {
        keep(chunk)
        return true
      }) as typeof res.write
      res.end = ((chunk: unknown) => {
        keep(chunk)
        const headers = new Headers()
        for (const [name, value] of Object.entries(res.getHeaders())) {
          for (const one of Array.isArray(value) ? value : [value]) if (one !== undefined) headers.append(name, String(one))
        }
        const bodiless = res.statusCode === 204 || res.statusCode === 304
        resolve(new Response(bodiless ? null : Buffer.concat(chunks), { status: res.statusCode, headers }))
        return res
      }) as typeof res.end
      provide(site, req, res, `${pathname.slice(site.basePath.length).replace(/^\/oidc(?=\/)/, '')}${search}`).catch(reject)
    })
  }
