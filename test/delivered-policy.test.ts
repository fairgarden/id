import { execFileSync, spawnSync } from 'node:child_process'
import { copyFileSync, mkdirSync, mkdtempSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { exportJWK, generateKeyPair, SignJWT, type JWK } from 'jose'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { siteFor } from '@fairgarden/id/lib/server/site'
import { createPolicy } from '@fairgarden/policy'
import { rebuild, type Rebuilt } from '@fairgarden/policy/build'
import { announcePolicy, answerBundleRequest, BUNDLES_PATH, DELIVERIES_PATH, readBundleRequest, type DeliveryStore } from '@fairgarden/policy/delivery'
import { ROOT, useDatabase } from './helpers/database'

/**
 * What this service asks, once procedure has delivered the documents: the same
 * as when it was deployed with them. A delivered policy has only what was asked
 * for, so whatever is left out can't be decided at all.
 */

const PROCEDURE = 'https://elm.example/procedure'
const site = siteFor('elm.example', { base: 'https://elm.example', name: 'FairGarden' })
const { tenant } = site

/** What 0.1.0-alpha.8 and those before it took in. */
const BEFORE = ['org/fairgarden/accounts']

const load = async () => {
  vi.resetModules()
  const [policy, deliveries, standards] = await Promise.all([
    import('@fairgarden/id/lib/server/policy'),
    import('@fairgarden/id/lib/server/policy-deliveries'),
    import('@fairgarden/id/lib/server/standards'),
  ])
  return { ...policy, ...deliveries, ...standards }
}
type App = Awaited<ReturnType<typeof load>>

// Building an organization's documents needs the opa CLI.
describe.skipIf(spawnSync(process.env.OPA ?? 'opa', ['version']).status !== 0)('a policy that procedure delivered', { timeout: 90_000 }, () => {
  const database = useDatabase()
  /** Where a release is deployed, with the policy it is deployed with. */
  let deployed: string
  /** The same of the release before, in the distribution before: its policy has no rules on positions yet. */
  let deployedBefore: string
  /** The one of these that a process is started in. */
  let at: string
  let key: { sign: JWK & { kid: string }; published: JWK }
  /** Which version of the documents is in force. */
  let version: number
  /** Whether the documents have no position at all. */
  let hasNone: boolean
  /** Whether procedure can be reached. */
  let isAway: boolean
  /** Until when procedure takes for a bundle, where a test holds it up. */
  let held: Promise<unknown> | undefined
  /** What each bundle that procedure was asked for was to have in it. */
  let asked: string[][]
  /** How often this service asked whether there is anything for it. */
  let asking: number
  let errors: ReturnType<typeof vi.spyOn>

  /** A site is deployed beside the service, with nothing of it in the environment. */
  const deploy = (base: string, ...more: string[]) => {
    const where = mkdtempSync(path.join(tmpdir(), 'deployed-'))
    mkdirSync(path.join(where, '.policy'))
    execFileSync(path.join(ROOT, 'node_modules', '.bin', 'fg-policy'), ['build', '--base', base, '--dir', 'examples/privacy', '--out', path.join(where, '.policy/policies.tar.gz'), '--minify', ...more], { cwd: ROOT, stdio: 'ignore' })
    return where
  }
  beforeAll(async () => {
    deployed = deploy('examples/services')
    const base = mkdtempSync(path.join(tmpdir(), 'services-'))
    for (const file of readdirSync(path.join(ROOT, 'examples/services'))) if (!/^(?:positions|bodies|position-keeping)\.rego$/.test(file)) copyFileSync(path.join(ROOT, 'examples/services', file), path.join(base, file))
    deployedBefore = deploy(base, '--release', '26.12.01-alpha.10')
    rmSync(base, { recursive: true, force: true })
    const pair = await generateKeyPair('ES256', { extractable: true })
    const named = { kid: 'procedure', alg: 'ES256' }
    key = { sign: { ...(await exportJWK(pair.privateKey)), ...named }, published: { ...(await exportJWK(pair.publicKey)), ...named } }
  }, 120_000)
  afterAll(() => [deployed, deployedBefore].forEach((where) => rmSync(where, { recursive: true, force: true })))

  /**
   * The documents as adopted since. The treasurer is called something else,
   * which tells them from those it was deployed with, and in a later version
   * something else again. That one has another number of days, too, for
   * whoever asks nothing of positions.
   */
  const withDocuments = async <T>(from: Uint8Array, of: number, act: (built: Rebuilt) => Promise<T>): Promise<T> => {
    const changed = (file: string, text: string) => {
      if (file.endsWith('/treasurer.position.rego')) return text.replaceAll('title: "Treasurer"', `title: "${of === 1 ? 'Bookkeeper' : `Bookkeeper ${of}`}"`)
      return of === 1 ? text : text.replace('"sharing-days": 365', `"sharing-days": ${100 + of}`)
    }
    const built = await rebuild({ from, change: (sources) => new Map([...sources].filter(([file]) => !(hasNone && file.endsWith('.position.rego'))).map(([file, text]) => [file, changed(file, text)])) })
    try {
      return await act(built)
    } finally {
      built.close()
    }
  }
  const adopted = (of: number) => new Date(Date.UTC(2026, 11, 27 + of, 12))

  /** Procedure, answering a service with what it asks for of the documents in force. */
  const answers = async (request: Request): Promise<Response> => {
    const wanted = (await readBundleRequest(request, { issuer: PROCEDURE, keys: [key.published] }))!
    const [of, until] = [version, held]
    asked.push(wanted.only)
    return withDocuments(wanted.from, of, async (built) => {
      const answer = answerBundleRequest({ base: built.from, version: of, adoptedAt: adopted(of), revision: built.revision, minified: await built.minified(wanted.only), whole: await built.whole() })
      await until
      return answer
    })
  }

  beforeEach(async () => {
    for (const name of Object.keys(process.env)) if (name.startsWith('FG_POLICY_')) vi.stubEnv(name, undefined)
    vi.stubEnv('FG_ID_PROCEDURE_URL', PROCEDURE)
    vi.spyOn(process, 'cwd').mockImplementation(() => at)
    errors = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    ;[at, version, hasNone, isAway, held, asked, asking] = [deployed, 1, false, false, undefined, [], 0]
    vi.stubGlobal('fetch', async (url: string | URL, init?: RequestInit) => {
      if (isAway) throw new TypeError('fetch failed')
      // The services sign with the same key here.
      if ([PROCEDURE, `${site.issuer}/members`, `${site.issuer}/meetings`].some((service) => String(url) === `${service}/auth/jwks`)) return Response.json({ keys: [key.published] })
      if (String(url) === `${PROCEDURE}${BUNDLES_PATH}`) return answers(new Request(url, init))
      if (String(url) === `${PROCEDURE}${DELIVERIES_PATH}`) {
        expect(JSON.parse(init!.body as string)).toMatchObject({ request: { service: site.issuer } })
        asking += 1
        return Response.json({}, { status: 202 })
      }
      return new Response('', { status: 503 })
    })
    await database.pool.query('delete from id_delivered_policies')
  })
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  /** Procedure tells a service which version is in force. */
  const deliver = (app: Pick<App, 'takeDelivery'>) =>
    announcePolicy({ issuer: PROCEDURE, key: key.sign, to: site.issuer, version, adoptedAt: adopted(version), fetch: async (url, init) => app.takeDelivery(site, new Request(url as string, init)) })

  /** A release before this one, as another process: it keeps what it is given by what it was deployed with alone, with less in it. */
  const loadBefore = async (where = deployed) => {
    at = where
    const app = await load()
    const [{ deliveredPolicies: deliveredTo, receivePolicy }, { drizzleDeliveries }, { db }, { deliveredPolicies }] = await Promise.all([
      import('@fairgarden/policy/delivery'),
      import('@fairgarden/policy/drizzle'),
      import('@fairgarden/id/lib/server/db'),
      import('@fairgarden/id/lib/server/schema'),
    ])
    const store: DeliveryStore = drizzleDeliveries(db, deliveredPolicies)
    const policies = deliveredTo({ store })
    // What it was deployed with is read once, when it is first needed.
    await policies.sourceFor({ tenant: 'nobody.example', issuer: undefined, audience: site.issuer })
    at = deployed
    return { ...app, policies, takeDelivery: async (_: typeof site, request: Request) => receivePolicy(request, { ...app.receivingAt(site), only: BEFORE, store }) }
  }

  /** Procedure told an older release of the same version, for a deployment with the same policy. */
  const keptBefore = async () => {
    expect(await deliver(await loadBefore())).toMatchObject({ accepted: true, version: 1 })
    expect(asked).toEqual([BEFORE])
    asked = []
  }

  /** Which version of the documents a release goes by, by its days: 0 for what it was deployed with, or for the first, which has as many. */
  const goesBy = async ({ policies, receivingAt, STANDARDS }: App): Promise<number> => {
    const policy = createPolicy<Record<string, { input: unknown; result: { terms?: { 'sharing-days'?: number } } }>>({ name: 'fairgarden/id', standards: STANDARDS, source: await policies.sourceFor(receivingAt(site)), builtIn: { retention: () => ({}) } })
    const { terms } = await policy.decide('retention', { tenant, facts: {} })
    return terms?.['sharing-days'] === 365 ? 0 : (terms?.['sharing-days'] ?? NaN) - 100
  }
  const rows = async () => (await database.pool.query('select base, version from id_delivered_policies where tenant = $1 order by version, base', [tenant])).rows as { base: string; version: number }[]

  /** That the documents answer everything that is asked, and that it is the delivered ones. */
  const hasEverything = async (app: App) => {
    // Every question on the list, also one that is added later: none unanswered, and none left to this service's own rule.
    const questions = Object.keys(app.STANDARDS)
    const [unanswered, ownRule] = [[] as string[], [] as string[]]
    const source = await app.policies.sourceFor(app.receivingAt(site))
    expect(source).toBeDefined()
    const policy = createPolicy<Record<string, { input: unknown; result: object }>>({
      name: 'fairgarden/id',
      standards: app.STANDARDS,
      source,
      builtIn: Object.fromEntries(questions.map((name) => [name, () => (ownRule.push(name), {})])),
    })
    for (const name of questions) await policy.decide(name, { tenant, facts: {} }).catch(() => unanswered.push(name))
    expect({ unanswered, ownRule }).toEqual({ unanswered: [], ownRule: [] })

    // And each as this service asks it.
    const titles = (await app.positionsSaid(site)).map(({ title }) => title)
    expect(titles).toContain('Bookkeeper')
    expect(titles).not.toContain('Treasurer')
    expect(await app.bodiesSaid(site)).toContainEqual({ id: 'committee:records-committee', name: 'Records Committee' })
    const keeping = { user: 'ana', position: { id: 'secretary', title: 'Secretary' }, elected: true, purpose: 'Act' as const }
    expect(await app.mayKeepPosition(site, { ...keeping, roles: ['Secretary'] })).toEqual({ allowed: true })
    expect(await app.mayKeepPosition(site, { ...keeping, roles: [] })).toEqual({ allowed: false, reason: 'An officer does this, or whoever the documents leave it to.' })
    const released = await app.decideRelease(site, { user: { name: 'ana' }, client: { id: 'x', name: 'X', ours: false }, scopes: ['openid', 'email', 'residential_address'], purpose: 'Preview' })
    expect(released.scopes).toEqual(['openid', 'email'])
    const checking = { user: 'ana', roles: ['Records Committee'], detail: 'legal_name' as const, purpose: 'Act' as const }
    expect(await app.mayDo(site, 'verifying', checking)).toBe(true)
    expect(await app.mayDo(site, 'correcting', { ...checking, personAsked: true })).toBe(true)
    expect(await app.mayDo(site, 'locking', checking)).toBe(true)
    expect(await app.tagColorFor(site, ['Garden Committee'])).toEqual({ color: 'Green', role: 'Garden Committee' })
    expect((await app.mayWrite(site, { account: 'ana', service: 'x', how: 'mail', ours: false })).allowed).toBe(false)
    expect(await app.retentionAt(site)).toEqual({ sharedDays: 365, decisionsDays: 365 })
    expect(errors).not.toHaveBeenCalled()
  }

  it('has every question in it that is asked', async () => {
    const app = await load()
    expect((await app.positionsSaid(site)).map(({ title }) => title)).toContain('Treasurer')
    expect(await deliver(await load())).toMatchObject({ accepted: true, version: 1 })
    await hasEverything(await load())
    expect(asked).toEqual([[...app.PACKAGES]])
  })

  it('has all of it too where an older release asked for less, until it is delivered again, which this service asks for itself', async () => {
    await keptBefore()
    const app = await load()
    await hasEverything(app)
    expect(asking).toBe(1)
    // Procedure tells it again then: the same version, of the same documents, for a deployment with the same policy. And more is asked for now.
    expect(await deliver(app)).toMatchObject({ accepted: true, version: 1 })
    expect(asked).toEqual([[...app.PACKAGES]])
    // In a process that has gone by the first for a while, and in a new one.
    await hasEverything(app)
    const next = await load()
    await hasEverything(next)
    // What decides then is what was asked for, and no longer the whole of it.
    const source = await next.policies.sourceFor(next.receivingAt(site))
    if (source?.engine !== 'bundle') throw new Error('No delivered policy decides')
    expect((source.source as Uint8Array).length).toBeLessThan((await (source.whole as () => Promise<Uint8Array> | Uint8Array)()).length)
    // Once it is there, it is not fetched again.
    await deliver(next)
    expect(asked).toHaveLength(1)
  })

  it('is fetched again where an older release asked for less, though it is the same version for the same deployment', async () => {
    await keptBefore()
    const app = await load()
    expect(await deliver(app)).toMatchObject({ accepted: true, version: 1 })
    expect(asked).toEqual([[...app.PACKAGES]])
    await hasEverything(app)
    expect((await database.pool.query('select version from id_delivered_policies where tenant = $1', [tenant])).rows).toEqual([{ version: 1 }, { version: 1 }])
  })

  it('is asked for as somebody has their page, before anything is decided', async () => {
    await keptBefore()
    const app = await load()
    await app.policies.look(app.receivingAt(site))
    expect(asking).toBe(1)
    await deliver(app)
    // A new process finds it there, and has nothing to ask for.
    const next = await load()
    await next.policies.look(next.receivingAt(site))
    expect(asking).toBe(1)
  })

  describe('after going back to the release before', () => {
    // Deployed with the same policy, and in the distribution before, with one of its own.
    it.each([
      ['the same policy', () => deployed],
      ['a policy of its own', () => deployedBefore],
    ])('is what was adopted last, there and here again, with procedure away or not: with %s', async (_, before) => {
      /** Whether a new process asks procedure for something as soon as somebody has their page. */
      const asksFor = async ({ policies, receivingAt }: App) => {
        asking = 0
        await policies.look(receivingAt(site))
        return asking === 1
      }
      await deliver(await loadBefore(before()))
      version = 2
      expect(await deliver(await load())).toMatchObject({ accepted: true, version: 2 })

      // Back, with nothing adopted since: it has nothing older of its own to go by.
      isAway = true
      expect(await goesBy(await loadBefore(before()))).toBe(2)
      isAway = false
      expect(await asksFor(await loadBefore(before()))).toBe(true)
      version = 3
      expect(await deliver(await loadBefore(before()))).toMatchObject({ accepted: true, version: 3 })

      // And here again: what this one had itself is older by now.
      isAway = true
      expect(await goesBy(await load())).toBe(3)
      isAway = false
      expect(await asksFor(await load())).toBe(true)
      asked = []
      const app = await load()
      expect(await deliver(app)).toMatchObject({ accepted: true, version: 3 })
      expect(asked).toEqual([[...app.PACKAGES]])
      expect(await asksFor(await load())).toBe(false)
      const next = await load()
      expect(await goesBy(next)).toBe(3)
      expect((await next.positionsSaid(site)).map(({ title }) => title)).toContain('Bookkeeper 3')
      expect((await rows()).map((row) => row.version)).toEqual([3, 3])
    })
  })

  describe('that comes late', () => {
    /** A second, as it is otherwise, is not enough on a busy computer. */
    const SOON = { timeout: 20_000 }
    /** Two are delivered, to a process each: what the first asked for is there only after the second has all of its own. */
    const late = async (first: Pick<App, 'takeDelivery'>, second: Pick<App, 'takeDelivery'>) => {
      let go = () => {}
      held = new Promise<void>((resolve) => (go = resolve))
      const slow = deliver(first)
      await vi.waitFor(() => expect(asked).toHaveLength(1), SOON)
      ;[held, version] = [undefined, 2]
      expect(await deliver(second)).toMatchObject({ version: 2 })
      go()
      return slow
    }

    it('takes nothing newer away, of this release or of another', async () => {
      await late(await load(), await load())
      expect(await goesBy(await load())).toBe(2)
      expect((await rows()).map((row) => row.version)).toEqual([2])

      await database.pool.query('delete from id_delivered_policies')
      ;[version, asked] = [1, []]
      await late(await load(), await loadBefore(deployedBefore))
      expect((await rows()).map((row) => row.version)).toContain(2)
      expect(await goesBy(await load())).toBe(2)
      expect(await goesBy(await loadBefore(deployedBefore))).toBe(2)
    })

    it('nor where both are kept at the same time', async () => {
      for (let time = 0; time < 3; time += 1) {
        await database.pool.query('delete from id_delivered_policies')
        const [one, other] = [await load(), await load()]
        version = 1
        const first = deliver(one)
        await vi.waitFor(() => expect(asked).toHaveLength(2 * time + 1), SOON)
        version = 2
        await Promise.all([first, deliver(other)])
        expect(await goesBy(await load())).toBe(2)
        expect((await rows()).map((row) => row.version)).toContain(2)
      }
    })
  })

  it('is read where something newer takes its place meanwhile', async () => {
    await deliver(await loadBefore(deployedBefore))
    let meanwhile: (() => Promise<unknown>) | undefined
    vi.doMock('@fairgarden/policy/drizzle', async (original) => {
      const all = await original<typeof import('@fairgarden/policy/drizzle')>()
      const find = (store: DeliveryStore): DeliveryStore['find'] => async (...of) => {
        const happens = meanwhile
        meanwhile = undefined
        await happens?.()
        return store.find(...of)
      }
      return { ...all, drizzleDeliveries: (...args: Parameters<typeof all.drizzleDeliveries>) => ((store) => ({ ...store, find: find(store) }))(all.drizzleDeliveries(...args)) }
    })
    const app = await load()
    vi.doUnmock('@fairgarden/policy/drizzle')
    const other = await load()
    version = 2
    meanwhile = () => deliver(other)
    expect(await goesBy(app)).toBe(2)
    expect(await rows()).toHaveLength(1)
  })

  it('is fetched again where one more question is asked, and not where that is asked no more', async () => {
    const all = (await load()).PACKAGES
    // As it was before the last one was added.
    vi.doMock('@fairgarden/id/lib/server/standards', async (original) => ({ ...(await original<typeof import('@fairgarden/id/lib/server/standards')>()), PACKAGES: all.slice(0, -1) }))
    const fewer = await load()
    expect(await deliver(fewer)).toMatchObject({ accepted: true, version: 1 })
    vi.doUnmock('@fairgarden/id/lib/server/standards')
    expect(await deliver(await load())).toMatchObject({ accepted: true, version: 1 })
    expect(asked).toEqual([all.slice(0, -1), [...all]])
    await hasEverything(await load())
    await deliver(fewer)
    expect(asked).toHaveLength(2)
  })

  describe('that was built for the release before, which has no rules on positions', () => {
    beforeEach(async () => {
      vi.stubEnv('FG_TENANT', tenant)
      vi.stubEnv('FG_ID_URL', site.issuer)
      vi.stubEnv('FG_ID_MOCK_EMAIL', 'true')
      vi.stubEnv('FG_ID_SERVICE_MEMBERS_URL', `${site.issuer}/members`)
      vi.stubEnv('FG_ID_SERVICE_MEMBERS_CLAIMS', 'membership')
      vi.stubEnv('FG_ID_SERVICE_MEETINGS_URL', `${site.issuer}/meetings`)
      for (const table of ['id_position_sites', 'id_position_names', 'id_positions_waiting', 'id_positions_held', 'id_election_results', 'id_signals', 'id_accounts', 'id_replays']) await database.pool.query(`delete from ${table}`)
    })
    const start = async () => {
      const [app, accounts, api, kept, titles, keeping, { db }, errors] = await Promise.all([
        load(),
        import('@fairgarden/id/lib/server/accounts'),
        import('@fairgarden/id/lib/server/api'),
        import('@fairgarden/id/lib/server/positions'),
        import('@fairgarden/id/lib/server/position-titles'),
        import('@fairgarden/id/lib/server/position-keeping'),
        import('@fairgarden/id/lib/server/db'),
        import('@fairgarden/id/lib/server/errors'),
      ])
      return { ...app, ...accounts, ...api, ...kept, ...titles, ...keeping, ...errors, db }
    }
    type Started = Awaited<ReturnType<typeof start>>
    /** What another service sends, through the route it sends it to. */
    const send = async ({ ROUTES, serve }: Started, as: 'members' | 'meetings', resource: string, type: string, spec: object, sub: string = as) => {
      const token = await new SignJWT({}).setProtectedHeader({ alg: 'ES256', kid: key.sign.kid, typ: type }).setIssuer(as).setAudience(site.issuer).setSubject(sub).setJti(crypto.randomUUID()).setIssuedAt().setExpirationTime('60s').sign(key.sign)
      const request = new Request(`${site.issuer}/api/v1alpha1/${resource}`, { method: 'POST', headers: { host: 'elm.example', 'content-type': 'application/json', authorization: `Bearer ${token}` }, body: JSON.stringify({ spec }) })
      return (await serve(ROUTES.find(({ path }) => path === resource)!)(request, { params: Promise.resolve({ tenant: `host~${tenant}` }) })).status
    }
    // As the service that keeps the membership calls it: it has the title alone.
    const BOOKKEEPER = { id: 'bookkeeper', title: 'Bookkeeper' }
    const handOver = (app: Started) => send(app, 'members', 'foundingpositions', 'fg-founding+jwt', { positions: [{ email: 'ana@elm.example', position: BOOKKEEPER }] })
    const waiting = async () => (await database.pool.query('select position from id_positions_waiting where tenant = $1', [tenant])).rows

    it('has nobody say who held what before the documents say which positions there are, and then once', async () => {
      await deliver(await loadBefore(deployedBefore))
      const app = await start()
      // They can be read meanwhile, by this service's own rule.
      expect(await app.positionsSaid(site)).toEqual([])
      expect(await handOver(app)).toBe(503)
      expect(await waiting()).toEqual([])
      // It has come, and this process goes on by the older one for half a minute more.
      expect(await deliver(app)).toMatchObject({ accepted: true, version: 1 })
      expect(await handOver(app)).toBe(503)
      expect(await waiting()).toEqual([])

      const next = await start()
      expect(await handOver(next)).toBe(201)
      expect(await waiting()).toEqual([{ position: 'treasurer' }])
      expect(await handOver(next)).toBe(409)
    })

    it('has nothing else written down of a position either', async () => {
      await deliver(await loadBefore(deployedBefore))
      const app = await start()
      const { account } = await app.proveEmail(await app.db(), tenant, 'ana@elm.example')
      const result = { uid: 'annual-1', revision: 1, position: BOOKKEEPER, meeting: { body: 'membership', name: 'Annual meeting', heldOn: '2026-12-29', url: `${site.issuer}/meetings/m/1` }, takesOffice: [{ account: account.id, how: 'Elected', from: '2026-12-29' }], leavesOffice: [] }
      const elect = (on: Started) => send(on, 'meetings', 'electionresults', 'fg-election+jwt', result, result.uid)
      expect(await elect(app)).toBe(503)
      const byHand = app.giveByHand({ site, services: [] } as never, { account, sessionUid: 'x' } as never, { position: BOOKKEEPER, version: '', account: account.id, from: null, until: null })
      const refused = await byHand.then(() => undefined, (error: unknown) => error as InstanceType<typeof app.ApiError>)
      expect(refused?.toStatus()).toMatchObject({ code: 503, details: { causes: [{ reason: 'DocumentsUnknown' }] } })
      // And the page they gave it on says that, and not that nobody knows who is a member.
      vi.doMock('@fairgarden/id/lib/server/api-serve', () => ({ serve: () => async () => Response.json(refused!.toStatus(), { status: refused!.code }) }))
      vi.resetModules()
      const { giveIt } = await import('@fairgarden/id/lib/server/position-form')
      vi.doUnmock('@fairgarden/id/lib/server/api-serve')
      const form = new Request(`${site.issuer}/positions/bookkeeper/give`, { method: 'POST', headers: { 'sec-fetch-site': 'same-origin' }, body: new URLSearchParams({ looked: 'ana', account: account.id, title: 'Bookkeeper', place: 'as-well' }) })
      const answer = await giveIt(form, { params: Promise.resolve({ tenant: `host~${tenant}`, locale: 'en', position: 'bookkeeper' }) })
      expect([answer.status, answer.headers.getSetCookie().map((cookie) => cookie.split(';')[0])]).toEqual([303, expect.arrayContaining(['fg_id_position_told=documents'])])
      expect((await database.pool.query('select 1 from id_positions_held')).rows).toEqual([])

      // What somebody is seen to be let do by what they hold is for good as well: not by this service's own rule.
      await (await app.db()).transaction((tx) => app.give(tx, tenant, { account: account.id, position: { id: 'secretary', title: 'Secretary' }, from: null, until: null, by: null }))
      const keeps = async () => (await database.pool.query("select keeps from id_positions_held where position = 'secretary'")).rows
      const member = { status: 'active', roles: [] }
      expect(await app.rolesWith(site, account.id, member)).toEqual(['Secretary'])
      expect(await keeps()).toEqual([{ keeps: null }])

      await deliver(app)
      const next = await start()
      expect(await next.rolesWith(site, account.id, member)).toEqual(['Secretary'])
      expect(await keeps()).toEqual([{ keeps: 'all' }])
      expect(await elect(next)).toBe(201)
      expect((await database.pool.query("select title from id_positions_held where position = 'treasurer'")).rows).toHaveLength(1)
    })

    it('is no reason to refuse a new site, one without procedure, or one whose documents have no positions', async () => {
      /** As if it was never handed over. */
      const again = async () => {
        for (const table of ['id_position_sites', 'id_positions_waiting']) await database.pool.query(`delete from ${table}`)
      }
      // Nothing was ever delivered: what it was deployed with says what there is.
      expect(await handOver(await start())).toBe(201)

      // It was once, and there is nobody any more who could.
      await again()
      await deliver(await loadBefore(deployedBefore))
      vi.stubEnv('FG_ID_PROCEDURE_URL', '')
      expect(await handOver(await start())).toBe(201)
      vi.stubEnv('FG_ID_PROCEDURE_URL', PROCEDURE)

      // And the documents have none: that is known once they were asked.
      await again()
      hasNone = true
      expect(await handOver(await start())).toBe(503)
      await deliver(await start())
      const app = await start()
      expect(await app.positionsSaid(site)).toEqual([])
      expect(await handOver(app)).toBe(201)
    })

    it('is as good as this release’s own where it was deployed with the same policy', async () => {
      hasNone = true
      await deliver(await loadBefore())
      const app = await start()
      expect(await app.positionsSaid(site)).toEqual([])
      expect(await handOver(app)).toBe(201)
    })
  })
})
