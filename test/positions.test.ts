import http from 'node:http'
import type { AddressInfo } from 'node:net'
import { decodeJwt, exportJWK, generateKeyPair, SignJWT, type CryptoKey } from 'jose'
import { sql } from 'drizzle-orm'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import type * as api from '@fairgarden/id/lib/api/schemas'
import { neverBegan } from '@fairgarden/id/lib/day'
import type { Route } from '@fairgarden/id/lib/server/api-route'
import type { Database, Transaction } from '@fairgarden/id/lib/server/db'
import type { SaidPosition } from '@fairgarden/id/lib/server/policy'
import { useDatabase } from './helpers/database'

/**
 * Who holds which position, as other services say it and are told of it: what
 * a meeting decided, who may ask, what was handed over from before, and what
 * becomes of all that in the roles that every service goes by.
 */

const TENANT = 'garden.test'

/** The positions that the organization's documents have: none, unless a test says so. */
const documents = vi.hoisted(() => ({ said: [] as SaidPosition[], isAway: false }))
vi.mock('@fairgarden/id/lib/server/policy', async (original) => {
  const { ApiError } = await import('@fairgarden/id/lib/server/errors')
  const positionsSaid = async () => {
    if (documents.isAway) throw new ApiError(503, 'ServiceUnavailable', 'The documents can’t be asked.')
    return documents.said
  }
  return { ...(await original<typeof import('@fairgarden/id/lib/server/policy')>()), positionsSaid }
})
const NAMES = ['members', 'meetings', 'procedure', 'training'] as const
type Name = (typeof NAMES)[number]

/** What the service that keeps the membership says of each, and what every service was told. */
const memberships = new Map<string, { status: string; roles: string[] }>()
let isAway = false
const came: { to: Name; sub: string; kind: 'sessions-ended' | 'claims-changed'; claims?: Record<string, unknown> }[] = []

const keys = new Map<Name, CryptoKey>()
const published = new Map<Name, object>()
const server = http.createServer(async (request, response) => {
  let body = ''
  for await (const chunk of request) body += chunk
  const [, name, ...path] = request.url!.split('/') as [string, Name, ...string[]]
  const answer = (status: number, said?: unknown) => response.writeHead(status, { 'content-type': 'application/json' }).end(said === undefined ? undefined : JSON.stringify(said))
  if (path.join('/') === 'auth/jwks') return answer(200, { keys: [published.get(name)] })
  if (path.at(-1) === 'claimsreviews') {
    if (isAway) return answer(503)
    const { request: asked } = JSON.parse(body) as { request: { uid: string; subject: string } }
    const membership = memberships.get(asked.subject)
    return answer(200, { kind: 'ClaimsReview', response: { uid: asked.uid, claims: membership ? { membership: { since: '2020-01-01T00:00:00.000Z', ...membership } } : {} } })
  }
  const { sub_id: about, events } = decodeJwt(body) as { sub_id: { sub: string }; events: Record<string, { claims?: Record<string, unknown> }> }
  const [[type, { claims }]] = Object.entries(events)
  came.push({ to: name, sub: about.sub, kind: type.endsWith('session-revoked') ? 'sessions-ended' : 'claims-changed', ...(claims ? { claims } : {}) })
  return answer(202)
})

const load = async () => {
  const all = await Promise.all([
    import('@fairgarden/id/lib/server/accounts'),
    import('@fairgarden/id/lib/server/adapter'),
    import('@fairgarden/id/lib/server/api'),
    import('@fairgarden/id/lib/server/claims'),
    import('@fairgarden/id/lib/server/db'),
    import('@fairgarden/id/lib/server/positions'),
    import('@fairgarden/id/lib/server/provider'),
    import('@fairgarden/id/lib/server/schema'),
    import('@fairgarden/id/lib/server/signals-sending'),
    import('@fairgarden/id/lib/server/site'),
  ])
  return Object.assign({}, ...all) as (typeof all)[0] & (typeof all)[1] & (typeof all)[2] & (typeof all)[3] & (typeof all)[4] & (typeof all)[5] & (typeof all)[6] & (typeof all)[7] & (typeof all)[8] & (typeof all)[9]
}

const day = (away: number) => new Date(Date.now() + away * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)
const TODAY = day(0)
const SECRETARY = { id: 'secretary', title: 'Secretary' }
const TREASURER = { id: 'treasurer', title: 'Treasurer' }
const TYPES = { electionresults: 'fg-election+jwt', positionreviews: 'fg-position+jwt', foundingpositions: 'fg-founding+jwt' }

