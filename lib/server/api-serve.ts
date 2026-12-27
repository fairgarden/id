import { after } from 'next/server'
import { negotiateLocale } from '@fairgarden/indicators'
import { DEFAULT_LANGUAGE, LANGUAGE_TAGS, type LanguageTag } from '@fairgarden/id/lib/languages'
import {
  assertSameOrigin,
  attachment,
  errorResponse,
  forOidcProvider,
  json,
  parse,
  readBody,
  redirect,
  refuseControls,
} from './api-http.ts'
import type { Route } from './api-route.ts'
import { ApiError } from './errors.ts'
import { logError } from './log.ts'
import { asOneRequest } from './passing.ts'
import { policies, receivingAt } from './policy-deliveries.ts'
import { siteProvider } from './provider.ts'
import { tellAfter } from './signals-sending.ts'
import { requireSite, TenantNotFound, type Site } from './site.ts'

/**
 * Answering one operation of the API: see api.ts for all of them. It is apart
 * from them for a page made here that asks for one, which has no use for the
 * others, nor for the emails that some of them send.
 */

export type Params = Promise<Record<string, string | string[] | undefined> | undefined>

const notFound = () => new ApiError(404, 'NotFound', 'There is no such site.')

/** The site a route's params name, or a `NotFound` Status for one this deployment does not serve. */
export const siteOf = async (request: Request, params: Record<string, string | string[] | undefined>): Promise<Site> => {
  try {
    return await requireSite(params.tenant, request.headers)
  } catch (error) {
    if (error instanceof TenantNotFound) throw notFound()
    throw error
  }
}

/** Do something once somebody has their answer. Not in a test, which calls a route with no request of Next's to come after. */
const afterwards = (task: () => Promise<unknown>) => {
  try {
    after(task)
  } catch {
    // Nothing to come after.
  }
}

/** Look into whether this deployment has the policy in force: see `policy-deliveries.ts`. */
const lookIntoPolicy = (site: Site) =>
  afterwards(() => policies.look(receivingAt(site)).catch((error: unknown) => logError('[id] whether the policy is the one in force could not be looked into', error)))

const answerTo = async (route: Route, request: Request, params: Params): Promise<Response> => {
  let site: Site | undefined
  try {
    const { tenant, ...rest } = (await params) ?? {}
    site = await siteOf(request, { tenant })
    // Cookies authenticate every change, so none may come from another site.
    if (route.method !== 'GET') assertSameOrigin(request, site)
    const resolved = Object.fromEntries(
      Object.entries(rest).map(([key, value]) => [
        key,
        Array.isArray(value) ? value.join('/') : (value ?? ''),
      ])
    )
    refuseControls({ path: resolved, query: Object.fromEntries(new URL(request.url).searchParams) })
    const sent = route.body ? await readBody(request, route.contentTypes ?? ['application/json']) : undefined
    refuseControls(sent)
    const body = route.body ? parse(route.body, sent) : undefined
    const { provider, services } = await siteProvider(site)
    lookIntoPolicy(site)
    const result = await route.handle(
      {
        request,
        params: resolved,
        locale: negotiateLocale(
          request.headers.get('accept-language'),
          LANGUAGE_TAGS,
          DEFAULT_LANGUAGE
        ) as LanguageTag,
        site,
        services,
        provider,
        oidc: forOidcProvider(request),
      },
      body
    )
    if ('redirect' in result) return redirect(result.redirect)
    if ('file' in result) return attachment(result.file, result.contentType, result.filename)
    return json(result.status, result.body, {}, result.cookies)
  } catch (error) {
    return errorResponse(error)
  } finally {
    // Also where it was refused in the end: something may have come of it before that.
    if (site) tellAfter(site, afterwards)
  }
}

/** A Next route handler for one operation. */
export const serve =
  (route: Route) =>
  (request: Request, { params }: { params: Params }): Promise<Response> =>
    asOneRequest(() => answerTo(route, request, params))
