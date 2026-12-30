import { execFileSync, spawnSync } from 'node:child_process'
import { cpSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import http from 'node:http'
import type { AddressInfo } from 'node:net'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import type * as api from '@fairgarden/id/lib/api/schemas'
import { returnPageOf } from '@fairgarden/id/lib/pages'
import type { Route, RouteContext } from '@fairgarden/id/lib/server/api-route'
import type { Service } from '@fairgarden/id/lib/server/config'
import type { Transaction } from '@fairgarden/id/lib/server/db'
import { nameOf, sameIn } from '@fairgarden/id/lib/server/position-names'
import { ROOT, useDatabase } from './helpers/database'
import { SITE } from './helpers/site'

/** Who holds which position, written down by hand: by whom, until when that is anybody's to do here, and what is refused. */

type Answer<Body> = Body & Partial<Pick<api.Status, 'reason' | 'message' | 'details'>>
const { tenant } = SITE
// Building an organization's documents needs the opa CLI, so what goes by them is skipped where there is none.
const withDocuments = it.skipIf(spawnSync(process.env.OPA ?? 'opa', ['version']).status !== 0)
const day = (away: number) => new Date(Date.now() + away * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)

describe('signing in for the page of a position', () => {
  it('comes back to it, or to all of them, and to nowhere else', () => {
    for (const page of ['/positions', '/positions/secretary', '/positions/tool-shed-keeper', '/positions/Tool%20Shed%20Keeper', '/positions/secr%C3%A9taire']) expect(returnPageOf(page), page).toBe(page)
    // Whatever a browser and `encodeURIComponent` leave as it is.
    for (const title of ['Director’s Aide', "Director's Aide", 'Chair (acting)', 'Vice-President', 'St. John Lead', 'Lead!', '~*Star*~', 'No. 2']) expect(returnPageOf(`/positions/${encodeURIComponent(title)}`), title).toBe(`/positions/${encodeURIComponent(title)}`)
    for (const page of ['/positions/', '/positions/secretary/', '/positions/secretary/x', '/positions/../oidc/auth', '/positions//evil.test', '/positions/a?x', '/positions/a%', '/positions/a b', '//positions/a', '/positions/.', '/positions/..', '/positions/%2e%2E', '/positions/.%2e', '/positions/%2E', '/positions/../x', `/positions/${'a'.repeat(601)}`]) expect(returnPageOf(page), page).toBeUndefined()
  })
})

describe('what a position is called', () => {
  const CHAIR = { id: 'president', title: 'Chair of the Board' }
  const same = (title: string, written: string) => sameIn([{ id: 'x', title }], { id: nameOf(written), title: written }) !== undefined

  it('is one name in capitals and without accents, in every language', () => {
    for (const [title, ...written] of [
      ['Chair of the Board', 'chair of the board', 'CHAIR OF THE BOARD', 'The Chair of the Board', 'Chair-of-the-Board', ' Chair  of the Board '],
      ['Trésorière', 'TRESORIERE', 'tresoriere', 'TRÉSORIÈRE', 'Tre\u0301sorie\u0300re'],
      ['Geschäftsführer', 'GESCHÄFTSFÜHRER', 'Geschaeftsfuehrer', 'geschaftsfuhrer'],
      ['Straßenwart', 'STRASSENWART', 'strassenwart'],
      ['Główny Skarbnik', 'GŁÓWNY SKARBNIK', 'glowny skarbnik'],
      ['Председатель', 'ПРЕДСЕДАТЕЛЬ'],
      ['Yazı İşleri Başkanı', 'YAZI İŞLERİ BAŞKANI', 'yazi isleri baskani'],
      ['Γραμματέας', 'ΓΡΑΜΜΑΤΕΑΣ'],
      ['أمين الصندوق', 'امين الصندوق', 'أَمِين الصُّنْدُوق'],
      ['Director’s Aide', "Director's Aide", 'DIRECTOR‘S AIDE', 'Directors Aide'],
    ]) for (const one of written) expect(same(title, one), `${title} / ${one}`).toBe(true)
  })

  it('is another where it is another word', () => {
    for (const [one, other] of [['Chair', 'Chair of the Board'], ['Treasurer', 'Assistant Treasurer'], ['सचिव', 'सचव'], ['সচিব', 'সচব'], ['书记', '書記'], ['회장', '회계']]) expect(same(one, other), `${one} / ${other}`).toBe(false)
  })

  it('is looked for among titles and among names, and a name of its own comes first', () => {
    const [chair, head, member] = [CHAIR, { id: 'chair', title: 'Committee Chair' }, { id: 'board-member', title: 'Director' }]
    const all = [chair, head, member]
    expect(sameIn(all, { id: 'chair', title: 'Chair of the Board' })).toBe(head)
    expect(sameIn(all, { id: 'chair-of-the-board', title: 'chair of the board' })).toBe(chair)
    expect(sameIn(all, { id: 'President', title: 'Anything' })).toBe(chair)
    // By an old name of its own that another one is called now, it is not that one.
    expect(sameIn(all, { id: 'director', title: 'Director of Education' })).toBeUndefined()
  })
})

describe('writing down who holds which position', () => {
  const database = useDatabase()
  const memberships = new Map<string, { status: string; roles?: string[] }>()
  /** Of whom the service that keeps the membership doesn't say anything right now. */
  const silent = new Set<string>()
  /** Whom it was asked about, in order. */
  const asked: string[] = []
  /** How many it was asked about at one time, at the most, and how long it takes over each. */
  const atOnce = { now: 0, most: 0, takes: 0 }
  /** What happens while it is asked about somebody, once. */
  let meanwhile: ((subject: string) => Promise<unknown>) | undefined
  let members: http.Server
  let services: Service[]

  beforeAll(async () => {
    process.env.FG_POLICY_BUNDLE = 'none'
    members = http.createServer(async (req, res) => {
      let body = ''
      for await (const chunk of req) body += chunk
      const { request } = JSON.parse(body) as { request: { uid: string; subject: string } }
      asked.push(request.subject)
      atOnce.most = Math.max(atOnce.most, (atOnce.now += 1))
      if (atOnce.takes > 0) await new Promise((done) => setTimeout(done, atOnce.takes))
      atOnce.now -= 1
      const happens = meanwhile
      meanwhile = undefined
      await happens?.(request.subject)
      const has = memberships.get(request.subject)
      res.writeHead(silent.has(request.subject) ? 500 : 200, { 'content-type': 'application/json' })
      res.end(JSON.stringify({ kind: 'ClaimsReview', response: { uid: request.uid, claims: has ? { membership: { since: '2019-03-04T12:00:00.000Z', roles: [], ...has } } : {} } }))
    })
    await new Promise<void>((resolve) => void members.listen(0, '127.0.0.1', resolve))
    const url = `http://127.0.0.1:${(members.address() as AddressInfo).port}`
    services = [{ id: 'members', name: 'Members', names: {}, url: 'https://acme.org/members', jwksUri: `${url}/jwks`, redirectUris: [], postLogoutRedirectUris: [], claims: { membership: ['membership'] }, claimsEndpoint: url, requires: [] }]
  })
  const folders: string[] = []
  afterAll(() => {
    members.close()
    for (const folder of folders) rmSync(folder, { recursive: true, force: true })
  })
  beforeEach(async () => {
    memberships.clear()
    silent.clear()
    meanwhile = undefined
    Object.assign(atOnce, { now: 0, most: 0, takes: 0 })
    for (const table of ['id_position_sites', 'id_position_names', 'id_positions_waiting', 'id_positions_held', 'id_election_results', 'id_signals', 'id_organizations', 'id_policy_decisions', 'id_accounts', 'id_username_digests']) await database.pool.query(`delete from ${table}`)
  })

  /** As it is with an organization's documents, until the test is over: those in the example, or with other rules in place of those that go by them. */
  const goBy = (...rules: { name: string; rego: string }[]) => {
    const root = mkdtempSync(path.join(tmpdir(), 'positions-'))
    folders.push(root)
    const [services, said, bundle] = [path.join(root, 'services'), path.join(root, 'documents'), path.join(root, 'policies.tar.gz')]
    cpSync(path.join(ROOT, 'examples/privacy'), said, { recursive: true, filter: (from) => !from.endsWith('_test.rego') })
    cpSync(path.join(ROOT, 'examples/services'), services, { recursive: true })
    for (const { name, rego } of rules) writeFileSync(path.join(services, `${name}.rego`), rego)
    execFileSync(path.join(ROOT, 'node_modules', '.bin', 'fg-policy'), ['build', '--base', services, '--dir', said, '--out', bundle], { cwd: ROOT, stdio: 'ignore' })
    vi.resetModules()
    vi.stubEnv('FG_POLICY_BUNDLE', bundle)
    vi.stubEnv('FG_POLICY_ALLOW_UNSIGNED', 'true')
  }
  afterEach(() => {
    if (process.env.FG_POLICY_BUNDLE === 'none') return
    vi.unstubAllEnvs()
    vi.resetModules()
  })

  const positions = () => import('@fairgarden/id/lib/server/positions')
  const inTransaction = async <T>(act: (tx: Transaction) => Promise<T>): Promise<T> => (await (await import('@fairgarden/id/lib/server/db')).db()).transaction(act)

  let people = 0
  /** Somebody signed in, a member unless it is said otherwise. */
  const somebody = async (preferredName: string, { status = 'active', roles = [], proven = true }: { status?: string | null; roles?: string[]; proven?: boolean } = {}) => {
    const { proveEmail, createAccount, updateProfile, findAccount } = await import('@fairgarden/id/lib/server/accounts')
    const { adapterFor } = await import('@fairgarden/id/lib/server/adapter')
    const { db } = await import('@fairgarden/id/lib/server/db')
    const email = `keeps-${(people += 1)}@example.com`
    const { id } = proven ? (await proveEmail(await db(), tenant, email)).account : (await createAccount(await db(), tenant, { email, locale: 'en' }))!
    await updateProfile(await db(), tenant, id, { legalName: `${preferredName} Legal`, preferredName })
    if (status) memberships.set(id, { status, roles })
    const uid = `uid-${id}`
    await adapterFor(tenant)('Session').upsert(`session-${id}`, { uid, accountId: id, loginTs: 1 } as never, 600)
    return { id, email, uid, person: preferredName, now: async () => (await findAccount(await db(), tenant, id))! }
  }
  type Somebody = Awaited<ReturnType<typeof somebody>>
  /** Whoever set the organization up. */
  const opener = async (person: Somebody, { isDone = true, handedOver = true } = {}) => {
    await database.pool.query(`insert into id_organizations (tenant, opened_by, set_up_at) values ($1, $2, $3)`, [tenant, person.id, isDone ? new Date() : null])
    if (handedOver) await database.pool.query(`insert into id_position_sites (tenant, founded_at) values ($1, now())`, [tenant])
  }
  /** Somebody who holds a position from before. */
  const holds = async (person: Somebody, id: string, title: string) => {
    const { changing, give } = await positions()
    return inTransaction(async (tx) => {
      await changing(tx, tenant)
      return give(tx, tenant, { account: person.id, position: { id, title }, from: '2026-01-01', until: null, by: null })
    })
  }

  /** What a meeting decided, as the service that keeps those tells it. */
  const tell = async (position: { id: string; title: string }, { takes = [], leaves = [], uid = 'annual', revision = 1, oneSeat = false }: { takes?: Somebody[]; leaves?: Somebody[]; uid?: string; revision?: number; oneSeat?: boolean } = {}) =>
    inTransaction(async (tx) =>
      (await positions()).tellResult(tx, tenant, { uid, revision, position, oneSeat, meeting: { body: 'membership', name: 'Annual meeting', heldOn: day(0), url: 'https://acme.org/meetings/a' }, takes: takes.map(({ id }) => ({ account: id, how: 'elected', from: day(0), until: null })), leaves: leaves.map(({ id }) => ({ account: id, how: 'term_over' })) })
    )
  /** So many days go by, for who holds what. */
  const later = (days: number) => database.pool.query(`update id_positions_held set starts_on = starts_on - $1::int, left_on = left_on - $1::int, ends_on = ends_on - $1::int, tell_on = tell_on - $1::int`, [days])
  const positionsAre = (terms: object[]) => ({
    name: 'positions',
    rego: `# METADATA
# title: The positions there are
# description: As a test has them.
package org.fairgarden.authorities.policies.positions

import rego.v1

# METADATA
# title: The positions there are
# entrypoint: true
# custom:
#   kind: statement
#   terms:
#     - positions
#   standard: "authorities.fairgarden.org/policies/positions"
decision := {"statement": "The positions there are.", "terms": {"positions": ${JSON.stringify(terms)}}, "missing": []}
`,
  })
  /** Documents that have these positions, and nothing else to say of them. */
  const goByPositions = (terms: object[]) => goBy(positionsAre(terms))
  /** Who may write down who holds a position, for each of these: whoever is one of those, and for all of them where it says no more. */
  const keptBy = (keepers: string[] | Record<string, string[]>) => ({
    name: 'position-keeping',
    rego: `# METADATA
# title: Who may write down who holds which position
# description: As a test has it.
package org.fairgarden.authorities.policies["position-keeping"]

import rego.v1

keepers := ${JSON.stringify(Array.isArray(keepers) ? { any: keepers } : keepers)}

default allow := false

allow if {
	some role in input.facts.roles
	role in object.get(keepers, input.facts.position.id, object.get(keepers, "any", []))
}

# METADATA
# title: Who may write down who holds which position
# entrypoint: true
# custom:
#   kind: permission
#   standard: "authorities.fairgarden.org/policies/position-keeping"
decision := {"allow": allow, "reasons": {}, "missing": []}
`,
  })
  const [PRESIDENT, REGISTRAR, TREASURER, HISTORIAN] = ['President', 'Registrar', 'Treasurer', 'Historian'].map((title) => ({ id: title.toLowerCase(), title, elected: false, on: ['officers'] }))
  /** Documents with a President, a Registrar and a Treasurer, that leave who holds what to these. */
  const leaveItTo = (keepers: Parameters<typeof keptBy>[0], positions: object[] = [PRESIDENT, REGISTRAR, TREASURER]) => goBy(positionsAre(positions), keptBy(keepers))

  /** What the API answers them: each a request of its own, and an error its Status. */
  const call = async <Body = api.Status>(who: Somebody, operation: string, { name = '', body }: { name?: string; body?: unknown } = {}): Promise<{ code: number; body: Body }> => {
    const { ROUTES } = await import('@fairgarden/id/lib/server/api')
    const { parse } = await import('@fairgarden/id/lib/server/api-http')
    const { asOneRequest } = await import('@fairgarden/id/lib/server/passing')
    const route: Route = ROUTES.find(({ operationId }) => operationId === operation)!
    const provider = { createContext: () => ({}), Session: { get: async () => ({ accountId: who.id, uid: who.uid }) } }
    const context = { request: new Request('http://localhost/x'), params: { name }, locale: 'en', site: SITE, services, provider, oidc: {} } as unknown as RouteContext
    try {
      const result = await asOneRequest(async () => route.handle(context, route.body ? parse(route.body, body) : undefined))
      return 'body' in result ? { code: result.status, body: result.body as Body } : { code: 0, body: {} as Body }
    } catch (error) {
      const { ApiError } = await import('@fairgarden/id/lib/server/errors')
      if (!(error instanceof ApiError)) throw error
      return { code: error.code, body: error.toStatus() as Body }
    }
  }
  const read = async (who: Somebody, name: string) => (await call<api.Position>(who, 'readPosition', { name })).body
  const all = (who: Somebody) => call<Answer<api.PositionList>>(who, 'listPositions')
  const give = async (who: Somebody, position: string, whom: Somebody, more: { from?: string; until?: string; version?: string; title?: string; inPlaceOf?: string } = {}) => {
    const { version, title, ...days } = more
    const resourceVersion = version ?? (await read(who, title ?? position)).metadata?.resourceVersion ?? 'none'
    return call<Answer<api.Position>>(who, 'createPositionHolder', { body: { spec: { position: { name: position, resourceVersion, ...(title ? { title } : {}) }, account: whom.id, ...days } } })
  }
  const end = (who: Somebody, name: string, how = 'TermOver') => call(who, 'createPositionEnding', { name, body: { spec: { how } } })
  const heldBy = async (who: Somebody, position: string) => (await read(who, position)).status.holders.map(({ person }) => person)
  const why = ({ body }: { body: Partial<Pick<api.Status, 'details'>> }) => body.details?.causes?.map(({ reason }) => reason)

  it('is for an officer where the documents say nothing, and for nobody else, whatever they ask', async () => {
    const [olu, maya] = [await somebody('Olu A.', { roles: ['officers'] }), await somebody('Maya O.')]
    const others = [maya, await somebody('Lee K.', { status: 'lapsed', roles: ['officers'] }), await somebody('Kim P.', { status: 'suspended', roles: ['President'] }), await somebody('Ada V.', { status: 'advisor' }), await somebody('New', { status: null }), await somebody('Una', { proven: false, roles: ['officers'] })]
    const { body: given } = await give(olu, 'secretary', maya)
    const [{ name }] = given.status!.holders
    const everything: [string, Parameters<typeof call>[2]?][] = [
      ['listPositions'],
      ['readPosition', { name: 'secretary' }],
      ['readPosition', { name: 'Anything else' }],
      ['createPositionSearch', { body: { spec: { name: 'Olu' } } }],
      ['createPositionHolder', { body: { spec: { position: { name: 'treasurer', resourceVersion: 'x' }, account: olu.id } } }],
      ['createPositionEnding', { name, body: { spec: { how: 'Removed' } } }],
      ['createPositionEnding', { name: 'nothing', body: { spec: { how: 'Removed' } } }],
      ['deleteWaitingPosition', { name: 'nothing' }],
    ]
    // Maya is secretary now, who is an officer.
    for (const [operation, sent] of everything) {
      for (const who of others.slice(1)) {
        const { code, body } = await call(who, operation, sent)
        expect([code, body.reason, JSON.stringify(body)], `${operation} ${who.person}`).toEqual([403, 'Forbidden', expect.not.stringMatching(/Maya|Olu/)])
      }
    }
    expect((await all(maya)).code).toBe(200)
    expect(await heldBy(olu, 'secretary')).toEqual(['Maya O.'])
    const { body: access } = await call<api.DetailAccess>(others[1], 'readDetailAccess', { name: 'current' })
    expect(access.status.positions).toBe(false)
    expect((await call<api.DetailAccess>(olu, 'readDetailAccess', { name: 'current' })).body.status.positions).toBe(true)
  })

  it('begins with whoever set the organization up, until somebody holds a position that lets them', async () => {
    const [olu, maya, ben] = [await somebody('Olu A.'), await somebody('Maya O.'), await somebody('Ben G.')]
    await opener(olu)
    expect((await all(maya)).code).toBe(403)
    // Where there are no documents, the ones there usually are.
    expect((await all(olu)).body.items.map(({ metadata: { name }, spec, status }) => [name, spec.elected, spec.inDocuments, status.mayChange])).toEqual([
      ['president', true, false, true],
      ['vice-president', true, false, true],
      ['secretary', true, false, true],
      ['treasurer', true, false, true],
    ])
    // One of another name, that lets nobody do this: Olu goes on.
    expect((await give(olu, 'tool-shed-keeper', ben, { title: 'Tool Shed Keeper' })).code).toBe(201)
    expect((await all(olu)).body.items.at(-1)).toMatchObject({ spec: { title: 'Tool Shed Keeper', elected: false } })
    expect((await give(olu, 'president', maya)).code).toBe(201)
    // From here on it is Maya's, and Olu is a member as anybody is.
    expect((await all(olu)).code).toBe(403)
    expect((await give(maya, 'secretary', olu)).code).toBe(201)
    expect((await all(olu)).code).toBe(200)
  })

  it('is not whoever once opened a site where another service still says who is an officer', async () => {
    const olu = await somebody('Olu A.')
    await opener(olu, { handedOver: false })
    expect((await all(olu)).code).toBe(403)
    await database.pool.query('delete from id_organizations')
    memberships.set(olu.id, { status: 'organizer', roles: [] })
    await opener(olu, { isDone: false, handedOver: false })
    expect((await all(olu)).code).toBe(200)
    expect((await give(olu, 'president', olu)).code).toBe(201)
  })

  it('has whoever holds an office check details and make name tags too, where the documents say nothing', async () => {
    for (const [title, may] of [['President', true], ['Vice President', true], ['Secretary', true], ['Treasurer', true], ['Tool Shed Keeper', false]] as const) {
      const who = await somebody(title)
      await holds(who, nameOf(title), title)
      const { status } = (await call<api.DetailAccess>(who, 'readDetailAccess', { name: 'current' })).body
      expect([status.verify.length > 0, status.positions], title).toEqual([may, may])
    }
  })

  it('goes to members in good standing, who are found by name', async () => {
    const [olu, maya, lapsed, stranger] = [await somebody('Olu A.', { roles: ['officers'] }), await somebody('Máya O.'), await somebody('Maya K.', { status: 'lapsed' }), await somebody('Maya N.', { status: null })]
    const search = async (name: string) => (await call<api.PositionSearch>(olu, 'createPositionSearch', { body: { spec: { name } } })).body.status
    expect(await search('maya')).toEqual({ people: [{ account: maya.id, person: 'Máya O.', username: null }], more: false })
    expect(await search(' ')).toEqual({ people: [], more: false })
    expect(await search('legal')).toEqual({ people: [], more: false })
    for (const who of [lapsed, stranger]) expect(await give(olu, 'secretary', who)).toMatchObject({ code: 422, body: { details: { causes: [{ reason: 'NotMember' }] } } })
    expect((await give(olu, 'secretary', { ...maya, id: 'nobody' })).code).toBe(422)
    // An account whose address nobody has proven is whoever proves it next: it is neither found nor given anything.
    const typed = await somebody('Maya T.', { proven: false })
    expect((await search('maya')).people).toHaveLength(1)
    expect(await give(olu, 'secretary', typed)).toMatchObject({ code: 422, body: { details: { causes: [{ reason: 'NotMember' }] } } })
    silent.add(maya.id)
    expect(why(await give(olu, 'secretary', maya))).toEqual(['MembershipUnknown'])
    expect(why(await call(olu, 'createPositionSearch', { body: { spec: { name: 'maya' } } }))).toEqual(['MembershipUnknown'])
    expect(await heldBy(olu, 'secretary')).toEqual([])
  })

  it('keeps who changed what, and when, for whoever may read it and whoever it is about', async () => {
    const [olu, maya] = [await somebody('Olu A.', { roles: ['officers'] }), await somebody('Maya O.')]
    expect((await give(olu, 'treasurer', maya, { from: day(-10), until: day(-20) })).code).toBe(422)
    const { body } = await give(olu, 'treasurer', maya, { from: day(-10), until: day(300) })
    expect(body.status!.holders).toMatchObject([{ person: 'Maya O.', own: false, from: day(-10), until: day(300), how: 'Given', meeting: null, givenBy: 'Olu A.' }])
    const own = await call<api.HeldPositionList>(maya, 'listHeldPositions')
    expect(own.body.items).toMatchObject([{ spec: { title: 'Treasurer', from: day(-10), until: day(300), givenBy: 'Olu A.' }, status: { changedIn: 'Here' } }])
    expect((await call<api.HeldPositionList>(olu, 'listHeldPositions')).body.items).toEqual([])

    expect((await end(olu, body.status!.holders[0].name, 'Resigned')).code).toBe(200)
    expect(why(await end(olu, body.status!.holders[0].name))).toEqual(['Ended'])
    expect((await read(olu, 'treasurer')).status).toMatchObject({ holders: [], history: [{ person: 'Maya O.', givenBy: 'Olu A.', left: { how: 'Resigned', by: 'Olu A.', meeting: null }, takenBackTimestamp: null }] })
    expect((await call<api.HeldPositionList>(maya, 'listHeldPositions')).body.items).toEqual([])
  })

  it('has the last one who may stay until somebody else can', async () => {
    const [olu, maya] = [await somebody('Olu A.'), await somebody('Maya O.')]
    const [his, keeper] = [await holds(olu, 'president', 'President'), await holds(olu, 'tool-shed-keeper', 'Tool Shed Keeper')]
    expect(await end(olu, his)).toMatchObject({ code: 409, body: { message: expect.stringContaining('Nobody could say who holds'), details: { causes: [{ reason: 'LastKeeper' }] } } })
    expect((await end(olu, keeper)).code).toBe(200)
    // Somebody who is not in good standing by now is nobody to leave it to, nor one of whom that can't be said.
    await give(olu, 'secretary', maya)
    memberships.set(maya.id, { status: 'lapsed' })
    expect(why(await end(olu, his))).toEqual(['LastKeeper'])
    silent.add(maya.id)
    expect(why(await end(olu, his))).toEqual(['MembershipUnknown'])
    silent.clear()
    memberships.set(maya.id, { status: 'active' })
    expect((await end(olu, his)).code).toBe(200)
    expect((await all(olu)).code).toBe(403)
  })

  it('does not let the last two leave at once', async () => {
    const [olu, maya] = [await somebody('Olu A.'), await somebody('Maya O.')]
    const [his, hers] = [await holds(olu, 'president', 'President'), await holds(maya, 'secretary', 'Secretary')]
    // While it is found out for Olu that Maya still may, she ends her own.
    let ended: Awaited<ReturnType<typeof end>> | undefined
    meanwhile = async () => {
      ended = await end(maya, hers)
    }
    const { code, body } = await end(olu, his)
    expect(ended?.code).toBe(200)
    expect([code, why({ body })]).toEqual([409, ['LastKeeper']])
    expect(await heldBy(olu, 'president')).toEqual(['Olu A.'])
  })

  it('hands a position over at once: one term ends as the next begins, and both are on record', async () => {
    const [olu, maya, ben] = [await somebody('Olu A.', { roles: ['officers'] }), await somebody('Maya O.'), await somebody('Ben G.')]
    const held = async () => (await read(olu, 'secretary')).status.holders
    const his = (await give(olu, 'secretary', ben, { from: day(-400), until: day(-35) })).body.status!.holders[0].name
    const { code, body } = await give(olu, 'secretary', maya, { from: day(-30), inPlaceOf: his })
    expect(code).toBe(201)
    expect(body.status).toMatchObject({
      holders: [{ person: 'Maya O.', from: day(-30), until: null, leaves: false }],
      history: [
        { person: 'Maya O.', from: day(-30), givenBy: 'Olu A.', left: null },
        { person: 'Ben G.', from: day(-400), left: { on: day(-30), how: 'TermOver', by: 'Olu A.' } },
      ],
    })
    // His is over, and nobody takes his place again; nor hers from before she had it.
    expect(why(await give(olu, 'secretary', ben, { inPlaceOf: his }))).toEqual(['Ended'])
    const [{ name: hers }] = await held()
    expect(why(await give(olu, 'secretary', ben, { inPlaceOf: hers, from: day(-31) }))).toEqual(['BeforeTheirs'])
    expect(why(await give(olu, 'treasurer', ben, { inPlaceOf: hers }))).toEqual(['Ended'])
    // To somebody who is no member nothing is handed, and hers is not over for it.
    memberships.set(ben.id, { status: 'lapsed' })
    expect(why(await give(olu, 'secretary', ben, { inPlaceOf: hers }))).toEqual(['NotMember'])
    memberships.set(ben.id, { status: 'active' })

    // From a day to come: it is hers until then, and nobody's place to take but his who follows.
    expect((await give(olu, 'secretary', ben, { inPlaceOf: hers, from: day(30) })).code).toBe(201)
    expect(await held()).toMatchObject([{ person: 'Maya O.', until: day(30), leaves: true }, { person: 'Ben G.', from: day(30), leaves: false }])
    expect((await call<api.HeldPositionList>(maya, 'listHeldPositions')).body.items).toMatchObject([{ spec: { until: day(30) } }])
    expect(why(await give(olu, 'secretary', olu, { inPlaceOf: hers }))).toEqual(['Ended'])
    // Who was to begin never does, where somebody else is given it in his place.
    expect((await give(olu, 'secretary', olu, { inPlaceOf: (await held())[1].name, from: day(30) })).code).toBe(201)
    expect((await held()).map(({ person }) => person)).toEqual(['Maya O.', 'Olu A.'])
  })

  it('gives somebody another term in place of the one they have', async () => {
    const [olu, maya] = [await somebody('Olu A.', { roles: ['officers'] }), await somebody('Maya O.')]
    const { name } = (await give(olu, 'secretary', maya, { from: day(-365), until: day(-1) })).body.status!.holders[0]
    expect(why(await give(olu, 'secretary', maya))).toEqual(['HoldsIt'])
    const { code, body } = await give(olu, 'secretary', maya, { inPlaceOf: name, from: day(0), until: day(365) })
    expect([code, body.status?.holders.length, body.status?.history?.length]).toEqual([201, 1, 2])
    expect(body.status?.holders).toMatchObject([{ person: 'Maya O.', from: day(0), until: day(365) }])
  })

  it('has the last one who may hand that over, to whoever may then', async () => {
    const [olu, maya, ben] = [await somebody('Olu A.'), await somebody('Maya O.'), await somebody('Ben G.')]
    const his = await holds(olu, 'president', 'President')
    // While that can't be found out, he keeps it.
    silent.add(maya.id)
    expect(why(await give(olu, 'president', maya, { inPlaceOf: his }))).toEqual(['MembershipUnknown'])
    silent.clear()
    const { code, body } = await give(olu, 'president', maya, { inPlaceOf: his })
    expect([code, body.status?.mayChange, body.status?.holders.map(({ person }) => person)]).toEqual([201, false, ['Maya O.']])
    expect((await all(olu)).code).toBe(403)
    expect((await give(maya, 'secretary', ben)).code).toBe(201)
  })

  it('hands one position to one person, where two do it at once', async () => {
    const [olu, maya, ben] = [await somebody('Olu A.', { roles: ['officers'] }), await somebody('Maya O.'), await somebody('Ben G.')]
    const his = await holds(olu, 'secretary', 'Secretary')
    const version = (await read(olu, 'secretary')).metadata.resourceVersion
    const both = await Promise.all([maya, ben].map((next) => give(olu, 'secretary', next, { version, inPlaceOf: his })))
    expect(both.map(({ code }) => code).sort()).toEqual([201, 409])
    expect(why(both.find(({ code }) => code === 409)!)).toEqual(['PositionChanged'])
    const { status } = await read(olu, 'secretary')
    expect([status.holders.length, status.history?.length]).toEqual([1, 2])
    // And between the look at who may and the change, for the last one who may.
    await database.pool.query('delete from id_positions_held')
    memberships.set(olu.id, { status: 'active', roles: [] })
    const last = await holds(olu, 'president', 'President')
    const now = (await read(olu, 'president')).metadata.resourceVersion
    let first: Awaited<ReturnType<typeof give>> | undefined
    meanwhile = async () => {
      first = await give(olu, 'president', ben, { version: now, inPlaceOf: last })
    }
    // By now it is Ben's, and Olu may not any more.
    expect((await give(olu, 'president', maya, { version: now, inPlaceOf: last })).code).toBe(403)
    expect(first?.code).toBe(201)
    expect(await heldBy(ben, 'president')).toEqual(['Ben G.'])
  })

  it('changes nothing that somebody else changed since it was read', async () => {
    const [olu, maya, ben] = [await somebody('Olu A.', { roles: ['officers'] }), await somebody('Maya O.'), await somebody('Ben G.')]
    const { resourceVersion: version } = (await read(olu, 'secretary')).metadata
    expect((await give(olu, 'secretary', maya, { version })).code).toBe(201)
    expect(why(await give(olu, 'secretary', ben, { version }))).toEqual(['PositionChanged'])
    expect(why(await give(olu, 'secretary', maya))).toEqual(['HoldsIt'])
    // And one that changes just as it is looked into.
    const next = (await read(olu, 'treasurer')).metadata.resourceVersion
    meanwhile = async () => give(olu, 'treasurer', maya, { version: next })
    expect(why(await give(olu, 'treasurer', ben, { version: next }))).toEqual(['PositionChanged'])
    expect(await heldBy(olu, 'treasurer')).toEqual(['Maya O.'])
    // Two share it, where the documents don't say how many.
    expect((await give(olu, 'secretary', ben)).code).toBe(201)
    expect((await heldBy(olu, 'secretary')).sort()).toEqual(['Ben G.', 'Maya O.'])
  })

  it('ends with the first result of a meeting, for positions somebody is elected to', async () => {
    const [olu, maya] = [await somebody('Olu A.', { roles: ['officers'] }), await somebody('Maya O.')]
    const given = (await give(olu, 'secretary', maya)).body.status!.holders[0].name
    await inTransaction(async (tx) =>
      (await positions()).tellResult(tx, tenant, { uid: 'annual', revision: 1, position: { id: 'compost-lead', title: 'Compost Lead' }, oneSeat: false, meeting: { body: 'membership', name: 'Annual meeting', heldOn: day(0), url: 'https://acme.org/meetings/a' }, takes: [{ account: maya.id, how: 'elected', from: day(0), until: day(365) }], leaves: [] })
    )
    // The very forms that worked before.
    expect(why(await give(olu, 'treasurer', maya))).toEqual(['ElectedInMeetings'])
    expect(why(await end(olu, given))).toEqual(['ElectedInMeetings'])
    const { items } = (await all(olu)).body
    // Also one by a name that nobody would know for it: a meeting elected somebody to it.
    expect(items.map(({ metadata: { name }, status }) => [name, status.changedIn, status.mayChange])).toEqual([
      ...['president', 'vice-president', 'secretary', 'treasurer', 'compost-lead'].map((name) => [name, 'Meetings', false]),
    ])
    expect((await call<api.HeldPositionList>(maya, 'listHeldPositions')).body.items.map(({ spec, status }) => [spec.title, spec.meeting?.name, status.changedIn])).toEqual([['Secretary', undefined, 'Meetings'], ['Compost Lead', 'Annual meeting', 'Meetings']])
    // The rest go on.
    expect((await give(olu, 'tool-shed-keeper', maya, { title: 'Tool Shed Keeper' })).code).toBe(201)
  })

  withDocuments('is of the position that is called so in the documents, whatever name somebody types for it', async () => {
    goByPositions([{ id: 'president', title: 'Chair of the Board', elected: true, on: ['board'] }, { id: 'treasurer', title: 'Trésorière', elected: false, on: ['officers'] }])
    const [olu, maya, ben] = [await somebody('Olu A.', { roles: ['officers'] }), await somebody('Maya O.'), await somebody('Ben G.')]
    const typed = (title: string) => give(olu, nameOf(title), ben, { title })
    const names = ['Chair of the Board', 'CHAIR OF THE BOARD', 'The chair of the board', 'Cháir of the Board']
    // It opens the page of that one, and is no way to make another beside it.
    for (const title of names) {
      expect((await read(olu, title)).metadata.name, title).toBe('president')
      expect(await typed(title), title).toMatchObject({ code: 422, body: { details: { causes: [{ field: 'spec.position.name', reason: 'AnotherPosition' }] } } })
    }
    expect((await read(olu, 'chair-of-the-board')).metadata.name).toBe('president')
    expect(why(await give(olu, 'chair-of-the-board', ben))).toEqual(['AnotherPosition'])
    expect(why(await typed('Tresoriere'))).toEqual(['AnotherPosition'])

    await tell({ id: 'president', title: 'Chair of the Board' }, { takes: [maya] })
    for (const title of names) expect(why(await typed(title)), title).toEqual(['ElectedInMeetings'])
    expect(why(await give(olu, 'chair-of-the-board', ben))).toEqual(['ElectedInMeetings'])
    expect((await all(olu)).body.items.map(({ metadata: { name }, status }) => [name, status.changedIn, status.holders.map(({ person }) => person)])).toEqual([['president', 'Meetings', ['Maya O.']], ['treasurer', 'Here', []]])
    expect((await give(olu, 'greeter', ben, { title: 'Greeter' })).code).toBe(201)
  })

  withDocuments('stays the one that was made by hand, beside the one that the documents have since by that title', async () => {
    const [olu, maya, ben] = [await somebody('Olu A.', { roles: ['officers'] }), await somebody('Maya O.'), await somebody('Ben G.')]
    expect((await give(olu, 'chair-of-the-board', ben, { title: 'Chair of the board' })).code).toBe(201)
    goByPositions([{ id: 'president', title: 'Chair of the Board', elected: true, on: ['board'] }])
    const listed = async () => (await all(olu)).body.items.map(({ metadata: { name }, spec, status }) => [name, spec.elected, status.holders.map(({ person }) => person)])
    expect(await listed()).toEqual([['president', true, []], ['chair-of-the-board', true, ['Ben G.']]])
    // By its own id each is itself, also for a meeting, and by hand the one is ended and the other given.
    const [{ name }] = (await read(olu, 'chair-of-the-board')).status.holders
    expect((await end(olu, name)).code).toBe(200)
    expect((await give(olu, 'president', maya)).code).toBe(201)
    expect(await listed()).toEqual([['president', true, ['Maya O.']], ['chair-of-the-board', true, []]])
  })

  it('goes on with whoever set the organization up until the day that somebody else begins', async () => {
    const [olu, maya, ben] = [await somebody('Olu A.'), await somebody('Maya O.'), await somebody('Ben G.')]
    await opener(olu)
    const until = async () => (await all(olu)).body.items?.map(({ status }) => status.mayChangeUntil)
    expect(await until()).toEqual([null, null, null, null])
    const { code, body } = await give(olu, 'president', maya, { from: day(40) })
    expect([code, body.status?.mayChange, body.status?.mayChangeUntil]).toEqual([201, true, { on: day(40), person: 'Maya O.' }])
    expect((await all(maya)).code).toBe(403)
    // One who begins sooner is who it is until.
    expect((await give(olu, 'secretary', ben, { from: day(20) })).code).toBe(201)
    for (const one of await until()) expect(one).toEqual({ on: day(20), person: 'Ben G.' })
    expect((await read(olu, 'treasurer')).status.mayChangeUntil).toEqual({ on: day(20), person: 'Ben G.' })
    // Only where the one who begins may do this.
    expect((await give(olu, 'greeter', ben, { title: 'Greeter', from: day(5) })).body.status?.mayChangeUntil).toEqual({ on: day(20), person: 'Ben G.' })

    await later(21)
    expect((await all(olu)).code).toBe(403)
    expect((await all(ben)).body.items[0].status).toMatchObject({ mayChange: true, mayChangeUntil: null })
  })

  it('asks about nobody else for a member who has no say in it', async () => {
    const [olu, maya] = [await somebody('Olu A.'), await somebody('Maya O.')]
    await opener(olu)
    const greeters = await Promise.all(Array.from({ length: 8 }, (_, nth) => somebody(`Greeter ${nth}`)))
    for (const one of greeters) await holds(one, 'greeter', 'Greeter')
    // Nor does it matter to her that one of them can’t be asked about.
    silent.add(greeters[3].id)
    asked.length = 0
    const { code, body } = await call<api.DetailAccess>(maya, 'readDetailAccess', { name: 'current' })
    expect([code, body.status?.positions, asked]).toEqual([200, false, [maya.id]])
    asked.length = 0
    expect([(await all(maya)).code, asked]).toEqual([403, [maya.id]])
    // It does to whoever would have a say, if nobody else had.
    expect((await all(olu)).code).toBe(503)
  })

  it('is never again for whoever set the organization up, once somebody has begun who may', async () => {
    const [olu, maya, ben] = [await somebody('Olu A.'), await somebody('Maya O.'), await somebody('Ben G.')]
    await opener(olu)
    const begin = async (seen: () => Promise<unknown>) => {
      memberships.set(maya.id, { status: 'active' })
      await database.pool.query('delete from id_positions_held')
      expect((await give(olu, 'president', maya, { from: day(20) })).code).toBe(201)
      await later(21)
      await seen()
      memberships.set(maya.id, { status: 'suspended' })
      for (const who of [olu, maya]) expect((await all(who)).code, who.person).toBe(403)
      expect((await call<api.DetailAccess>(olu, 'readDetailAccess', { name: 'current' })).body.status.positions).toBe(false)
    }
    // It is enough that she was here, or that he looked while she could.
    await begin(() => all(maya))
    await begin(async () => expect((await all(olu)).code).toBe(403))
    // She is back, and it is hers again.
    memberships.set(maya.id, { status: 'active' })
    expect((await all(maya)).code).toBe(200)

    // Also where she had it for no more than a day, and nobody was here since who may.
    await database.pool.query('delete from id_positions_held')
    const hers = (await give(olu, 'president', maya)).body.status!.holders[0].name
    expect((await give(maya, 'president', ben, { inPlaceOf: hers })).code).toBe(201)
    memberships.set(ben.id, { status: 'suspended' })
    expect((await all(olu)).code).toBe(403)
  })

  it('goes on with them too where whoever was to begin may not after all', async () => {
    const [olu, maya, ben] = [await somebody('Olu A.'), await somebody('Maya O.'), await somebody('Ben G.')]
    await opener(olu)
    const hers = (await give(olu, 'president', maya, { from: day(20) })).body.status!.holders[0].name
    await later(21)
    memberships.set(maya.id, { status: 'lapsed' })
    expect((await all(olu)).body.items[0].status).toMatchObject({ mayChange: true, mayChangeUntil: null })
    // Where that can't be found out, nobody can say that it is Olu's.
    silent.add(maya.id)
    expect(why(await all(olu) as never)).toEqual(['MembershipUnknown'])
    silent.clear()
    expect((await give(olu, 'president', ben, { inPlaceOf: hers })).code).toBe(201)
    // From here on it was somebody else's, and is not Olu's again, whatever becomes of them.
    memberships.set(ben.id, { status: 'lapsed' })
    expect((await all(olu)).code).toBe(403)
  })

  it('goes on with them where a result that elected somebody was taken back, or was of long ago', async () => {
    const [olu, maya, ben] = [await somebody('Olu A.'), await somebody('Maya O.'), await somebody('Ben G.')]
    await opener(olu)
    const position = { id: 'president', title: 'President' }
    await tell(position, { takes: [maya] })
    // She had been here, and he had looked.
    expect([(await all(maya)).code, (await all(olu)).code]).toEqual([200, 403])
    await tell(position, { revision: 2 })
    expect([(await all(maya)).code, (await all(olu)).code]).toEqual([403, 200])
    // The minutes of two years ago, and those that have her leave.
    const old = async (uid: string, heldOn: string, more: { takes?: { account: string; how: 'elected'; from: string; until: string }[]; leaves?: { account: string; how: 'term_over' }[] }) =>
      inTransaction(async (tx) => (await positions()).tellResult(tx, tenant, { uid, revision: 1, position, oneSeat: false, meeting: { body: 'membership', name: 'Annual meeting', heldOn, url: 'https://acme.org/meetings/o' }, takes: [], leaves: [], ...more }))
    await old('old', day(-800), { takes: [{ account: maya.id, how: 'elected', from: day(-800), until: day(-435) }] })
    expect([(await all(maya)).code, (await all(olu)).code]).toEqual([403, 200])
    await old('less old', day(-435), { leaves: [{ account: maya.id, how: 'term_over' }] })
    expect((await all(olu)).code).toBe(200)
    // Corrected to somebody else, it is that one's.
    await tell(position, { revision: 3, takes: [ben] })
    expect([(await all(ben)).code, (await all(olu)).code]).toEqual([200, 403])
  })

  it('asks about several holders at once, and never about all of them', async () => {
    const olu = await somebody('Olu A.')
    await opener(olu)
    for (let nth = 0; nth < 20; nth += 1) await holds(await somebody(`Greeter ${nth}`), 'greeter', 'Greeter')
    atOnce.takes = 20
    expect((await all(olu)).code).toBe(200)
    expect(atOnce.most).toBeGreaterThan(1)
    expect(atOnce.most).toBeLessThanOrEqual(8)
  })

  it('leaves nobody without somebody who may, on any day from today on', async () => {
    const [olu, maya, ben] = [await somebody('Olu A.'), await somebody('Maya O.'), await somebody('Ben G.')]
    const his = await holds(olu, 'president', 'President')
    const held = async (person: string) => (await read(olu, 'president')).status.holders.find((one) => one.person === person)!
    // Olu's is over on the day that Maya's begins, so hers is what lets anybody from then on.
    expect((await give(olu, 'president', maya, { inPlaceOf: his, from: day(30) })).code).toBe(201)
    expect(await end(olu, (await held('Maya O.')).name)).toMatchObject({ code: 409, body: { details: { causes: [{ reason: 'LastKeeper' }] } } })
    // It can be handed on again, before any of it has begun.
    expect((await give(olu, 'president', ben, { inPlaceOf: (await held('Maya O.')).name, from: day(60) })).code).toBe(201)
    expect((await read(olu, 'president')).status.holders.map(({ person, from, until }) => [person, from, until])).toEqual([['Olu A.', '2026-01-01', day(30)], ['Maya O.', day(30), day(60)], ['Ben G.', day(60), null]])
    expect(why(await end(olu, (await held('Ben G.')).name))).toEqual(['LastKeeper'])
    // Once somebody else may from before that on, all of it can go.
    expect((await give(olu, 'secretary', ben, { from: day(29) })).code).toBe(201)
    for (const person of ['Ben G.', 'Maya O.']) expect((await end(olu, (await held(person)).name)).code).toBe(200)
    await later(31)
    expect((await all(olu)).code).toBe(403)
    expect((await all(ben)).code).toBe(200)
  })

  it('looks at the days that there were for somebody as well', async () => {
    const [olu, maya, ben] = [await somebody('Olu A.'), await somebody('Maya O.'), await somebody('Ben G.')]
    const his = await holds(olu, 'president', 'President')
    expect((await give(olu, 'president', maya, { inPlaceOf: his, from: day(30) })).code).toBe(201)
    const bens = (await give(olu, 'secretary', ben, { from: day(40) })).body.status!.holders[0].name
    // For ten days nobody may, and then Ben. Without him, nobody ever may again.
    memberships.set(maya.id, { status: 'lapsed' })
    expect(why(await end(olu, bens))).toEqual(['LastKeeper'])
  })

  it('has somebody who is to begin sooner or later than whoever they follow leave no day out', async () => {
    const [olu, maya, ben] = [await somebody('Olu A.'), await somebody('Maya O.'), await somebody('Ben G.')]
    const his = await holds(olu, 'president', 'President')
    const hers = (await give(olu, 'president', maya, { inPlaceOf: his, from: day(30) })).body.status!.holders.find(({ person }) => person === 'Maya O.')!.name
    // In her place, who has yet to begin, from a day after hers: she has it until then, as whoever is followed does.
    expect((await give(olu, 'president', ben, { inPlaceOf: hers, from: day(45) })).code).toBe(201)
    expect((await read(olu, 'president')).status.holders.map(({ person, until }) => [person, until])).toEqual([['Olu A.', day(30)], ['Maya O.', day(45)], ['Ben G.', null]])
    // A day that nobody could before is no reason to keep somebody from anything else.
    await tell({ id: 'president', title: 'President' }, { leaves: [maya] })
    const greeter = await holds(maya, 'greeter', 'Greeter')
    expect((await end(olu, greeter)).code).toBe(200)
  })

  it('has whoever set it up take back what they gave from a day to come', async () => {
    const [olu, maya] = [await somebody('Olu A.'), await somebody('Maya O.')]
    await opener(olu)
    const [{ name }] = (await give(olu, 'president', maya, { from: day(40) })).body.status!.holders
    expect((await end(olu, name)).code).toBe(200)
    expect((await read(olu, 'president')).status).toMatchObject({ mayChange: true, mayChangeUntil: null, holders: [], history: [{ person: 'Maya O.', from: day(40), left: { on: day(40) } }] })
  })

  it('has what was given from a day to come ended by hand until then, also once meetings say', async () => {
    const [olu, maya, ben, cora] = [await somebody('Olu A.', { roles: ['officers'] }), await somebody('Maya O.'), await somebody('Ben G.'), await somebody('Cora D.')]
    const SECRETARY = { id: 'secretary', title: 'Secretary' }
    await give(olu, 'secretary', maya)
    await give(olu, 'secretary', ben, { from: day(20) })
    const holders = async () => (await read(olu, 'secretary')).status.holders.map(({ person, mayEnd, decidedSince }) => [person, mayEnd, decidedSince?.name])
    expect(await holders()).toEqual([['Maya O.', true, undefined], ['Ben G.', true, undefined]])
    // A meeting that decided something else is none that says so of this.
    await tell({ id: 'treasurer', title: 'Treasurer' }, { uid: 'other', takes: [maya] })
    expect(await holders()).toEqual([['Maya O.', false, undefined], ['Ben G.', true, undefined]])
    await tell(SECRETARY, { takes: [cora], leaves: [maya] })
    expect(await holders()).toEqual([['Cora D.', false, undefined], ['Ben G.', true, 'Annual meeting']])
    const { status } = await read(olu, 'secretary')
    expect([status.changedIn, status.mayChange]).toEqual(['Meetings', false])
    const [hers, his] = status.holders.map(({ name }) => name)
    expect(why(await end(olu, hers))).toEqual(['ElectedInMeetings'])
    expect((await end(ben, his)).code).toBe(403)
    // Nobody is given it in his place either: that is a meeting's to say.
    expect(why(await give(olu, 'secretary', olu, { inPlaceOf: his, from: day(20) }))).toEqual(['ElectedInMeetings'])
    expect((await end(olu, his)).code).toBe(200)
    expect(await holders()).toEqual([['Cora D.', false, undefined]])
    // Once somebody has begun, it is a meeting's to end.
    await database.pool.query(`update id_positions_held set left_on = null, left_how = null, ended_at = null, ended_by = null where id = $1`, [his])
    await later(21)
    expect((await holders()).find(([person]) => person === 'Ben G.')?.[1]).toBe(false)
    expect(why(await end(olu, his))).toEqual(['ElectedInMeetings'])
  })

  it('can be ended by hand where a result that elected somebody was taken back', async () => {
    const [olu, maya] = [await somebody('Olu A.', { roles: ['officers'] }), await somebody('Maya O.')]
    const LEAD = { id: 'compost-lead', title: 'Compost Lead' }
    await tell(LEAD, { takes: [maya] })
    expect(why(await give(olu, 'compost-lead', olu, { title: LEAD.title }))).toEqual(['ElectedInMeetings'])
    await tell(LEAD, { revision: 2 })
    const { code, body } = await give(olu, 'compost-lead', maya, { title: LEAD.title })
    expect([code, body.spec?.elected, body.status?.mayChange]).toEqual([201, false, true])
    expect((await end(olu, body.status!.holders[0].name)).code).toBe(200)
  })

  it('takes days that there are, and a name that is not too long', async () => {
    const [olu, maya] = [await somebody('Olu A.', { roles: ['officers'] }), await somebody('Maya O.')]
    for (const [more, field] of [[{ from: '0000-01-01' }, 'spec.from'], [{ until: '0000-01-01' }, 'spec.until']] as const) {
      expect(await give(olu, 'treasurer', maya, more), field).toMatchObject({ code: 422, body: { details: { causes: [{ field }] } } })
    }
    expect((await give(olu, 'treasurer', maya, { from: '0001-01-01' })).code).toBe(201)
    const [most, more] = [100, 101].map((letters) => `Keeper of ${'x'.repeat(letters - 'Keeper of '.length)}`)
    expect((await give(olu, nameOf(most), maya, { title: most })).code).toBe(201)
    // Nobody is shown a page for one that could never be given to anybody.
    expect((await call(olu, 'readPosition', { name: more })).code).toBe(404)
    expect(await give(olu, nameOf(more), maya, { title: more, version: 'x' })).toMatchObject({ code: 422, body: { details: { causes: expect.arrayContaining([expect.objectContaining({ field: 'spec.position.title' })]) } } })
    // Capitals in what it goes by are small ones.
    const { resourceVersion } = (await read(olu, 'secretary')).metadata
    expect((await call<api.Position>(olu, 'createPositionHolder', { body: { spec: { position: { name: 'SECRETARY', resourceVersion }, account: maya.id } } })).body.metadata.name).toBe('secretary')
  })

  it('shows what waits for an address, and has it wait no longer', async () => {
    const [olu, maya] = [await somebody('Olu A.', { roles: ['officers'] }), await somebody('Maya O.')]
    await inTransaction(async (tx) => (await positions()).takeFounding(tx, tenant, [{ email: 'cora@exmaple.com', position: { id: 'secretary', title: 'Secretary' }, from: null, until: null }]))
    // Handed over with nobody else, so whoever is an officer has to be so here.
    await holds(olu, 'president', 'President')
    const [{ name, email }] = (await read(olu, 'secretary')).status.waiting
    expect(email).toBe('cora@exmaple.com')
    expect((await call(maya, 'deleteWaitingPosition', { name })).code).toBe(403)
    expect((await call(olu, 'deleteWaitingPosition', { name })).code).toBe(200)
    expect(why(await call(olu, 'deleteWaitingPosition', { name }))).toEqual(['Ended'])
    expect((await read(olu, 'secretary')).status.waiting).toEqual([])
  })

  it('shows what waits for an address also once a meeting has elected somebody, and has it taken back', async () => {
    const [olu, maya] = [await somebody('Olu A.'), await somebody('Maya O.')]
    const DIRECTOR = { id: 'director', title: 'Director' }
    await inTransaction(async (tx) => (await positions()).takeFounding(tx, tenant, ['cora@example.com', 'dee@example.com'].map((email) => ({ email, position: DIRECTOR, from: null, until: null }))))
    await holds(olu, 'president', 'President')
    await tell(DIRECTOR, { takes: [maya] })
    const { status } = await read(olu, 'director')
    expect([status.changedIn, status.mayChange, status.waiting.map(({ email }) => email)]).toEqual(['Meetings', false, ['cora@example.com', 'dee@example.com']])
    expect((await call(maya, 'deleteWaitingPosition', { name: status.waiting[0].name })).code).toBe(403)
    expect((await call(olu, 'deleteWaitingPosition', { name: status.waiting[0].name })).code).toBe(200)
    expect((await read(olu, 'director')).status.waiting.map(({ email }) => email)).toEqual(['dee@example.com'])
  })

  withDocuments('goes by the positions the documents have, and whom they leave it to', async () => {
    goBy()
    const [olu, garden, records] = [await somebody('Olu A.', { roles: ['secretary'] }), await somebody('Gia N.', { roles: ['Garden Committee Head'] }), await somebody('Rae C.')]
    expect((await all(garden)).code).toBe(403)
    const { items } = (await all(olu)).body
    expect(items.map(({ metadata: { name }, spec: { title, elected, inDocuments, body } }) => [name, title, elected, inDocuments, body?.id])).toEqual([
      ['president', 'President', true, true, 'officers'],
      ['secretary', 'Secretary', true, true, 'officers'],
      ['treasurer', 'Treasurer', true, true, 'officers'],
      ['vice-president', 'Vice President', true, true, 'officers'],
      ['garden-committee-head', 'Garden Committee Head', false, true, 'committee:garden-committee'],
      ['records-committee-head', 'Records Committee Head', false, true, 'committee:records-committee'],
    ])
    expect((await give(olu, 'records-committee-head', records)).code).toBe(201)
    // Whoever did it is on record, and nothing of what was only looked at.
    const { rows } = await database.pool.query(`select subject, path, input #>> '{facts,position,id}' as position, input ->> 'purpose' as purpose from id_policy_decisions where path like '%position%' and input ->> 'purpose' = 'Act'`)
    expect(rows).toEqual([{ subject: olu.id, path: expect.stringContaining('position-keeping'), position: 'records-committee-head', purpose: 'Act' }])
    expect((await database.pool.query(`select 1 from id_policy_decisions where path like '%/positions/%' or path like '%/bodies/%' or input ->> 'purpose' = 'Show'`)).rows).toEqual([])
  })

  withDocuments('leaves it to somebody else, one position at a time, where the documents do', async () => {
    goBy({
      name: 'position-keeping',
      rego: `# METADATA
# title: Who may write down who holds which position
# description: The head of the garden committee, for those that nobody is elected to.
package org.fairgarden.authorities.policies["position-keeping"]

import rego.v1

default allow := false

allow if {
	not input.facts.elected
	"garden committee head" in {lower(role) | some role in input.facts.roles}
}

# METADATA
# title: Who may write down who holds which position
# entrypoint: true
# custom:
#   kind: permission
#   standard: "authorities.fairgarden.org/policies/position-keeping"
decision := {"allow": allow, "reasons": {}, "missing": []}
`,
    })
    const [olu, gia, rae] = [await somebody('Olu A.', { roles: ['President'] }), await somebody('Gia N.', { roles: ['Garden committee head'] }), await somebody('Rae C.')]
    expect((await all(olu)).code).toBe(403)
    expect((await all(gia)).body.items.filter(({ status }) => status.mayChange).map(({ metadata: { name } }) => name)).toEqual(['garden-committee-head', 'records-committee-head'])
    expect((await give(gia, 'records-committee-head', rae)).code).toBe(201)
    expect((await give(gia, 'secretary', rae, { version: 'x' })).code).toBe(403)
  })

  withDocuments('is over for whoever set the organization up, whatever its documents say later', async () => {
    const [olu, maya] = [await somebody('Olu A.'), await somebody('Maya O.')]
    await opener(olu)
    expect((await give(olu, 'chair', maya, { title: 'Chair' })).code).toBe(201)
    expect([(await all(olu)).code, (await all(maya)).code]).toEqual([403, 200])
    // Documents that have a President and no Chair, others that leave it to a Registrar, and none again.
    for (const begin of [() => goBy(), () => leaveItTo(['Registrar']), () => leaveItTo([]), () => leaveItTo({ president: ['President'], any: ['Registrar'] })]) {
      begin()
      expect((await all(olu)).code).toBe(403)
      expect((await give(olu, 'president', olu, { version: 'x' })).code).toBe(403)
      expect((await call<api.DetailAccess>(olu, 'readDetailAccess', { name: 'current' })).body.status.positions).toBe(false)
    }
  })

  withDocuments('is over one position at a time for them, where the documents leave each to somebody else', async () => {
    leaveItTo({ treasurer: ['President'], any: ['Registrar'] })
    const [olu, maya, ben] = [await somebody('Olu A.'), await somebody('Maya O.'), await somebody('Ben G.')]
    await opener(olu)
    const theirs = async () => (await all(olu)).body.items?.filter(({ status }) => status.mayChange).map(({ metadata: { name } }) => name)
    expect((await give(olu, 'president', maya)).code).toBe(201)
    expect(await theirs()).toEqual(['president', 'registrar'])
    memberships.set(maya.id, { status: 'suspended' })
    expect(await theirs()).toEqual(['president', 'registrar'])
    expect((await give(olu, 'registrar', ben)).code).toBe(201)
    expect((await all(olu)).code).toBe(403)
    // Whoever could keep some goes on with nothing, where other documents leave all of it to somebody else.
    memberships.set(maya.id, { status: 'active' })
    leaveItTo(['Treasurer'])
    for (const who of [olu, maya, ben]) expect((await all(who)).code, who.person).toBe(403)
  })

  withDocuments('has whoever kept it give what the documents leave it to by now, to somebody else, and do nothing besides', async () => {
    leaveItTo(['President'])
    const [olu, maya, ben, rae] = [await somebody('Olu A.'), await somebody('Maya O.'), await somebody('Ben G.'), await somebody('Rae C.')]
    await opener(olu)
    const hers = (await give(olu, 'president', maya)).body.status!.holders[0].name
    const his = (await give(maya, 'greeter', ben, { title: 'Greeter' })).body.status!.holders[0].name
    expect((await all(maya)).body.items.map(({ status }) => [status.mayChange, status.mayOnlyGive])).toEqual(Array.from({ length: 4 }, () => [true, false]))

    leaveItTo(['Registrar'])
    expect((await all(maya)).body.items.map(({ metadata: { name }, status }) => [name, status.mayChange, status.mayOnlyGive, status.holders.map(({ mayEnd }) => mayEnd)])).toEqual([
      ['president', false, false, [false]],
      ['registrar', false, true, []],
      ['treasurer', false, false, []],
      ['greeter', false, false, [false]],
    ])
    expect((await call<api.DetailAccess>(maya, 'readDetailAccess', { name: 'current' })).body.status.positions).toBe(true)
    for (const who of [olu, ben, rae]) expect((await all(who)).code, who.person).toBe(403)
    // Not to herself, and nothing but that one.
    expect(why(await give(maya, 'registrar', maya))).toEqual(['NotThemselves'])
    for (const name of ['president', 'treasurer', 'greeter', 'archivist']) expect((await give(maya, name, rae, { version: 'x' })).code, name).toBe(403)
    for (const name of [hers, his]) expect((await end(maya, name)).code).toBe(403)
    expect((await give(maya, 'president', rae, { version: 'x', inPlaceOf: hers })).code).toBe(403)
    // From a day to come it is hers until then, and what she gave is not hers to end or to hand to another.
    const raes = (await give(maya, 'registrar', rae, { from: day(20) })).body.status!.holders[0]
    expect([raes.person, raes.mayEnd]).toEqual(['Rae C.', false])
    expect((await end(maya, raes.name)).code).toBe(403)
    expect((await give(maya, 'registrar', ben, { from: day(20), inPlaceOf: raes.name })).code).toBe(403)

    expect((await give(maya, 'registrar', ben)).code).toBe(201)
    expect((await all(ben)).body.items.map(({ status }) => status.mayChange)).toEqual([true, true, true, true])
    // That is for good: also while he is on hold.
    for (const status of ['active', 'suspended']) {
      memberships.set(ben.id, { status })
      for (const who of [olu, maya]) expect((await all(who)).code, `${who.person} ${status}`).toBe(403)
    }
  })

  withDocuments('has nobody go on with it who is not in good standing, or does not hold it any more', async () => {
    leaveItTo(['President'])
    const [maya, ben, rae] = [await somebody('Maya O.'), await somebody('Ben G.'), await somebody('Rae C.')]
    const hers = await holds(maya, 'president', 'President')
    expect((await all(maya)).code).toBe(200)
    expect((await give(maya, 'president', ben, { inPlaceOf: hers })).code).toBe(201)
    leaveItTo(['Registrar'])
    // It goes by the position, whoever has it by now, and ends with it.
    expect([(await all(maya)).code, (await all(ben)).code]).toEqual([403, 200])
    memberships.set(ben.id, { status: 'lapsed' })
    expect((await all(ben)).code).toBe(403)
    memberships.set(ben.id, { status: 'active' })
    // Somebody has it whose membership can’t be found out: then nobody can say that it waits.
    await holds(rae, 'registrar', 'Registrar')
    silent.add(rae.id)
    expect(why(await all(ben) as never)).toEqual(['MembershipUnknown'])
    silent.clear()
    memberships.set(rae.id, { status: 'suspended' })
    expect((await all(ben)).code).toBe(200)
    memberships.set(rae.id, { status: 'active' })
    expect((await all(ben)).code).toBe(403)
    memberships.set(rae.id, { status: 'suspended' })
    expect((await all(ben)).code).toBe(403)
  })

  withDocuments('has nobody go on with it where the documents leave it to nobody, to a committee, or to a meeting', async () => {
    leaveItTo(['President'])
    const [olu, maya] = [await somebody('Olu A.'), await somebody('Maya O.')]
    await holds(maya, 'president', 'President')
    expect((await all(maya)).code).toBe(200)
    for (const keepers of [[], ['records committee']]) {
      leaveItTo(keepers)
      expect((await all(maya)).code, String(keepers)).toBe(403)
    }
    leaveItTo(['Registrar'], [PRESIDENT, { ...REGISTRAR, elected: true }, TREASURER])
    expect((await all(maya)).code).toBe(200)
    await tell({ id: 'treasurer', title: 'Treasurer' }, { takes: [olu] })
    expect((await all(maya)).code).toBe(403)
    // The meeting elects them, and it is theirs.
    await tell({ id: 'registrar', title: 'Registrar' }, { uid: 'next', takes: [olu] })
    expect((await all(olu)).code).toBe(200)
  })

  withDocuments('has whoever kept it go on where somebody the documents name was elected by mistake', async () => {
    leaveItTo(['President'])
    const [maya, ben] = [await somebody('Maya O.'), await somebody('Ben G.')]
    await holds(maya, 'president', 'President')
    await all(maya)
    leaveItTo(['Registrar'])
    await tell({ id: 'registrar', title: 'Registrar' }, { takes: [ben] })
    expect([(await all(ben)).code, (await all(maya)).code]).toEqual([200, 403])
    await tell({ id: 'registrar', title: 'Registrar' }, { revision: 2 })
    expect([(await all(ben)).code, (await all(maya)).code]).toEqual([403, 200])
  })

  withDocuments('has what the documents have no more ended by hand, also where meetings say who is elected', async () => {
    const elected = { ...HISTORIAN, elected: true }
    goByPositions([PRESIDENT, elected])
    const [olu, maya, ben] = [await somebody('Olu A.'), await somebody('Maya O.'), await somebody('Ben G.')]
    await holds(olu, 'president', 'President')
    await tell(HISTORIAN, { takes: [maya] })
    const seen = async () => {
      const { spec, status } = await read(olu, 'historian')
      return [spec.inDocuments, spec.noLongerInDocuments, status.changedIn, status.mayChange, status.holders.map(({ mayEnd }) => mayEnd)]
    }
    expect(await seen()).toEqual([true, false, 'Meetings', false, [false]])
    const [{ name }] = (await read(olu, 'historian')).status.holders
    expect(why(await end(olu, name))).toEqual(['ElectedInMeetings'])
    goByPositions([PRESIDENT])
    expect(await seen()).toEqual([false, true, 'Meetings', false, [true]])
    // Nobody is given it any more by hand, and nobody else ends it.
    expect(why(await give(olu, 'historian', ben))).toEqual(['ElectedInMeetings'])
    expect((await end(maya, name)).code).toBe(403)
    expect((await end(olu, name)).code).toBe(200)
    expect((await call<api.HeldPositionList>(maya, 'listHeldPositions')).body.items).toEqual([])
    // One that they never had, and a meeting elected somebody to, is that meeting’s to end.
    await tell({ id: 'compost-lead', title: 'Compost Lead' }, { uid: 'lead', takes: [maya] })
    const lead = await read(olu, 'compost-lead')
    expect([lead.spec.noLongerInDocuments, lead.status.holders.map(({ mayEnd }) => mayEnd)]).toEqual([false, [false]])
  })

  withDocuments('keeps it with the last one who may, where whoever follows them may not', async () => {
    goBy({
      name: 'position-keeping',
      rego: `# METADATA
# title: Who may write down who holds which position
# description: The secretary, once they have learned how, which the service that keeps the membership says.
package org.fairgarden.authorities.policies["position-keeping"]

import rego.v1

default allow := false

allow if {
	"secretary" in {lower(role) | some role in input.facts.roles}
	"knows the records" in {lower(role) | some role in input.facts.roles}
}

# METADATA
# title: Who may write down who holds which position
# entrypoint: true
# custom:
#   kind: permission
#   standard: "authorities.fairgarden.org/policies/position-keeping"
decision := {"allow": allow, "reasons": {}, "missing": []}
`,
    })
    const [olu, maya, ben] = [await somebody('Olu A.', { roles: ['Knows the records'] }), await somebody('Maya O.', { roles: ['Knows the records'] }), await somebody('Ben G.')]
    const his = await holds(olu, 'secretary', 'Secretary')
    expect(await give(olu, 'secretary', ben, { inPlaceOf: his })).toMatchObject({ code: 409, body: { details: { causes: [{ reason: 'LastKeeper' }] } } })
    expect(await heldBy(olu, 'secretary')).toEqual(['Olu A.'])
    expect((await read(olu, 'secretary')).status.history).toHaveLength(1)
    expect((await give(olu, 'secretary', maya, { inPlaceOf: his })).code).toBe(201)
    expect(await heldBy(maya, 'secretary')).toEqual(['Maya O.'])
  })

  withDocuments('leaves no position without somebody who may, whichever is changed', async () => {
    goBy({
      name: 'position-keeping',
      rego: `# METADATA
# title: Who may write down who holds which position
# description: The secretary, and the president but for whoever keeps the money.
package org.fairgarden.authorities.policies["position-keeping"]

import rego.v1

default allow := false

allow if "secretary" in {lower(role) | some role in input.facts.roles}

allow if {
	input.facts.position.id != "treasurer"
	"president" in {lower(role) | some role in input.facts.roles}
}

# METADATA
# title: Who may write down who holds which position
# entrypoint: true
# custom:
#   kind: permission
#   standard: "authorities.fairgarden.org/policies/position-keeping"
decision := {"allow": allow, "reasons": {}, "missing": []}
`,
    })
    const [olu, maya] = [await somebody('Olu A.'), await somebody('Maya O.')]
    await holds(maya, 'president', 'President')
    const his = await holds(olu, 'secretary', 'Secretary')
    expect(why(await end(olu, his))).toEqual(['LastKeeper'])
    expect((await give(olu, 'secretary', maya, { inPlaceOf: his })).code).toBe(201)
  })

  withDocuments('is of none of several that are called the same, until somebody says which', async () => {
    goByPositions(['garden', 'tools'].map((committee) => ({ id: `${committee}-committee-chair`, title: 'Chair', elected: false, on: [`committee:${committee}`] })))
    const [olu, maya, ben] = [await somebody('Olu A.', { roles: ['officers'] }), await somebody('Maya O.'), await somebody('Ben G.')]
    for (const name of ['Chair', 'chair', 'the CHAIR']) expect(await call(olu, 'readPosition', { name }), name).toMatchObject({ code: 404, body: { details: { causes: [{ reason: 'SeveralPositions' }] } } })
    // Nor is it a third one.
    expect(why(await give(olu, 'chair', maya, { title: 'Chair', version: 'x' }))).toEqual(['AnotherPosition'])
    expect((await give(olu, 'garden-committee-chair', maya)).code).toBe(201)
    expect((await give(olu, 'tools-committee-chair', ben)).code).toBe(201)
    expect((await all(olu)).body.items.map(({ metadata: { name }, status }) => [name, status.holders.map(({ person }) => person)])).toEqual([['garden-committee-chair', ['Maya O.']], ['tools-committee-chair', ['Ben G.']]])
  })

  withDocuments('has as many hold it as the documents have seats, on any day', async () => {
    goBy({
      name: 'positions',
      rego: `# METADATA
# title: The positions there are
# description: One with a single seat, and one with two.
package org.fairgarden.authorities.policies.positions

import rego.v1

# METADATA
# title: The positions there are
# entrypoint: true
# custom:
#   kind: statement
#   terms:
#     - positions
#   standard: "authorities.fairgarden.org/policies/positions"
decision := {
	"statement": "The positions there are.",
	"terms": {"positions": [
		{"id": "secretary", "title": "Secretary", "elected": true, "on": ["officers"], "seats": 1},
		{"id": "greeter", "title": "Greeter", "elected": false, "on": [], "seats": 2},
	]},
	"missing": [],
}
`,
    })
    const [olu, maya, ben, rae] = [await somebody('Olu A.', { roles: ['officers'] }), await somebody('Maya O.'), await somebody('Ben G.'), await somebody('Rae C.')]
    const holderOf = async (position: string, person: string) => (await read(olu, position)).status.holders.find((held) => held.person === person)!.name
    expect((await give(olu, 'secretary', maya, { from: day(-90) })).code).toBe(201)
    expect(why(await give(olu, 'secretary', ben))).toEqual(['SeatsTaken'])
    expect((await give(olu, 'secretary', ben, { from: day(30), inPlaceOf: await holderOf('secretary', 'Maya O.') })).code).toBe(201)
    // Maya has the one seat until that day: in Ben's place somebody can be from then on, and not before.
    expect(why(await give(olu, 'secretary', rae, { inPlaceOf: await holderOf('secretary', 'Ben G.') }))).toEqual(['SeatsTaken'])
    expect((await give(olu, 'secretary', rae, { from: day(30), inPlaceOf: await holderOf('secretary', 'Ben G.') })).code).toBe(201)

    for (const one of [maya, ben]) expect((await give(olu, 'greeter', one)).code).toBe(201)
    expect(why(await give(olu, 'greeter', rae))).toEqual(['SeatsTaken'])
    expect((await give(olu, 'greeter', rae, { inPlaceOf: await holderOf('greeter', 'Ben G.') })).code).toBe(201)
    expect((await heldBy(olu, 'greeter')).sort()).toEqual(['Maya O.', 'Rae C.'])
  })
})
