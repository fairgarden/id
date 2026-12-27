import type { NameTagTray, NameTagTrayList } from '@fairgarden/id/lib/api/schemas'
import { MOST_LINES } from '@fairgarden/id/lib/tag/check'
import { countedFrom, SIDES, type Counted, type FromCount } from '@fairgarden/id/lib/tag/counted'
import type { Move } from '@fairgarden/id/lib/tag/trays'
import { listNameTagTrays, patchNameTagTray } from './api-name-tags.ts'
import type { Route } from './api-route.ts'
import { serve } from './api-serve.ts'

/**
 * How many red lines somebody counted on the card to check a tray with, from
 * the form of a page that does without JavaScript, which can send no JSON. It
 * is kept as the page with JavaScript has it kept, through the API, and with
 * all that this refuses. The browser goes back to the page then, and a cookie
 * for a minute says what became of it.
 */

/** What became of a count: how far everything was moved, or why nothing was. */
export type Told = { by: Move; version: string } | { why: 'size' | 'far' | 'changed' | 'missing' | 'failed' }

const COOKIE = 'fg_id_counted'
const TOLD = new RegExp(`(?:^|;\\s*)${COOKIE}=(?:(size|far|changed|missing|failed)|moved_(-?[\\d.]+)_(-?[\\d.]+)_(\\w+))(?:;|$)`)

/** For the page: what it is told, for as long as that is of the tray as it is. */
export const toldIn = (cookies: string | null, { metadata }: NameTagTray): Told | undefined => {
  const [, why, right, down, version] = TOLD.exec(cookies ?? '') ?? []
  if (why) return { why } as Told
  return version && version === metadata.resourceVersion ? { by: { right: Number(right), down: Number(down) }, version } : undefined
}

/** Back to the page to print from, which is beside this in every language, on every site and wherever the app is mounted. */
const back = (told?: Told): Response => {
  const headers = new Headers({ location: 'print', 'cache-control': 'no-store' })
  // With no path of its own, it is for the pages of that tray alone.
  if (told) headers.set('set-cookie', `${COOKIE}=${'why' in told ? told.why : `moved_${told.by.right}_${told.by.down}_${told.version}`}; Max-Age=60; HttpOnly; SameSite=Lax`)
  return new Response(null, { status: 303, headers })
}

type Params = Promise<{ tenant: string; locale: string; tray: string }>

export const takeCount = async (request: Request, { params }: { params: Params }): Promise<Response> => {
  // These pages tell nobody where somebody came from, and so a browser says `Origin: null` of a form on them. This it says of every request.
  if (request.headers.get('sec-fetch-site') !== 'same-origin') return back()
  const { tenant, locale, tray: name } = await params
  const ask = async <T>(route: Route, body?: unknown): Promise<{ code: number; body: T }> => {
    const headers = new Headers(request.headers)
    for (const one of ['origin', 'content-length', 'content-type']) headers.delete(one)
    headers.set('accept-language', locale)
    if (body !== undefined) headers.set('content-type', 'application/json')
    const answer = await serve(route)(new Request('https://localhost/', { method: route.method, headers, body: body === undefined ? undefined : JSON.stringify(body) }), { params: Promise.resolve({ tenant, name }) })
    return { code: answer.status, body: (await answer.json()) as T }
  }
  const [form, trays] = [await request.formData(), await ask<NameTagTrayList>(listNameTagTrays)]
  const tray = trays.code === 200 ? trays.body.items.find(({ metadata }) => metadata.name === name) : undefined
  // The page says why there is nothing to count on.
  if (!tray) return back()
  const said = SIDES.map((side) => String(form.get(side) ?? '').trim())
  let from: FromCount = { by: { right: 0, down: 0 }, to: tray.spec.move }
  if (!form.has('as-it-is')) {
    if (!said.every((one) => /^\d$/.test(one) && Number(one) <= MOST_LINES)) return back({ why: 'missing' })
    from = countedFrom(tray.spec.move, Object.fromEntries(SIDES.map((side, at) => [side, Number(said[at])])) as unknown as Counted)
  }
  if ('why' in from) return back(from)
  const kept = await ask<NameTagTray>(patchNameTagTray, { metadata: { resourceVersion: String(form.get('version') ?? '') || null }, spec: { move: from.to } })
  if (kept.code !== 200) return back({ why: kept.code === 409 ? 'changed' : 'failed' })
  return back({ by: from.by, version: kept.body.metadata.resourceVersion! })
}
