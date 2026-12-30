import http from 'node:http'
import type { AddressInfo } from 'node:net'
import { createPublicKey } from 'node:crypto'
import { jwtVerify, type JWTHeaderParameters, type JWTPayload } from 'jose'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import type { ClaimsReview } from '@fairgarden/id/lib/api/schemas'
import { parseServices } from '@fairgarden/id/lib/server/config'
import { generateSigningKey } from '@fairgarden/id/lib/server/keys'
import { siteFor } from '@fairgarden/id/lib/server/site'

/**
 * A service that supplies the `training` scope, answering ClaimsReviews the way
 * apps/members does, and recording what it was sent.
 */
const signingJwk = generateSigningKey()
const received: Array<{
  review: ClaimsReview
  token: { payload: JWTPayload; protectedHeader: JWTHeaderParameters }
}> = []
let behaviour: 'answer' | 'wrong-uid' | 'fail' = 'answer'
/** What it says instead of any claims, where a test has it say something that is none. */
let nonsense: unknown

const server = http.createServer(async (req, res) => {
  let body = ''
  for await (const chunk of req) body += chunk
  const review = JSON.parse(body) as ClaimsReview
  const token = await jwtVerify(
    req.headers.authorization!.slice('Bearer '.length),
    createPublicKey({ key: signingJwk, format: 'jwk' }),
    { typ: 'fg-claims-review+jwt', audience: 'training' }
  )
  received.push({ review, token })
  if (behaviour === 'fail') {
    res.statusCode = 500
    return res.end()
  }
  res.setHeader('content-type', 'application/json')
  res.end(
    JSON.stringify({
      apiVersion: 'id.fairgarden.org/v1alpha1',
      kind: 'ClaimsReview',
      response: {
        uid: behaviour === 'wrong-uid' ? 'someone-else' : review.request!.uid,
        // `email` is not that service's to give, and must be dropped.
        claims: nonsense ?? { training: { level: 'gold' }, email: 'forged@example.com' },
        reasons: { 'training.score': 'Scores stay with whoever taught them.' },
      },
    })
  )
})

const load = () => import('@fairgarden/id/lib/server/claims')

describe('claims from another service', () => {
  beforeAll(async () => {
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
    const { port } = server.address() as AddressInfo
    process.env.FG_ID_URL = 'http://localhost:3010'
    process.env.FG_ID_SERVICE_TRAINING_URL = `http://127.0.0.1:${port}/training`
    process.env.FG_ID_SERVICE_TRAINING_CLAIMS = 'training'
  })
  afterAll(() => {
    server.close()
  })

  const ask = async (scopes: string[], purpose: 'Release' | 'Preview' = 'Release', services = parseServices({ ...process.env })) =>
    (await load()).fetchDelegatedClaims({
      site: siteFor('one.test', { single: true, base: 'http://localhost:3010' }),
      services,
      subject: 'account-1',
      client: { id: 'events', name: 'Events' },
      scopes: new Set(scopes),
      purpose,
      signingJwk,
    })

  it('asks only when one of its scopes is wanted', async () => {
    expect(await ask(['openid', 'email'])).toEqual({ claims: {}, reasons: {}, unanswered: [] })
    expect(received).toHaveLength(0)
  })

  it('sends a signed review, and keeps only the claims its scopes carry', async () => {
    expect(await ask(['openid', 'training'], 'Preview')).toEqual({
      claims: { training: { level: 'gold' } },
      reasons: { 'training.score': 'Scores stay with whoever taught them.' },
      unanswered: [],
    })
    const [{ review, token }] = received
    expect(review.request).toMatchObject({
      subject: 'account-1',
      purpose: 'Preview',
      client: { id: 'events', name: 'Events' },
      scopes: ['training'],
      claims: ['training'],
    })
    expect(token.payload).toMatchObject({ iss: 'http://localhost:3010', sub: 'account-1', jti: review.request!.uid })
    expect(token.protectedHeader.kid).toBe(signingJwk.kid)
  })

  it('asks a service enrolled before a name was this one’s own for what is still its', async () => {
    received.length = 0
    const services = parseServices({ ...process.env }).map((training) => ({ ...training, claims: { training: ['training', 'nickname', 'legal_name'], legal_name: ['anything'] } }))
    expect(await ask(['openid', 'training', 'legal_name'], 'Release', services)).toMatchObject({ claims: { training: { level: 'gold' } } })
    expect(received.map(({ review }) => review.request)).toMatchObject([{ scopes: ['training'], claims: ['training'] }])
  })

  it('leaves the claims out, rather than failing, when the service does not answer properly, and says of which scopes', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    behaviour = 'wrong-uid'
    expect(await ask(['openid', 'training'])).toEqual({ claims: {}, reasons: {}, unanswered: ['training'] })
    behaviour = 'fail'
    expect(await ask(['openid', 'training'])).toEqual({ claims: {}, reasons: {}, unanswered: ['training'] })
    behaviour = 'answer'
    for (nonsense of ['gold', ['gold'], 7]) expect(await ask(['openid', 'training'])).toEqual({ claims: {}, reasons: {}, unanswered: ['training'] })
    nonsense = undefined
  })
})
