import { createHash } from 'node:crypto'
import http from 'node:http'
import type { AddressInfo } from 'node:net'
import { createLocalJWKSet, jwtVerify } from 'jose'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { useDatabase } from './helpers/database'

/**
 * Sending this service's own email through the one that delivers for all of
 * them: with a request that is good for that email alone, and with what lets
 * somebody in named, for it to be blacked out in what is kept.
 */

const TENANT = 'garden.test'

interface Came {
  url: string
  authorization: string
  body: string
}
const came: Came[] = []
let answer: { status: number; body: unknown } = { status: 201, body: {} }
const server = http.createServer(async (request, response) => {
  let body = ''
  for await (const chunk of request) body += chunk
  came.push({ url: request.url!, authorization: request.headers.authorization ?? '', body })
  response.writeHead(answer.status, { 'content-type': 'application/json' })
  response.end(typeof answer.body === 'string' ? answer.body : JSON.stringify(answer.body))
})
const phase = (phase: string, reason?: string) => ({ status: 201, body: { kind: 'Delivery', status: { phase, ...(reason ? { reason } : {}) } } })

const load = async () => {
  const parts = await Promise.all([
    import('@fairgarden/id/lib/server/db'),
    import('@fairgarden/id/lib/server/email'),
    import('@fairgarden/id/lib/server/emails'),
    import('@fairgarden/id/lib/server/provider'),
    import('@fairgarden/id/lib/server/schema'),
    import('@fairgarden/id/lib/server/site'),
    import('@fairgarden/id/lib/server/service-token'),
  ])
  return Object.assign({}, ...parts) as (typeof parts)[0] & (typeof parts)[1] & (typeof parts)[2] & (typeof parts)[3] & (typeof parts)[4] & (typeof parts)[5] & (typeof parts)[6]
}

describe('sending through the service that delivers', () => {
  useDatabase()
  let on: Awaited<ReturnType<typeof load>>
  let url = ''
  beforeAll(async () => {
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
    url = `http://127.0.0.1:${(server.address() as AddressInfo).port}/delivery`
    Object.assign(process.env, { FG_TENANT: TENANT, FG_ID_URL: `https://${TENANT}`, FG_ID_DELIVERY_URL: url })
    on = await load()
  })
  afterAll(() => new Promise((resolve) => server.close(resolve)))
  beforeEach(() => {
    came.length = 0
    answer = phase('Sent')
    delete process.env.FG_ID_MOCK_EMAIL
  })

  const site = () => on.siteFor(TENANT, { base: `https://${TENANT}`, single: true })
  const signIn = () => on.signInEmail(site(), { to: 'maya@example.com', code: '123456', link: `https://${TENANT}/interaction/x?token=let-me-in`, token: 'let-me-in', minutes: 10 })

  it('signs for that email alone, and says what in it to keep to itself', async () => {
    await on.sendEmail(site(), await signIn())
    const [{ url: at, authorization, body }] = came
    expect(at).toBe('/delivery/api/v1alpha1/deliveries')
    const { publicJwks } = { publicJwks: { keys: [await on.currentSigningKey(site())].map(({ d: _d, ...jwk }) => jwk) } }
    const { payload } = await jwtVerify(authorization.replace('Bearer ', ''), createLocalJWKSet(publicJwks as never), { issuer: site().issuer, audience: url, typ: 'fg-delivery+jwt', maxTokenAge: '2m', requiredClaims: ['jti', 'exp', 'digest'] })
    expect(payload.digest).toBe(createHash('sha256').update(body).digest('base64url'))

    const { apiVersion, kind, spec } = JSON.parse(body)
    expect([apiVersion, kind]).toEqual(['delivery.fairgarden.org/v1alpha1', 'Delivery'])
    expect(spec).toMatchObject({ recipient: { email: 'maya@example.com' }, method: 'Email', from: { mailbox: 'account' }, secrets: ['123456', 'let-me-in'] })
    // Each is in what is sent, as it is written there: or nothing would be blacked out.
    for (const secret of spec.secrets) for (const version of [spec.html, spec.text]) expect(version).toContain(secret)
    expect(Date.parse(spec.expiresAt) - Date.now()).toBeGreaterThan(9 * 60_000)
    expect(Date.parse(spec.expiresAt) - Date.now()).toBeLessThanOrEqual(10 * 60_000)
  })

  it('says whose account it is about, once their address is proven', async () => {
    const detail = { to: 'maya@example.com', link: `https://${TENANT}/account`, detail: 'legal_name' as const, acts: ['verified' as const] }
    await on.sendEmail(site(), await on.detailEmail(site(), { ...detail, account: 'maya' }))
    await on.sendEmail(site(), await on.detailEmail(site(), detail))
    const [theirs, unproven] = came.map(({ body }) => JSON.parse(body).spec.recipient)
    expect([theirs, unproven]).toEqual([{ account: 'maya', proof: expect.any(String) }, { email: 'maya@example.com' }])
    // What this service is asked for their address with, as it is by any other that writes to them.
    expect(await on.writerOf(site(), [], theirs)).toBe('id')
    await expect(on.writerOf(site(), [], { ...theirs, account: 'ann' })).rejects.toMatchObject({ code: 403 })
  })

  it('takes one that waits for its turn as sent', async () => {
    answer = phase('Waiting')
    await expect(on.sendEmail(site(), await signIn())).resolves.toBeUndefined()
  })

  it('says so of one that did not go, and nothing of what was in it', async () => {
    const quoted = { kind: 'Status', message: 'No good: 123456 let-me-in maya@example.com' }
    for (const other of [phase('Failed', 'Refused'), { status: 422, body: quoted }, { status: 503, body: quoted }, { status: 200, body: '<!doctype html>' }]) {
      answer = other
      const failure = await on.sendEmail(site(), await signIn()).catch((error: Error) => error)
      expect(failure).toBeInstanceOf(Error)
      expect((failure as Error).message).not.toMatch(/123456|let-me-in|maya@/)
    }
  })

  it('is not used where this service is to keep its mail to itself', async () => {
    process.env.FG_ID_MOCK_EMAIL = 'true'
    const { resetModules } = (await import('vitest')).vi
    resetModules()
    const again = await load()
    await again.sendEmail(site(), await signIn())
    expect(came).toEqual([])
    const kept = await (await again.db()).select().from(again.mockMessages)
    expect(kept).toEqual([expect.objectContaining({ to: 'maya@example.com', subject: expect.stringContaining('123456') })])
  })
})