describe('who holds which position', () => {
  const database = useDatabase()
  let on: Awaited<ReturnType<typeof load>>
  let origin = ''
  beforeAll(async () => {
    for (const name of NAMES) {
      const { privateKey, publicKey } = await generateKeyPair('ES256')
      keys.set(name, privateKey)
      published.set(name, { ...(await exportJWK(publicKey)), kid: name, alg: 'ES256', use: 'sig' })
    }
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
    origin = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
    Object.assign(process.env, { FG_TENANT: TENANT, FG_ID_URL: `https://${TENANT}`, FG_ID_MOCK_EMAIL: 'true', FG_POLICY_BUNDLE: 'none', FG_ID_SERVICE_MEMBERS_CLAIMS: 'membership' })
    for (const name of NAMES) process.env[`FG_ID_SERVICE_${name.toUpperCase()}_URL`] = `${origin}/${name}`
    on = await load()
  })
  afterAll(() => new Promise((resolve) => server.close(resolve)))
  beforeEach(async () => {
    for (const table of ['id_position_sites', 'id_position_names', 'id_positions_waiting', 'id_positions_held', 'id_election_results', 'id_signals', 'id_accounts', 'id_replays']) await database.pool.query(`delete from ${table}`)
    memberships.clear()
    isAway = false
    came.length = 0
    Object.assign(documents, { said: [], isAway: false })
  })

  const site = () => on.siteFor(TENANT, { base: `https://${TENANT}`, single: true })

  /** Somebody with an account and a membership, who lets some services know of it. */
  const somebody = async (name: string, { status = 'active', roles = [], shares = ['procedure'] }: { status?: string | null; roles?: string[]; shares?: Name[] } = {}) => {
    const { id } = (await on.proveEmail(await on.db(), TENANT, `${name}@example.com`)).account
    if (status) memberships.set(id, { status, roles })
    for (const service of shares) await on.adapterFor(TENANT)('Grant').upsert(`${service}-${id}`, { accountId: id, clientId: service, openid: { scope: 'openid membership' }, exp: Math.floor(Date.now() / 1000) + 3600 }, 3600)
    return id
  }

  /** What a service sends, signed as it would be unless said otherwise. */
  const send = async <Body = api.Status>(
    as: Name,
    resource: keyof typeof TYPES,
    spec: object,
    { sub = 'uid' in spec ? String(spec.uid) : as, type = TYPES[resource], key = as, token }: { sub?: string; type?: string; key?: Name; token?: string } = {}
  ): Promise<{ code: number; body: Body; token: string }> => {
    const signed =
      token ??
      (await new SignJWT({}).setProtectedHeader({ alg: 'ES256', kid: key, typ: type }).setIssuer(as).setAudience(site().issuer).setSubject(sub).setJti(crypto.randomUUID()).setIssuedAt().setExpirationTime('60s').sign(keys.get(key)!))
    const route: Route = on.ROUTES.find(({ path }) => path === resource)!
    const response = await on.serve(route)(
      new Request(`https://${TENANT}/api/v1alpha1/${resource}`, { method: 'POST', headers: { host: TENANT, 'content-type': 'application/json', authorization: `Bearer ${signed}` }, body: JSON.stringify({ spec }) }),
      { params: Promise.resolve({ tenant: `host~${TENANT}` }) }
    )
    const said = (await response.json()) as Body
    return { code: response.status, body: said, token: signed }
  }

  /** As if this many days had gone by since everything here was written down. */
  const passed = async (days: number) => {
    const [ago, before] = [(...columns: string[]) => columns.map((column) => `${column} = ${column} - ${days}`), (column: string) => `${column} = ${column} - interval '${days} days'`]
    await database.pool.query(`update id_positions_held set ${[...ago('starts_on', 'ends_on', 'left_on', 'tell_on'), before('given_at')].join(', ')}`)
    await database.pool.query(`update id_election_results set ${[...ago('held_on'), before('told_at')].join(', ')}`)
  }

  type Result = api.ElectionResult['spec']
  const result = (more: Partial<Result> = {}): Result => ({
    uid: 'annual-1',
    revision: 1,
    position: SECRETARY,
    meeting: { body: 'membership', name: 'Annual meeting', heldOn: TODAY, url: `${origin}/meetings/m/k7m2qp` },
    takesOffice: [],
    leavesOffice: [],
    ...more,
  })
  const elected = (account: string, { from = TODAY, until = day(364) as string | null, how = 'Elected' as 'Elected' | 'Filled' } = {}) => ({ account, how, from, until })
  const tell = (more: Partial<Result>) => send<api.ElectionResult>('meetings', 'electionresults', result(more))
  const review = async (spec: { accounts?: string[] } = {}, as: Name = 'members') => (await send<api.PositionReview>(as, 'positionreviews', spec)).body.status.holders
  const inTransaction = async <T>(act: (tx: Transaction) => Promise<T>) => (await on.db()).transaction(act)
  /** Given by hand, from a day on. */
  const byHand = (account: string, from: string | null, position: api.ElectionResult['spec']['position'] = SECRETARY) => inTransaction((tx) => on.give(tx, TENANT, { account, position, from, until: null, by: null }))
  /** Whoever holds it or is to, and from when until when. */
  const open = async (position = 'secretary') => (await on.holdersToCome(await on.db(), TENANT, position)).map(({ account, from, left }) => [account, from, left?.on ?? null])
  /** Who holds what, in few words. */
  const holds = async () => (await review()).map(({ account, position }) => [account, position.id])
  const roles = async (subject: string) => on.fetchRoles({ site: site(), services: (await on.siteProvider(site())).services, subject, client: { id: 'account', name: 'x' }, signingJwk: await on.currentSigningKey(site()) })
  /** What was told since the last time, to whom and of whom. */
  const told = async () => {
    await on.tellServices(site())
    return came
      .splice(0)
      .map(({ to, sub, kind, claims }) => [to, sub, claims ?? kind])
      .sort((one, other) => (JSON.stringify(one) < JSON.stringify(other) ? -1 : 1))
  }

  describe('what a meeting decided', () => {
    it('is taken from the service that keeps the meetings, and from nobody else', async () => {
      const ann = await somebody('ann')
      const spec = result({ takesOffice: [elected(ann)] })
      for (const as of ['members', 'procedure', 'training'] as const) expect((await send(as, 'electionresults', spec)).code, as).toBe(401)
      expect((await send('meetings', 'electionresults', spec, { key: 'members' })).code).toBe(401)
      expect((await send('meetings', 'electionresults', spec, { type: TYPES.positionreviews })).code).toBe(401)
      expect((await send('meetings', 'electionresults', spec, { sub: 'annual-2' })).code).toBe(403)
      expect((await send('meetings', 'electionresults', { ...spec, meeting: { ...spec.meeting, url: 'https://elsewhere.example/m' } })).code).toBe(422)
      expect(await holds()).toEqual([])

      const { code, body, token } = await send<api.ElectionResult>('meetings', 'electionresults', spec)
      expect(code).toBe(201)
      expect(body.status).toEqual({ revision: 1, holders: [{ account: ann, from: TODAY, until: day(364) }] })
      // Each token once.
      expect((await send('meetings', 'electionresults', { ...spec, revision: 2, takesOffice: [] }, { token })).code).toBe(401)
      expect(await holds()).toEqual([[ann, 'secretary']])
    })

    it('has days and numbers that can be kept, or is told which can’t', async () => {
      const ann = await somebody('ann')
      const wrong: [Partial<Result>, string][] = [
        [{ takesOffice: [elected(ann, { from: '0000-01-01' })] }, 'spec.takesOffice.0.from'],
        [{ takesOffice: [elected(ann, { until: '0000-12-31' })] }, 'spec.takesOffice.0.until'],
        [{ meeting: { ...result().meeting, heldOn: '0000-02-29' } }, 'spec.meeting.heldOn'],
        [{ revision: 2_147_483_648 }, 'spec.revision'],
      ]
      for (const [more, field] of wrong) {
        const { code, body } = await tell(more)
        expect([code, (body as unknown as api.Status).details?.causes?.map((cause) => cause.field)], field).toEqual([422, [field]])
      }
      expect((await tell({ revision: 2_147_483_647, takesOffice: [elected(ann, { from: '0001-01-01', until: '9999-12-31' })] })).code).toBe(201)
      expect((await send('members', 'foundingpositions', { positions: [{ account: ann, position: TREASURER, from: '0000-01-01' }] })).code).toBe(422)
    })

    it('is of one position, whether or not its name has capitals', async () => {
      const [ann, ben] = [await somebody('ann'), await somebody('ben')]
      const { body } = await tell({ position: { id: 'Secretary', title: 'Secretary' }, takesOffice: [elected(ann)] })
      expect(body.spec.position.id).toBe('secretary')
      await tell({ uid: 'annual-2', takesOffice: [elected(ben)], leavesOffice: [{ account: ann, how: 'TermOver' }] })
      expect(await holds()).toEqual([[ben, 'secretary']])
      const both = await send<api.FoundingPositions>('members', 'foundingpositions', { positions: [{ account: ann, position: { id: 'TREASURER', title: 'Treasurer' } }, { account: ann, position: TREASURER }] })
      expect(both.body.status.positions).toEqual(['Given', 'Kept'])
    })

    it('is refused as a whole where somebody has no account here, who is named', async () => {
      const ann = await somebody('ann')
      const { code, body } = await send('meetings', 'electionresults', result({ takesOffice: [elected(ann), elected('nobody')], leavesOffice: [{ account: 'gone', how: 'TermOver' }] }))
      expect(code).toBe(422)
      expect(body.details?.causes?.map(({ field, reason }) => [field, reason])).toEqual([
        ['spec.takesOffice.1.account', 'AccountNotHere'],
        ['spec.leavesOffice.0.account', 'AccountNotHere'],
      ])
      expect(await holds()).toEqual([])
      expect(await on.positionSiteOf(await on.db(), TENANT)).toEqual({ foundedAt: null, meetingsSince: null })
    })

    it('changes nothing twice, nor where a later word of it came first', async () => {
      const [ann, ben] = [await somebody('ann'), await somebody('ben')]
      expect((await tell({ revision: 2, takesOffice: [elected(ben)] })).code).toBe(201)
      await told()
      for (const [revision, who] of [[2, ben], [1, ann], [2, ann]] as const) {
        const { code, body } = await tell({ revision, takesOffice: [elected(who)] })
        expect(code).toBe(200)
        expect(body.status).toMatchObject({ revision: 2, holders: [{ account: ben }] })
      }
      expect(await holds()).toEqual([[ben, 'secretary']])
      expect(await told()).toEqual([])
    })

    it('has one follow another, with several seats and none', async () => {
      const [ann, ben, cora] = [await somebody('ann'), await somebody('ben'), await somebody('cora')]
      await tell({ takesOffice: [elected(ann, { until: day(365) }), elected(ben, { until: null })] })
      await passed(370)
      // Her term is over by its day, and she holds it all the same until somebody else does.
      // Two who began at once come in no order of their own.
      expect((await holds()).sort()).toEqual([[ann, 'secretary'], [ben, 'secretary']].sort())
      await tell({ uid: 'annual-2', takesOffice: [elected(cora)], leavesOffice: [{ account: ann, how: 'TermOver' }] })
      expect(await holds()).toEqual([[ben, 'secretary'], [cora, 'secretary']])
      await tell({ uid: 'monthly-3', leavesOffice: [{ account: ben, how: 'Resigned' }, { account: cora, how: 'Removed' }] })
      expect(await holds()).toEqual([])
      const [last, ...before] = (await on.historyOf(await on.db(), TENANT, 'secretary')).map(({ account, how, left }) => [account, how, left?.how])
      expect(last).toEqual([cora, 'elected', 'removed'])
      expect(before.sort()).toEqual([[ann, 'elected', 'term_over'], [ben, 'elected', 'resigned']].sort())
    })

    it('goes on with somebody who is elected again, whose sessions stay', async () => {
      const ann = await somebody('ann')
      await tell({ takesOffice: [elected(ann, { until: day(365) })] })
      await passed(370)
      await told()
      await tell({ uid: 'annual-2', takesOffice: [elected(ann)], leavesOffice: [{ account: ann, how: 'TermOver' }] })
      expect(await review()).toMatchObject([{ account: ann, from: TODAY, until: day(364) }])
      expect(await told()).toEqual([['members', ann, { positions: 1 }]])
    })

    it('is taken back by a correction, also where somebody else was elected', async () => {
      const [ann, ben, cora] = [await somebody('ann'), await somebody('ben'), await somebody('cora')]
      await tell({ uid: 'before', meeting: { ...result().meeting, heldOn: day(-370) }, takesOffice: [elected(cora, { from: day(-370) })] })
      await tell({ takesOffice: [elected(ann)], leavesOffice: [{ account: cora, how: 'TermOver' }] })
      expect(await holds()).toEqual([[ann, 'secretary']])
      await told()

      await tell({ revision: 2, takesOffice: [elected(ben)], leavesOffice: [{ account: cora, how: 'TermOver' }] })
      expect(await holds()).toEqual([[ben, 'secretary']])
      expect(await told()).toEqual([
        ['members', ann, { positions: 0 }],
        ['members', ben, { positions: 1 }],
        ['procedure', ann, 'sessions-ended'],
        ['procedure', ben, 'sessions-ended'],
      ].sort((one, other) => (JSON.stringify(one) < JSON.stringify(other) ? -1 : 1)))

      // Nobody was elected after all, so whoever held it before does.
      await tell({ revision: 3 })
      expect(await holds()).toEqual([[cora, 'secretary']])
      // And it was another position altogether.
      await tell({ revision: 4, position: TREASURER, takesOffice: [elected(ann)] })
      expect((await holds()).sort()).toEqual([[ann, 'treasurer'], [cora, 'secretary']].sort())
      expect((await on.historyOf(await on.db(), TENANT, 'secretary')).filter(({ takenBackAt }) => takenBackAt !== null)).toHaveLength(2)
    })

    it('ends no session for a correction that comes to the same', async () => {
      const ann = await somebody('ann')
      await tell({ takesOffice: [elected(ann)] })
      await told()
      await tell({ revision: 2, takesOffice: [elected(ann)] })
      expect(await told()).toEqual([])
      await tell({ revision: 3, takesOffice: [elected(ann, { until: day(700) })] })
      expect(await told()).toEqual([['members', ann, { positions: 1 }]])
    })

    it('leaves things as if it had come in order, whenever it comes', async () => {
      const [ann, ben, cora] = [await somebody('ann'), await somebody('ben'), await somebody('cora')]
      const first = { uid: 'first', meeting: { ...result().meeting, heldOn: day(-370) }, takesOffice: [elected(ann, { from: day(-370) })] }
      await tell({ uid: 'second', takesOffice: [elected(ben)], leavesOffice: [{ account: ann, how: 'TermOver' }] })
      await tell(first)
      expect(await holds()).toEqual([[ben, 'secretary']])
      // It was Cora before Ben and not Ann, which only comes out now: her time was over with his all the same.
      await tell({ ...first, revision: 2, takesOffice: [elected(cora, { from: day(-370) })] })
      expect(await holds()).toEqual([[ben, 'secretary']])
    })

    it('holds from the day it says, and is told of on that day', async () => {
      const [ann, ben] = [await somebody('ann'), await somebody('ben')]
      await tell({ uid: 'first', meeting: { ...result().meeting, heldOn: day(-370) }, takesOffice: [elected(ann, { from: day(-370) })] })
      await told()
      const { body } = await tell({ uid: 'second', takesOffice: [elected(ben, { from: day(30) })], leavesOffice: [{ account: ann, how: 'TermOver' }] })
      expect(body.status.holders).toMatchObject([{ account: ann }])
      expect(await holds()).toEqual([[ann, 'secretary']])
      expect((await told()).filter(([, , what]) => what === 'sessions-ended')).toEqual([])

      // That day comes.
      await database.pool.query(`update id_positions_held set starts_on = starts_on - 31, left_on = left_on - 31, tell_on = tell_on - 31`)
      expect(await holds()).toEqual([[ben, 'secretary']])
      const sorted = (all: unknown[][]) => all.sort((one, other) => (JSON.stringify(one) < JSON.stringify(other) ? -1 : 1))
      expect(await told()).toEqual(sorted([['members', ann, { positions: 0 }], ['members', ben, { positions: 1 }], ['procedure', ann, 'sessions-ended'], ['procedure', ben, 'sessions-ended']]))
      expect(await told()).toEqual([])
    })

    it('is taken one at a time, where two come at once', async () => {
      const [ann, ben] = [await somebody('ann'), await somebody('ben')]
      const both = await Promise.all([tell({ takesOffice: [elected(ann)] }), tell({ takesOffice: [elected(ann)] }), tell({ revision: 2, takesOffice: [elected(ben)] })])
      expect(both.map(({ code }) => code).filter((code) => code !== 200 && code !== 201)).toEqual([])
      expect(await holds()).toEqual([[ben, 'secretary']])
    })
  })

  describe('what was given by hand from a day to come', () => {
    const one = { id: 'secretary', title: 'Secretary', elected: true, on: ['officers'], seats: 1 }

    it('is over before it begins, where there is one seat and somebody else is elected to it', async () => {
      documents.said = [one]
      const [ann, ben, cora] = [await somebody('ann'), await somebody('ben'), await somebody('cora')]
      const hers = await byHand(ann, day(-10))
      // Ben is to follow Ann, as the page writes it down: hers is over on that day.
      await inTransaction((tx) => on.handOver(tx, TENANT, { id: hers, account: ben, position: SECRETARY, from: day(20), until: null, by: null }))
      expect(await open()).toEqual([[ann, day(-10), day(20)], [ben, day(20), null]])
      await told()

      await tell({ takesOffice: [elected(cora)], leavesOffice: [{ account: ann, how: 'TermOver' }] })
      expect(await open()).toEqual([[cora, TODAY, null]])
      // Ben is told of it, as Ann is, and nobody's session ends for what he never held.
      expect(await told()).toEqual(
        [['members', ann, { positions: 0 }], ['members', ben, { positions: 0 }], ['members', cora, { positions: 1 }], ['procedure', ann, 'sessions-ended'], ['procedure', cora, 'sessions-ended']].sort((one, other) => (JSON.stringify(one) < JSON.stringify(other) ? -1 : 1))
      )
      expect((await on.historyOf(await on.db(), TENANT, 'secretary')).find(({ account }) => account === ben)).toMatchObject({ from: day(20), left: { on: day(20), how: 'term_over', meeting: { name: 'Annual meeting' } } })
      // That day comes, and it is Cora's alone.
      await database.pool.query(`update id_positions_held set starts_on = starts_on - 21, left_on = left_on - 21, tell_on = tell_on - 21`)
      expect(await holds()).toEqual([[cora, 'secretary']])
    })

    it('is as it was, where the minutes are corrected to nobody', async () => {
      documents.said = [one]
      const [ann, ben, cora] = [await somebody('ann'), await somebody('ben'), await somebody('cora')]
      const hers = await byHand(ann, day(-10))
      await inTransaction((tx) => on.handOver(tx, TENANT, { id: hers, account: ben, position: SECRETARY, from: day(20), until: null, by: null }))
      await tell({ takesOffice: [elected(cora)], leavesOffice: [{ account: ann, how: 'TermOver' }] })
      await tell({ revision: 2 })
      expect(await open()).toEqual([[ann, day(-10), day(20)], [ben, day(20), null]])
      // And over again, whatever the documents have by then: it goes by what they had as this was told.
      await tell({ revision: 3, takesOffice: [elected(cora)], leavesOffice: [{ account: ann, how: 'TermOver' }] })
      documents.said = [{ ...one, seats: 2 }]
      await tell({ uid: 'later', meeting: { ...result().meeting, heldOn: day(1) } })
      expect(await open()).toEqual([[cora, TODAY, null]])
    })

    it('leaves no gap where whoever is elected begins after that', async () => {
      documents.said = [one]
      const [ann, ben, cora] = [await somebody('ann'), await somebody('ben'), await somebody('cora')]
      const hers = await byHand(ann, day(-10))
      await inTransaction((tx) => on.handOver(tx, TENANT, { id: hers, account: ben, position: SECRETARY, from: day(20), until: null, by: null }))
      const later = { takesOffice: [elected(cora, { from: day(60) })] }
      // Ann goes on until then, whether or not the minutes say that hers is over.
      for (const [at, leavesOffice] of [[], [{ account: ann, how: 'TermOver' as const }]].entries()) {
        await tell({ revision: at * 2 + 1, ...later, leavesOffice })
        expect(await open()).toEqual([[ann, day(-10), day(60)], [cora, day(60), null]])
        await tell({ revision: at * 2 + 2 })
        expect(await open()).toEqual([[ann, day(-10), day(20)], [ben, day(20), null]])
      }
      // One who resigned at the meeting does so there, and nobody has it until Cora does.
      await tell({ revision: 5, ...later, leavesOffice: [{ account: ann, how: 'Resigned' }] })
      expect(await open()).toEqual([[cora, day(60), null]])
    })

    it('stays where there are more seats, or nobody says how many', async () => {
      const [ben, cora] = [await somebody('ben'), await somebody('cora')]
      for (const said of [[], [{ ...one, seats: undefined }], [{ ...one, seats: 3 }]]) {
        documents.said = said
        await database.pool.query('delete from id_positions_held')
        await database.pool.query('delete from id_election_results')
        await byHand(ben, day(20))
        await tell({ takesOffice: [elected(cora)] })
        expect(await open()).toEqual([[cora, TODAY, null], [ben, day(20), null]])
      }
    })

    it('stays where a result elects nobody, and where they have begun by then', async () => {
      documents.said = [one]
      const [ann, ben, cora] = [await somebody('ann'), await somebody('ben'), await somebody('cora')]
      await byHand(ann, day(-10))
      await byHand(ben, day(20))
      await tell({ leavesOffice: [{ account: ann, how: 'Resigned' }] })
      expect(await open()).toEqual([[ben, day(20), null]])
      await database.pool.query('delete from id_positions_held')
      await byHand(ben, day(-1))
      await tell({ uid: 'annual-2', takesOffice: [elected(cora)] })
      expect(await open()).toEqual([[ben, day(-1), null], [cora, TODAY, null]])
    })
  })

  describe('what was given by hand after a meeting that is only told now', () => {
    const one = { id: 'secretary', title: 'Secretary', elected: true, on: ['officers'], seats: 1 }
    const old = (more: Partial<Result> = {}) => ({ uid: 'old', meeting: { ...result().meeting, name: 'Annual meeting two years ago', heldOn: day(-730) }, ...more })

    it('is as it was, with one seat too: that meeting knew nothing of it', async () => {
      documents.said = [one]
      const [ann, ben, cora] = [await somebody('ann'), await somebody('ben'), await somebody('cora')]
      await send('members', 'foundingpositions', { positions: [{ email: 'dee@example.com', position: SECRETARY }] })
      const hers = await byHand(ann, day(-10))
      await inTransaction((tx) => on.handOver(tx, TENANT, { id: hers, account: ben, position: SECRETARY, from: day(20), until: null, by: null }))
      await tell(old({ takesOffice: [elected(cora, { from: day(-730), until: day(-365) })] }))
      expect((await open()).filter(([account]) => account !== cora)).toEqual([[ann, day(-10), day(20)], [ben, day(20), null]])
      expect((await on.waitingAt(await on.db(), TENANT)).map(({ email }) => email)).toEqual(['dee@example.com'])
      // One that was held since is another matter.
      await tell({ uid: 'annual-2', takesOffice: [elected(cora)], leavesOffice: [{ account: ann, how: 'TermOver' }] })
      expect((await open()).map(([account]) => account)).not.toContain(ben)
      expect(await on.waitingAt(await on.db(), TENANT)).toEqual([])
    })

    it('is as it was also for one whom that meeting elected or had leave, with any number of seats', async () => {
      const [ann, ben] = [await somebody('ann'), await somebody('ben')]
      for (const said of [[], [one], [{ ...one, seats: 3 }]]) {
        documents.said = said
        for (const table of ['id_positions_held', 'id_election_results']) await database.pool.query(`delete from ${table}`)
        for (const who of [ann, ben]) await byHand(who, day(20))
        await tell(old({ takesOffice: [elected(ann, { from: day(-730), until: day(-365) })], leavesOffice: [{ account: ben, how: 'Resigned' }] }))
        expect((await open()).sort(), JSON.stringify(said)).toEqual([[ann, day(20), null], [ben, day(20), null]].sort())
      }
      // What has begun is over, whenever it was written down: minutes are most often told after somebody did that.
      await database.pool.query('delete from id_positions_held')
      await byHand(ben, day(-800))
      await tell(old({ uid: 'older', leavesOffice: [{ account: ben, how: 'Resigned' }] }))
      expect(await open()).toEqual([])
      // Not what began since that meeting, and was written down since.
      await byHand(ben, day(-100))
      await tell(old({ uid: 'oldest', leavesOffice: [{ account: ben, how: 'Resigned' }] }))
      expect(await open()).toEqual([[ben, day(-100), null]])
    })

    it('is history where the term it elected somebody for was over as it was told, and gives nobody anything', async () => {
      const [ann, ben, cora] = [await somebody('ann'), await somebody('ben'), await somebody('cora')]
      for (const said of [[], [one], [{ ...one, seats: 3 }]]) {
        documents.said = said
        for (const table of ['id_positions_held', 'id_election_results']) await database.pool.query(`delete from ${table}`)
        await byHand(ben, day(-300))
        await told()
        const past = elected(ann, { from: day(-730), until: day(-365) })
        const { body } = await tell(old({ takesOffice: [past] }))
        expect(body.status.holders.map(({ account }) => account)).toEqual([ben])
        expect([await open(), await roles(ann), await told()], JSON.stringify(said)).toEqual([[[ben, day(-300), null]], [], []])
        const history = async () => (await on.historyOf(await on.db(), TENANT, 'secretary')).filter(({ account }) => account === ann).map(({ from, left, takenBackAt }) => [from, left?.on, left?.how, left?.meeting?.name, takenBackAt !== null])
        expect(await history()).toEqual([[day(-730), day(-364), 'term_over', 'Annual meeting two years ago', false]])
        // The minutes of the next one had her go on for some days more, and that is on record as they say.
        await tell({ uid: 'next', meeting: { ...result().meeting, heldOn: day(-360) }, leavesOffice: [{ account: ann, how: 'TermOver' }] })
        expect((await history())[0].slice(0, 2)).toEqual([day(-730), day(-360)])
        // Nor has she it until somebody else begins, where the next one is of now.
        await tell({ uid: 'next', revision: 2 })
        await tell({ uid: 'now', takesOffice: [elected(cora, { from: day(30) })], leavesOffice: [{ account: ann, how: 'TermOver' }] })
        expect((await open()).filter(([account]) => account === ann)).toEqual([])
      }
    })

    it('leaves whoever it elected what they have by hand since, and what they had all along', async () => {
      const ann = await somebody('ann')
      for (const from of [day(-900), day(-600), day(-100), null]) {
        for (const table of ['id_positions_held', 'id_election_results']) await database.pool.query(`delete from ${table}`)
        await byHand(ann, from)
        const now = await open()
        await tell(old({ takesOffice: [elected(ann, { from: day(-730), until: day(-365) })] }))
        expect(await open(), String(from)).toEqual(now)
      }
    })

    it('goes on past its last day where that was yet to come as it was told', async () => {
      const [ann, ben] = [await somebody('ann'), await somebody('ben')]
      await tell({ takesOffice: [elected(ann, { until: day(10) })] })
      await passed(20)
      expect(await holds()).toEqual([[ann, 'secretary']])
      // Also for whoever it was all along, by a correction of it.
      await tell({ revision: 2, takesOffice: [elected(ben, { from: day(-20), until: day(-10) })] })
      expect(await holds()).toEqual([[ben, 'secretary']])
    })
  })

  describe('somebody who has a position by hand and is elected to it', () => {
    const elsewhere = (heldOn: string) => ({ ...result().meeting, heldOn })

    it('is there once: the elected term is the one they have', async () => {
      const ann = await somebody('ann')
      for (const [from, theirs] of [[day(-1), day(-7)], [day(-7), day(-7)], [day(20), day(-7)], [day(20), day(20)], [day(10), day(20)], [day(400), day(-7)]] as const) {
        const about = `${from} ${theirs}`
        for (const table of ['id_positions_held', 'id_election_results', 'id_signals']) await database.pool.query(`delete from ${table}`)
        await byHand(ann, from)
        await tell({ meeting: elsewhere(day(-7)), takesOffice: [elected(ann, { from: theirs, until: day(700) })] })
        const both = await open()
        // One that begins sooner by hand goes on until the other does.
        expect(both, about).toEqual(from < theirs ? [[ann, from, theirs], [ann, theirs, null]] : [[ann, theirs, null]])
        await passed(500)
        await inTransaction((tx) => on.tellOfToday(tx, TENANT))
        expect(await holds(), about).toEqual([[ann, 'secretary']])
        expect((await told()).filter(([to]) => to === 'members').at(-1), about).toEqual(['members', ann, { positions: 1 }])
        // Taken back, it is as it was by hand.
        await tell({ revision: 2, meeting: elsewhere(day(-507)) })
        expect((await open()).map(([account]) => account), about).toEqual([ann])
      }
    })

    it('has what they were given since a meeting had them leave', async () => {
      const [ann, ben] = [await somebody('ann'), await somebody('ben')]
      await byHand(ann, day(-100))
      // Both told now, the later one first.
      await tell({ uid: 'left', meeting: elsewhere(day(-300)), takesOffice: [elected(ben, { from: day(-300), until: day(-200) })], leavesOffice: [{ account: ann, how: 'Resigned' }] })
      await tell({ uid: 'came', meeting: elsewhere(day(-700)), takesOffice: [elected(ann, { from: day(-700), until: null })] })
      expect(await open()).toEqual([[ann, day(-100), null]])
    })

    it('counts as one position for whoever keeps the membership, however often it is written down', async () => {
      const ann = await somebody('ann')
      await byHand(ann, day(-10))
      await byHand(ann, day(-5))
      expect((await told()).filter(([to]) => to === 'members')).toEqual([['members', ann, { positions: 1 }]])
    })
  })

  describe('a position by another name than the documents have for it', () => {
    const CHAIR: SaidPosition = { id: 'president', title: 'Chair of the Board', elected: true, on: ['board'] }

    it('is theirs, by what it is called, whoever says something of it', async () => {
      documents.said = [CHAIR]
      const [ann, ben] = [await somebody('ann'), await somebody('ben')]
      const { body } = await send<api.FoundingPositions>('members', 'foundingpositions', { positions: [{ account: ann, position: { id: 'chair-of-the-board', title: 'chair of the board' } }] })
      expect(body.status.positions).toEqual(['Given'])
      expect(await review()).toMatchObject([{ account: ann, position: { id: 'president', title: 'Chair of the Board' } }])
      const { body: said } = await tell({ position: { id: 'chair-of-the-board', title: 'Chair of the Board' }, takesOffice: [elected(ben)], leavesOffice: [{ account: ann, how: 'TermOver' }] })
      expect(said.status.holders).toMatchObject([{ account: ben }])
      expect(await holds()).toEqual([[ben, 'president']])
    })

    it('stays what it is where it was there before the documents had one of that title', async () => {
      const [ann, ben, cora] = [await somebody('ann'), await somebody('ben'), await somebody('cora')]
      const before = { id: 'chair-of-the-board', title: 'Chair of the board' }
      await send('members', 'foundingpositions', { positions: [{ account: ann, position: before }, { email: 'dee@example.com', position: before }] })
      await tell({ position: before, takesOffice: [elected(ben)] })
      for (const said of [[CHAIR], [{ ...CHAIR, id: 'garden-committee-chair' }], [CHAIR]]) {
        documents.said = said
        expect((await holds()).sort()).toEqual([[ann, before.id], [ben, before.id]].sort())
      }
      expect((await on.waitingAt(await on.db(), TENANT)).map(({ position }) => position.id)).toEqual([before.id])
      // By its own name a meeting has them leave it, and by the documents' somebody is elected to the other.
      await tell({ uid: 'next', position: before, leavesOffice: [ann, ben].map((account) => ({ account, how: 'TermOver' })) })
      await tell({ uid: 'theirs', position: { id: 'president', title: 'Chair of the Board' }, takesOffice: [elected(cora)] })
      expect(await holds()).toEqual([[cora, 'president']])
    })

    it('is one that the documents had just before, and nobody’s that was there already', async () => {
      const chair = (id: string): SaidPosition => ({ id, title: 'Chair', elected: true, on: ['officers'] })
      const [garden, tools, president] = [chair('garden-committee-chair'), chair('tools-committee-chair'), { ...chair('president'), title: 'President' }]
      const [ann, ben] = [await somebody('ann'), await somebody('ben')]
      const from = async (...readings: SaidPosition[][]) => {
        const seen = []
        for (const said of readings) {
          documents.said = said
          seen.push((await holds()).sort())
        }
        return seen
      }
      const anew = async () => {
        for (const table of ['id_position_names', 'id_positions_held', 'id_election_results']) await database.pool.query(`delete from ${table}`)
      }
      // Gone at one reading, and another committee's comes at the next.
      await from([garden, president])
      await tell({ position: { id: garden.id, title: 'Chair' }, takesOffice: [elected(ann)] })
      expect(await from([president], [president, tools], [tools])).toEqual(Array.from({ length: 3 }, () => [[ann, garden.id]]))
      // The one comes as the other goes, and somebody has that one already.
      await anew()
      await from([chair('chair')])
      await tell({ uid: 'a', position: { id: 'chair', title: 'Chair' }, takesOffice: [elected(ann)] })
      await tell({ uid: 'b', position: { id: tools.id, title: 'Chair' }, takesOffice: [elected(ben)] })
      const two = [[ann, 'chair'], [ben, tools.id]].sort()
      expect(await from([chair('chair')], [tools])).toEqual([two, two])
      // Two come that it could be, or two go.
      await anew()
      await from([garden])
      await tell({ position: { id: garden.id, title: 'Chair' }, takesOffice: [elected(ann)] })
      expect(await from([tools, chair('head-of-the-garden')])).toEqual([[[ann, garden.id]]])
      await anew()
      await from([garden, tools])
      await tell({ position: { id: garden.id, title: 'Chair' }, takesOffice: [elected(ann)] })
      expect(await from([chair('chair')])).toEqual([[[ann, garden.id]]])
      // One comes as the other goes, and both were there before.
      await anew()
      await from([garden, tools], [garden])
      await tell({ position: { id: garden.id, title: 'Chair' }, takesOffice: [elected(ann)] })
      expect(await from([tools])).toEqual([[[ann, garden.id]]])
      // One comes as one goes: that one it is.
      await anew()
      await from([garden, tools])
      await tell({ position: { id: garden.id, title: 'Chair' }, takesOffice: [elected(ann)] })
      expect(await from([chair('head-of-the-garden'), tools])).toEqual([[[ann, 'head-of-the-garden']]])
      // And back, as it was.
      expect(await from([garden, tools])).toEqual([[[ann, garden.id]]])
    })

    it('is one of its own beside another that is called the same, also once the documents have it no more', async () => {
      const [garden, tools]: SaidPosition[] = ['garden', 'tools'].map((committee) => ({ id: `${committee}-committee-chair`, title: 'Chair', elected: true, on: [`committee:${committee}`] }))
      documents.said = [garden, tools]
      const [ann, ben] = [await somebody('ann'), await somebody('ben')]
      await tell({ uid: 'garden', position: { id: garden.id, title: 'Chair' }, takesOffice: [elected(ann)] })
      await tell({ uid: 'tools', position: { id: tools.id, title: 'Chair' }, takesOffice: [elected(ben)] })
      const both = [[ann, garden.id], [ben, tools.id]].sort()
      expect((await holds()).sort()).toEqual(both)
      for (const said of [[garden], [tools], [garden, tools], [{ ...garden, id: 'chair-of-the-garden-committee' }, tools]]) {
        documents.said = said
        expect((await holds()).map(([account]) => account).sort(), JSON.stringify(said)).toEqual([ann, ben].sort())
        expect(new Set((await holds()).map(([, position]) => position)).size, JSON.stringify(said)).toBe(2)
      }
      documents.said = [garden, tools]
      expect((await holds()).find(([account]) => account === ben)).toEqual([ben, tools.id])
      // By their title alone, nobody can say which of the two is meant.
      const cora = await somebody('cora')
      await tell({ uid: 'which', position: { id: 'chair', title: 'Chair' }, takesOffice: [elected(cora)] })
      expect((await holds()).find(([account]) => account === cora)).toEqual([cora, 'chair'])
    })

    it('is not the one that is called the same, where it goes by a name of its own', async () => {
      documents.said = [{ id: 'chair', title: 'Chair', elected: true, on: ['officers'], seats: 1 }]
      const [ann, ben] = [await somebody('ann'), await somebody('ben')]
      await tell({ takesOffice: [elected(ann)], position: { id: 'chair', title: 'Chair' } })
      await tell({ uid: 'tools', takesOffice: [elected(ben)], position: { id: 'tool-committee-chair', title: 'Chair' } })
      for (let time = 0; time < 2; time += 1) expect((await holds()).sort()).toEqual([[ann, 'chair'], [ben, 'tool-committee-chair']].sort())
    })

    it('is written down as it is first read, and not again for reading it once more', async () => {
      // Also where two of the documents have one each by the same name, called something else.
      documents.said = [{ id: 'chair', title: 'Chair', elected: true, on: ['officers'] }, { id: 'chair', title: 'Chairperson', elected: true, on: ['board'] }]
      const written = async () => {
        await review()
        return (await database.pool.query('select id, title, xmin::text from id_position_names')).rows
      }
      const once = await written()
      expect(once).toMatchObject([{ id: 'chair', title: 'Chair' }])
      expect(await written()).toEqual(once)
    })

    it('goes by the new name that the documents have for it, and nobody is signed out for that', async () => {
      const [before, after]: SaidPosition[] = ['chair', 'president'].map((id) => ({ id, title: 'President', elected: true, on: ['officers'], seats: 1 }))
      documents.said = [before]
      const ann = await somebody('ann')
      await tell({ position: { id: 'chair', title: 'President' }, takesOffice: [elected(ann)] })
      expect(await holds()).toEqual([[ann, 'chair']])
      await told()
      // Also back and forth, as where two deployments of one site have other documents.
      for (const said of [after, before, after]) {
        documents.said = [said]
        expect(await holds()).toEqual([[ann, said.id]])
        expect(await told()).toEqual([['members', ann, { positions: 1 }]])
      }
      expect(await holds()).toEqual([[ann, 'president']])
      expect(await told()).toEqual([])
      // What is said of it by the name it had then is of this one.
      const { body } = await tell({ revision: 2, position: { id: 'chair', title: 'President' }, takesOffice: [elected(ann, { until: day(700) })] })
      expect(body.status.holders).toMatchObject([{ account: ann, until: day(700) }])
      expect(await holds()).toEqual([[ann, 'president']])
    })
  })

  describe('what never began', () => {
    const FROM = '2027-03-01'
    const left = (on: string, timestamp: string, heldOn?: string) => ({ on, timestamp, meeting: heldOn === undefined ? null : { heldOn } })

    it('is what was over before its first day came', () => {
      expect(neverBegan(FROM, left(FROM, '2027-02-10T12:00:00Z'))).toBe(true)
      expect(neverBegan(FROM, left('2027-02-10', '2027-02-10T12:00:00Z'))).toBe(true)
      // Told of late, and decided before.
      expect(neverBegan(FROM, left(FROM, '2027-04-01T12:00:00Z', '2027-02-20'))).toBe(true)
    })

    it('is not what somebody had for a day, or a part of one', () => {
      expect(neverBegan(FROM, left(FROM, '2027-03-01T12:00:00Z'))).toBe(false)
      // It is that day somewhere already.
      expect(neverBegan(FROM, left(FROM, '2027-02-28T10:00:00Z'))).toBe(false)
      expect(neverBegan(FROM, left(FROM, '2027-03-05T12:00:00Z', FROM))).toBe(false)
      expect(neverBegan(FROM, left('2027-03-02', '2027-02-10T12:00:00Z'))).toBe(false)
      expect(neverBegan(null, left('2027-02-10', '2027-02-10T12:00:00Z'))).toBe(false)
    })
  })

  describe('another organization on this deployment', () => {
    const OTHER = 'other.test'
    const theirs = async (name: string) => (await on.proveEmail(await on.db(), OTHER, `${name}@example.com`)).account.id

    it('has nobody named in a result, nor in what is handed over', async () => {
      const [ann, dora] = [await somebody('ann'), await theirs('dora')]
      for (const spec of [{ takesOffice: [elected(dora)] }, { takesOffice: [elected(ann)], leavesOffice: [{ account: dora, how: 'Removed' as const }] }]) {
        const { code, body } = await tell(spec)
        expect([code, (body as unknown as api.Status).details?.causes?.map(({ reason }) => reason)]).toEqual([422, ['AccountNotHere']])
      }
      expect((await send('members', 'foundingpositions', { positions: [{ account: dora, position: SECRETARY }] })).code).toBe(422)
      expect(await holds()).toEqual([])
      expect((await on.positionSiteOf(await on.db(), TENANT)).meetingsSince).toBeNull()
    })

    it('has the same positions of its own, which change with nothing here', async () => {
      const [ann, dora, evan] = [await somebody('ann'), await theirs('dora'), await theirs('evan')]
      const database = await on.db()
      const meeting = { body: 'membership', name: 'Theirs', heldOn: TODAY, url: 'https://other.test/m' }
      const take = (uid: string, account: string) => inTransaction((tx) => on.tellResult(tx, OTHER, { uid, revision: 1, position: SECRETARY, oneSeat: true, meeting, takes: [{ account, how: 'elected', from: TODAY, until: null }], leaves: [] }))
      await inTransaction((tx) => on.takeFounding(tx, OTHER, [{ email: 'cora@example.com', position: TREASURER, from: null, until: null }, { account: evan, position: TREASURER, from: null, until: null }]))
      await byHand(ann, day(20), TREASURER)
      // By the very name that a result has here.
      await tell({ takesOffice: [elected(ann)] })
      await take('annual-1', dora)
      const at = async (tenant: string) => (await on.holdersToCome(database, tenant)).map(({ account, position }) => [account, position.id])
      expect((await at(TENANT)).sort()).toEqual([[ann, 'secretary'], [ann, 'treasurer']].sort())
      expect((await at(OTHER)).sort()).toEqual([[dora, 'secretary'], [evan, 'treasurer']].sort())
      expect(await review({ accounts: [dora, evan] })).toEqual([])
      expect((await on.historyOf(database, TENANT, 'treasurer')).map(({ account }) => account)).toEqual([ann])

      // What waits there waits for nobody who proves the same address here.
      const cora = (await on.proveEmail(database, TENANT, 'cora@example.com')).account.id
      expect(await review({ accounts: [cora] })).toEqual([])
      expect((await on.waitingAt(database, OTHER)).map(({ email }) => email)).toEqual(['cora@example.com'])
      const theirCora = (await on.proveEmail(database, OTHER, 'cora@example.com')).account.id
      expect(await at(OTHER)).toContainEqual([theirCora, 'treasurer'])
      // Taken back there, it stays here.
      await inTransaction((tx) => on.tellResult(tx, OTHER, { uid: 'annual-1', revision: 2, position: SECRETARY, oneSeat: true, meeting, takes: [], leaves: [] }))
      expect(await holds()).toContainEqual([ann, 'secretary'])
    })
  })

  describe('whoever asks', () => {
    it('is a service that goes by it, and hears of everybody or of these', async () => {
      const [ann, ben] = [await somebody('ann'), await somebody('ben')]
      await tell({ takesOffice: [elected(ann)] })
      await tell({ uid: 'annual-2', position: TREASURER, takesOffice: [elected(ben, { until: null })] })
      for (const as of ['members', 'meetings', 'procedure'] as const) expect(await review({}, as)).toHaveLength(2)
      expect((await send('training', 'positionreviews', {})).code).toBe(401)
      expect((await send('members', 'positionreviews', {}, { key: 'training' })).code).toBe(401)
      expect(await review({ accounts: [] })).toEqual([])
      expect(await review({ accounts: [ben, 'nobody'] })).toEqual([
        { account: ben, from: TODAY, until: null, position: TREASURER, knownSince: expect.any(String), meeting: { body: 'membership', name: 'Annual meeting', heldOn: TODAY, url: `${origin}/meetings/m/k7m2qp` } },
      ])
    })
  })

  describe('what was so before', () => {
    const found = (positions: object[], as: Name = 'members') => send<api.FoundingPositions>(as, 'foundingpositions', { positions })

    it('is handed over once, by the service that keeps the membership', async () => {
      const ann = await somebody('ann')
      expect((await found([{ account: ann, position: SECRETARY }], 'meetings')).code).toBe(401)
      expect((await found([{ position: SECRETARY }])).code).toBe(422)
      expect((await found([{ account: ann, email: 'ann@example.com', position: SECRETARY }])).code).toBe(422)
      expect((await found([{ account: ann, position: SECRETARY }, { account: 'nobody', position: SECRETARY }])).body).toMatchObject({ code: 422, details: { causes: [{ field: 'spec.positions.1.account', reason: 'AccountNotHere' }] } })
      expect(await holds()).toEqual([])

      const { code, body } = await found([{ account: ann, position: SECRETARY, from: '2025-03-01', until: '2027-02-28' }, { email: 'Ann@example.com', position: TREASURER }, { email: 'later@example.com', position: TREASURER }])
      expect(code).toBe(201)
      expect(body.status.positions).toEqual(['Given', 'Given', 'Waiting'])
      expect(await review()).toMatchObject([{ account: ann, position: TREASURER, from: null, until: null }, { account: ann, position: SECRETARY, from: '2025-03-01', until: '2027-02-28', meeting: null }])

      const again = await found([{ account: ann, position: { id: 'president', title: 'President' } }])
      expect(again.body).toMatchObject({ code: 409, reason: 'AlreadyExists' })
      expect(await holds()).toHaveLength(2)
    })

    it('leaves alone what was given here already', async () => {
      const [ann, ben] = [await somebody('ann'), await somebody('ben')]
      await tell({ takesOffice: [elected(ann)] })
      const { body } = await found([{ account: ben, position: SECRETARY }, { account: ben, position: TREASURER }])
      expect(body.status.positions).toEqual(['Kept', 'Given'])
      expect(await holds()).toEqual([[ben, 'treasurer'], [ann, 'secretary']])
    })

    it('leaves out only whoever was given it here already, where more than one has it', async () => {
      const DIRECTOR = { id: 'director', title: 'Director' }
      const [ann, ben, cora] = [await somebody('ann'), await somebody('ben'), await somebody('cora')]
      const those = [{ account: ann, position: DIRECTOR }, { account: ben, position: DIRECTOR }, { email: 'cora@example.com', position: DIRECTOR }, { email: 'dee@example.com', position: DIRECTOR }]
      const said = (seats?: number): SaidPosition => ({ ...DIRECTOR, elected: true, on: ['board'], ...(seats === undefined ? {} : { seats }) })
      for (const [documented, became] of [
        [[], ['Kept', 'Given', 'Given', 'Waiting']],
        [[said()], ['Kept', 'Given', 'Given', 'Waiting']],
        [[said(5)], ['Kept', 'Given', 'Given', 'Waiting']],
        [[said(1)], ['Kept', 'Kept', 'Kept', 'Kept']],
      ] as const) {
        documents.said = [...documented]
        await database.pool.query('delete from id_position_sites')
        for (const table of ['id_positions_held', 'id_positions_waiting']) await database.pool.query(`delete from ${table}`)
        await byHand(ann, day(-10), DIRECTOR)
        expect((await found(those)).body.status.positions, JSON.stringify(documented)).toEqual(became)
        expect((await holds()).map(([account]) => account).sort()).toEqual((became[1] === 'Given' ? [ann, ben, cora] : [ann]).sort())
      }
    })

    it('waits for an address, whoever proves it, and is not theirs who only typed it', async () => {
      await found([{ email: 'cora@example.com', position: SECRETARY }])
      expect(await holds()).toEqual([])
      const typed = (await on.createAccount(await on.db(), TENANT, { email: 'cora@example.com', locale: 'en' }))!
      expect(await holds()).toEqual([])
      const { account } = await on.proveEmail(await on.db(), TENANT, 'CORA@example.com')
      expect(account.id).toBe(typed.id)
      expect(await holds()).toEqual([[account.id, 'secretary']])
      expect(await on.waitingAt(await on.db(), TENANT)).toEqual([])
      expect(await told()).toEqual([['members', account.id, { positions: 1 }]])
    })

    it('waits no longer once somebody else has the one seat there is', async () => {
      documents.said = [{ ...SECRETARY, elected: true, on: ['officers'], seats: 1 }]
      const ann = await somebody('ann')
      await found([{ email: 'cora@example.com', position: SECRETARY }, { email: 'cora@example.com', position: TREASURER }])
      await tell({ leavesOffice: [{ account: ann, how: 'Resigned' }] })
      expect(await on.waitingAt(await on.db(), TENANT)).toHaveLength(2)
      await tell({ uid: 'annual-2', takesOffice: [elected(ann)] })
      const { account } = await on.proveEmail(await on.db(), TENANT, 'cora@example.com')
      expect((await holds()).sort()).toEqual([[ann, 'secretary'], [account.id, 'treasurer']].sort())
    })

    it('goes on waiting where there are more seats, or nobody says how many', async () => {
      const DIRECTOR = { id: 'director', title: 'Director' }
      const [ann, ...emails] = [await somebody('ann'), 'ben@example.com', 'cora@example.com', 'dee@example.com']
      for (const said of [[], [{ ...DIRECTOR, elected: true, on: ['board'], seats: 5 }]]) {
        documents.said = said
        await database.pool.query('delete from id_position_sites')
        await found(emails.map((email) => ({ email, position: DIRECTOR })))
        await tell({ uid: `annual-${said.length}`, position: DIRECTOR, takesOffice: [elected(ann)] })
        expect((await on.waitingAt(await on.db(), TENANT)).map(({ email }) => email).sort()).toEqual(emails)
        const { account } = await on.proveEmail(await on.db(), TENANT, 'ben@example.com')
        expect((await holds()).sort()).toEqual([[ann, 'director'], [account.id, 'director']].sort())
        for (const table of ['id_positions_held', 'id_positions_waiting', 'id_election_results']) await database.pool.query(`delete from ${table}`)
        await database.pool.query(`delete from id_accounts where id = $1`, [account.id])
      }
    })

    it('has whoever proves an address wait while it is handed over, and is handed over after them', async () => {
      const database = await on.db()
      /** What a transaction holds for the site, once this is done in it. */
      const locksOf = (act: (tx: Transaction) => Promise<unknown>) =>
        database.transaction(async (tx) => {
          await act(tx)
          const { rows } = (await tx.execute(sql`select objid::text as what, mode from pg_locks where locktype = 'advisory' and granted order by mode`)) as unknown as { rows: { what: string; mode: string }[] }
          return rows
        })
      const [{ what, mode }] = await locksOf((tx) => on.takeFounding(tx, TENANT, []))
      expect(mode).toBe('ExclusiveLock')
      // Whoever holds it like this waits for whoever has it like that, and the other way: an account made with the address, or one that is there.
      const typed = (await on.createAccount(database, TENANT, { email: 'typed@example.com', locale: 'en' }))!
      const proofs: Record<string, (tx: Transaction) => Promise<unknown>> = {
        'a new account': (tx) => on.proveEmail(tx as unknown as Database, TENANT, 'new@example.com'),
        'one that was typed': (tx) => on.proveEmail(tx as unknown as Database, TENANT, 'typed@example.com'),
        'by the link': (tx) => on.verifyEmail(tx, TENANT, typed.id, 'typed@example.com'),
      }
      for (const [which, proof] of Object.entries(proofs)) expect(await locksOf(proof), which).toEqual([{ what, mode: 'ShareLock' }])
      // Before their account is held, or the two would wait for each other.
      const asked: string[] = []
      await database.transaction(async (tx) => {
        const seen = new Proxy(tx, { get: (of, name) => (typeof name === 'string' && ['execute', 'select', 'insert', 'update'].includes(name) && asked.push(name), Reflect.get(of, name)) })
        await on.verifyEmail({ transaction: (act: (tx: Transaction) => Promise<unknown>) => act(seen as unknown as Transaction) } as unknown as Database, TENANT, typed.id, 'typed@example.com')
      })
      expect(asked[0]).toBe('execute')
    })
  })

  describe('while the documents can’t be asked', () => {
    it('nothing is taken or answered, and each says so of itself', async () => {
      const ann = await somebody('ann')
      documents.isAway = true
      const asked = {
        electionresults: ['meetings', result({ takesOffice: [elected(ann)] })],
        positionreviews: ['members', {}],
        foundingpositions: ['members', { positions: [{ account: ann, position: SECRETARY }] }],
      } as const satisfies Record<keyof typeof TYPES, readonly [Name, object]>
      for (const [resource, [as, spec]] of Object.entries(asked)) {
        expect((await send(as, resource as keyof typeof TYPES, spec)).code, resource).toBe(503)
        expect(on.ROUTES.find(({ path }) => path === resource)!.responses[503], resource).toBeDefined()
      }
      for (const operation of ['createPositionAssignment', 'listHeldPositions', 'readDetailAccess']) expect(on.ROUTES.find(({ operationId }) => operationId === operation)!.responses[503], operation).toBeDefined()
      documents.isAway = false
      expect(await holds()).toEqual([])
      expect((await send('members', 'foundingpositions', asked.foundingpositions[1])).code).toBe(201)
    })
  })

  describe('the roles every service goes by', () => {
    it('have what somebody holds, each once, as long as they are a member and not on hold', async () => {
      const all = await Promise.all(['active', 'probationary', 'lapsed', 'suspended', 'advisor', null].map(async (status) => [status, await somebody(`is-${status}`, { status, roles: ['secretary', 'Tool Committee'] })] as const))
      await tell({ takesOffice: all.map(([, account]) => elected(account)) })
      const has = Object.fromEntries(await Promise.all(all.map(async ([status, account]) => [status, await roles(account)])))
      expect(has).toEqual({ active: ['Secretary', 'Tool Committee'], probationary: ['Secretary', 'Tool Committee'], lapsed: ['secretary', 'Tool Committee'], suspended: ['secretary', 'Tool Committee'], advisor: ['secretary', 'Tool Committee'], null: [] })
    })

    it('leave out what was known of a position before, once that was handed over', async () => {
      const [ann, ben, olu] = [await somebody('ann', { roles: ['The Secretary', 'Officers', 'Tool Committee'] }), await somebody('ben', { status: 'lapsed', roles: ['Secretary'] }), await somebody('olu', { status: 'organizer', roles: ['officers'] })]
      expect(await roles(ann)).toEqual(['The Secretary', 'Officers', 'Tool Committee'])
      await send('members', 'foundingpositions', { positions: [{ account: ann, position: SECRETARY }] })
      expect(await roles(ann)).toEqual(['Secretary', 'Tool Committee'])
      expect(await roles(ben)).toEqual([])
      expect(await roles(olu)).toEqual(['officers'])
      await tell({ leavesOffice: [{ account: ann, how: 'Resigned' }] })
      expect(await roles(ann)).toEqual(['Tool Committee'])
    })

    it('are nobody’s to say while the service that keeps the membership is away', async () => {
      const ann = await somebody('ann')
      await tell({ takesOffice: [elected(ann)] })
      isAway = true
      expect(await roles(ann)).toBeUndefined()
    })
  })

  describe('what the services are told', () => {
    it('is every change to the one that keeps the membership, also where the number stays the same', async () => {
      const [ann, ben] = [await somebody('ann', { shares: ['procedure', 'training'] }), await somebody('ben', { shares: [] })]
      await tell({ takesOffice: [elected(ann)] })
      const both = [['members', ann, { positions: 1 }], ['procedure', ann, 'sessions-ended'], ['training', ann, 'sessions-ended']]
      expect(await told()).toEqual(both)
      // Secretary until now, and treasurer from now on: one position as before, and another one.
      await tell({ revision: 2, position: TREASURER, takesOffice: [elected(ann)] })
      expect(await told()).toEqual(both)
      await tell({ uid: 'annual-2', takesOffice: [elected(ben)] })
      expect(await told()).toEqual([['members', ben, { positions: 1 }]])
      expect(await told()).toEqual([])
    })

    it('is a position that is handed over by hand, as the one change that it is', async () => {
      const [ann, ben] = [await somebody('ann'), await somebody('ben')]
      const given = { position: SECRETARY, until: null, by: null }
      const hers = await inTransaction((tx) => on.give(tx, TENANT, { ...given, account: ann, from: day(-30) }))
      await told()
      expect(await inTransaction((tx) => on.handOver(tx, TENANT, { ...given, id: hers, account: ben, from: null }))).toBe(true)
      expect(await holds()).toEqual([[ben, 'secretary']])
      const sorted = (all: unknown[][]) => all.sort((one, other) => (JSON.stringify(one) < JSON.stringify(other) ? -1 : 1))
      expect(await told()).toEqual(sorted([['members', ann, { positions: 0 }], ['members', ben, { positions: 1 }], ['procedure', ann, 'sessions-ended'], ['procedure', ben, 'sessions-ended']]))
      // Theirs is over, and nobody follows it twice.
      expect(await inTransaction((tx) => on.handOver(tx, TENANT, { ...given, id: hers, account: ann, from: null }))).toBe(false)
      // A new term for the same one is a change to whoever keeps the membership, and nobody's session ends for it.
      const [{ id }] = await on.holdersNow(await on.db(), TENANT)
      await inTransaction((tx) => on.handOver(tx, TENANT, { ...given, id, account: ben, from: null, until: day(300) }))
      expect(await review()).toMatchObject([{ account: ben, until: day(300) }])
      expect(await told()).toEqual([['members', ben, { positions: 1 }]])
    })
  })

  it('is nobody’s any more who has their account from somebody else, or none', async () => {
    const typed = (await on.createAccount(await on.db(), TENANT, { email: 'dee@example.com', locale: 'en' }))!
    await tell({ takesOffice: [elected(typed.id)] })
    expect(await holds()).toEqual([[typed.id, 'secretary']])
    await told()
    await on.proveEmail(await on.db(), TENANT, 'dee@example.com')
    expect(await holds()).toEqual([])
    const once = [{ account: null, how: 'elected', takenBackAt: null, meeting: { name: 'Annual meeting' } }]
    expect(await on.historyOf(await on.db(), TENANT, 'secretary')).toMatchObject(once)

    // The meeting meant whoever had the account then: no correction gives it to whoever has it now, and it stays on record once.
    for (const revision of [2, 3]) expect((await tell({ revision, takesOffice: [elected(typed.id)] })).body.status).toEqual({ revision, holders: [] })
    expect(await holds()).toEqual([])
    expect(await on.historyOf(await on.db(), TENANT, 'secretary')).toHaveLength(1)
    expect(await on.historyOf(await on.db(), TENANT, 'secretary')).toMatchObject(once)
    // Nor does a meeting that is told of late, whose others have what they were elected to.
    const fay = await somebody('fay')
    const meeting = { ...result().meeting, heldOn: day(-9) }
    await tell({ uid: 'late', position: { id: 'director', title: 'Director' }, meeting, takesOffice: [elected(typed.id, { from: day(-9) }), elected(fay, { from: day(-9) })] })
    expect(await holds()).toEqual([[fay, 'director']])
    // Elected since, it is theirs as anybody's would be.
    await tell({ uid: 'since', position: TREASURER, takesOffice: [elected(typed.id)] })
    expect(await holds()).toEqual(expect.arrayContaining([[typed.id, 'treasurer']]))
    await tell({ uid: 'since', revision: 2, position: TREASURER })

    const gone = (await on.createAccount(await on.db(), TENANT, { email: 'eli@example.com', locale: 'en' }))!
    const KEEPER = { id: 'records-keeper', title: 'Records Keeper' }
    await tell({ uid: 'annual-2', position: KEEPER, takesOffice: [elected(gone.id)] })
    await (await on.db()).transaction((tx) => on.deleteUnused(tx, TENANT, gone.id))
    expect(await on.historyOf(await on.db(), TENANT, KEEPER.id)).toMatchObject([{ account: null, how: 'elected' }])
    expect(await holds()).toEqual([[fay, 'director']])
  })
})
