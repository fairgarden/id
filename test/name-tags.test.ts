import { execFileSync, spawnSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { mkdtempSync } from 'node:fs'
import http from 'node:http'
import type { AddressInfo } from 'node:net'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import type * as api from '@fairgarden/id/lib/api/schemas'
import type { Route, RouteContext } from '@fairgarden/id/lib/server/api-route'
import type { Service } from '@fairgarden/id/lib/server/config'
import { ROOT, useDatabase } from './helpers/database'
import { OTHER_SITE, SITE } from './helpers/site'

/** What a call answers: what was asked for, or why not. */
type Answer<Body> = Body & Partial<Pick<api.Status, 'reason' | 'message' | 'details'>>

/** What the service that keeps the membership has of each, by account: nothing, of somebody it does not know. */
const memberships = new Map<string, { status: string; since: string; roles?: string[] }>()
const SINCE = '2019-03-04T12:00:00.000Z'
// Building an organization's documents needs the opa CLI, so what goes by them is skipped where there is none.
const withDocuments = it.skipIf(spawnSync(process.env.OPA ?? 'opa', ['version']).status !== 0)

describe('making name tags', () => {
  const database = useDatabase()
  let members: http.Server
  let services: Service[]
  let down = false
  /** Of whom it doesn't say anything right now. */
  const silent = new Set<string>()
  /** What happens while that service is asked about somebody. */
  let meanwhile: ((subject: string) => Promise<unknown>) | undefined
  const asked: string[] = []

  beforeAll(async () => {
    process.env.FG_POLICY_BUNDLE = 'none'
    members = http.createServer(async (req, res) => {
      let body = ''
      for await (const chunk of req) body += chunk
      const { request } = JSON.parse(body) as { request: { uid: string; subject: string; scopes: string[] } }
      expect(request.scopes).toEqual(['membership'])
      asked.push(request.subject)
      await meanwhile?.(request.subject)
      res.writeHead(down || silent.has(request.subject) ? 500 : 200, { 'content-type': 'application/json' })
      const has = memberships.get(request.subject)
      res.end(JSON.stringify({ kind: 'ClaimsReview', response: { uid: request.uid, claims: has ? { membership: { roles: [], ...has } } : {} } }))
    })
    await new Promise<void>((resolve) => void members.listen(0, '127.0.0.1', resolve))
    const url = `http://127.0.0.1:${(members.address() as AddressInfo).port}`
    services = [{ id: 'members', name: 'Members', names: {}, url: 'https://acme.org/members', jwksUri: `${url}/jwks`, redirectUris: [], postLogoutRedirectUris: [], claims: { membership: ['membership'] }, claimsEndpoint: url, requires: [] }]
  })
  afterAll(() => void members.close())
  beforeEach(async () => {
    down = false
    meanwhile = undefined
    memberships.clear()
    silent.clear()
    asked.length = 0
    // With who had which username, or nobody else here could go by “Maya O.” again.
    for (const table of ['id_name_tag_batches', 'id_name_tag_trays', 'id_accounts', 'id_username_digests']) await database.pool.query(`delete from ${table}`)
  })

  let people = 0
  type Has = { preferredName?: string | null; legalName?: string; status?: string; roles?: string[]; joins?: boolean; since?: string; site?: typeof SITE }
  /** Somebody signed in, who has started to join, and is a member unless it is said otherwise. */
  const somebody = async ({ preferredName = null, legalName = 'Somebody Else Entirely', status = 'active', roles = [], joins = true, since = SINCE, site = SITE }: Has = {}) => {
    const { proveEmail, updateProfile, startJoining, findAccount } = await import('@fairgarden/id/lib/server/accounts')
    const { adapterFor } = await import('@fairgarden/id/lib/server/adapter')
    const { db } = await import('@fairgarden/id/lib/server/db')
    const email = `tags-${(people += 1)}@example.com`
    const { id } = (await proveEmail(await db(), site.tenant, email)).account
    await updateProfile(await db(), site.tenant, id, { legalName, preferredName })
    if (joins) await startJoining(await db(), site.tenant, id)
    if (status) memberships.set(id, { status, since, roles })
    const uid = `uid-${id}`
    await adapterFor(site.tenant)('Session').upsert(`session-${id}`, { uid, accountId: id, loginTs: 1 } as never, 600)
    const { standingOf } = await import('@fairgarden/id/lib/server/usernames')
    const now = async () => (await findAccount(await db(), site.tenant, id))!
    return { id, email, uid, site, person: preferredName ?? legalName, now, username: standingOf(await now()).username! }
  }
  type Somebody = Awaited<ReturnType<typeof somebody>>
  const officer = (more: Has = {}) => somebody({ preferredName: `Officer ${'ABCDEFGHIJKLMNOPQRSTUVWXYZ'[people % 26]}`, roles: ['officers'], ...more })

  /** What the API answers them: each a request of its own, and an error its Status. */
  const call = async <Body = api.Status>(who: Somebody, operation: string, { name = '', body, over = {} }: { name?: string; body?: unknown; over?: Partial<RouteContext> } = {}) => {
    const { ROUTES } = await import('@fairgarden/id/lib/server/api')
    const { parse } = await import('@fairgarden/id/lib/server/api-http')
    const { asOneRequest } = await import('@fairgarden/id/lib/server/passing')
    const route: Route = ROUTES.find(({ operationId }) => operationId === operation)!
    const provider = { createContext: () => ({}), Session: { get: async () => ({ accountId: who.id, uid: who.uid }) } }
    const context = { request: new Request('http://localhost/x'), params: { name }, locale: 'en', site: who.site, services, provider, oidc: {}, ...over } as unknown as RouteContext
    try {
      const result = await asOneRequest(async () => route.handle(context, route.body ? parse(route.body, body) : undefined))
      return 'body' in result ? { code: result.status, body: result.body as Body } : { code: 0, body: {} as Body }
    } catch (error) {
      const { ApiError } = await import('@fairgarden/id/lib/server/errors')
      if (!(error instanceof ApiError)) throw error
      return { code: error.code, body: error.toStatus() as Body }
    }
  }
  const search = async (who: Somebody, spec: { name?: string; from?: number } = {}) => (await call<api.NameTagSearch>(who, 'createNameTagSearch', { body: { spec } })).body.status
  const make = (who: Somebody, whose: { username: string; person: string }[], more: Partial<api.NameTagBatchCreate['spec']> = {}, name: string = randomUUID()) =>
    call<Answer<api.NameTagBatch>>(who, 'createNameTagBatch', { body: { metadata: { name }, spec: { on: { kind: 'Tray', tray: 'canon-mp' }, memberSince: true, people: whose.map(({ username, person }) => ({ username, person })), ...more } } })
  const read = async (who: Somebody, name: string) => call<api.NameTagBatch>(who, 'readNameTagBatch', { name })
  const why = ({ body }: { body: Partial<Pick<api.Status, 'details'>> }) => body.details?.causes?.map(({ field, reason }) => [field, reason])

  it('is for whoever may check a preferred name, and for nobody else, whatever they ask', async () => {
    const [olu, maya, lapsed] = [await officer(), await somebody({ preferredName: 'Maya O.' }), await somebody({ preferredName: 'Lee K.', status: 'lapsed' })]
    const { body } = await make(olu, [maya])
    const everything: [string, Parameters<typeof call>[2]?][] = [
      ['createNameTagSearch', { body: { spec: {} } }],
      ['createNameTagBatch', { body: { metadata: { name: randomUUID() }, spec: { on: { kind: 'Pictures' }, memberSince: true, people: [{ username: maya.username, person: maya.person }] } } }],
      ['listNameTagBatches'],
      ['readNameTagBatch', { name: body.metadata.name }],
      ['createNameTagChip', { name: body.metadata.name, body: { spec: { username: maya.username, written: true } } }],
      ['listNameTagTrays'],
      ['patchNameTagTray', { name: 'canon-mp', body: { metadata: { resourceVersion: null }, spec: { move: { right: 1, down: 0 } } } }],
    ]
    for (const [operation, sent] of everything) {
      for (const who of [maya, lapsed]) {
        const { code, body: said } = await call(who, operation, sent)
        expect([code, said.message], operation).toEqual([403, 'Making name tags is for somebody else here.'])
      }
      // Without a service that keeps the membership there is no address for a tag, nor can anybody say who may.
      expect((await call(olu, operation, { ...sent, over: { services: [] } })).code, operation).toBe(503)
      expect((await call(olu, operation, { ...sent, over: { services: [{ ...services[0], url: undefined }] } })).code, operation).toBe(403)
      down = true
      expect((await call(olu, operation, sent)).code, operation).toBe(503)
      down = false
      expect((await call(olu, operation, sent)).code, operation).toBeLessThan(300)
    }
    // Nor before their own address is proven, whatever their role.
    await database.pool.query('update id_accounts set email_verified = false where id = $1', [olu.id])
    expect((await call(olu, 'listNameTagBatches')).code).toBe(403)
  })

  it('finds people by the name they go by or their username, those who want a tag first', async () => {
    const olu = await officer({ preferredName: 'Olu P.' })
    const [maya, jose, li] = [await somebody({ preferredName: 'Maya O.' }), await somebody({ preferredName: 'José Ruiz' }), await somebody({ preferredName: '李伟' })]
    // Neither has a username: one has not started to join, and the other said nothing of their legal name being in it.
    await somebody({ preferredName: 'Ned New', joins: false })
    await somebody({ legalName: 'Lena Legal' })
    expect((await search(olu)).people.map(({ person }) => person)).toEqual(['José Ruiz', 'Maya O.', 'Olu P.', '李伟'])
    expect((await search(olu, { name: 'jose r' })).people).toEqual([{ username: jose.username, person: 'José Ruiz', checked: false, locked: false, own: false, last: null }])
    expect((await search(olu, { name: 'MAYA-O' })).people.map(({ person }) => person)).toEqual(['Maya O.'])
    expect((await search(olu, { name: '李' })).people.map(({ username }) => username)).toEqual([li.username])
    for (const nothing of ['Lena', 'Ned', 'Somebody', maya.email]) expect((await search(olu, { name: nothing })).people).toEqual([])
    expect((await search(olu, { name: 'olu' })).people[0].own).toBe(true)
    expect((await search(olu, { from: 3 }))).toMatchObject({ people: [{ person: '李伟' }], next: null })

    await make(olu, [maya, jose])
    expect((await search(olu)).people.map(({ person }) => person)).toEqual(['Olu P.', '李伟'])
    // Somebody who has one is found by name, after whoever has none.
    expect((await search(olu, { name: 'o' })).people.map(({ person, last }) => [person, last?.outdated])).toEqual([['Olu P.', undefined], ['José Ruiz', false], ['Maya O.', false]])
  })

  it('lists members in good standing alone, also of those who are looked for, and nobody where that can’t be told', async () => {
    const olu = await officer({ preferredName: 'Olu P.' })
    const [maya, bo] = [await somebody({ preferredName: 'Maya O.' }), await somebody({ preferredName: 'Bo L.', status: 'probationary' })]
    // On the way in, lapsed, on hold, and an advisor from outside: each with a username, and none with a tag.
    const others = [await somebody({ preferredName: 'Mara New', status: '' }), await somebody({ preferredName: 'Mara Lapsed', status: 'lapsed' }), await somebody({ preferredName: 'Mara Held', status: 'on_hold' }), await somebody({ preferredName: 'Mara Advises', status: 'advisor' })]
    for (const { username } of others) expect(username).toBeTruthy()
    const wanting = await search(olu)
    expect(wanting).toMatchObject({ people: [{ person: 'Bo L.' }, { person: 'Maya O.' }, { person: 'Olu P.' }], next: null })
    expect(await search(olu, { name: 'mar' })).toEqual({ people: [], next: null })
    expect(await search(olu, { name: others[1].username })).toEqual({ people: [], next: null })
    // One of them a member by now.
    memberships.set(others[0].id, { status: 'active', since: SINCE })
    expect((await search(olu, { name: 'mara' })).people.map(({ person }) => person)).toEqual(['Mara New'])
    for (const [who, name] of [[maya, 'maya'], [others[1], 'lapsed']] as const) {
      silent.add(who.id)
      const { code, body } = await call(olu, 'createNameTagSearch', { body: { spec: { name } } })
      expect([code, JSON.stringify(body).includes(who.person)]).toEqual([503, false])
      expect(why({ body })).toEqual([[undefined, 'MembershipUnknown']])
      silent.clear()
    }
    expect((await search(olu, { name: 'bo l' })).people).toMatchObject([{ username: bo.username }])
  })

  it('reads on until 25 are found, four times at most, and says where to go on', { timeout: 60_000 }, async () => {
    const olu = await officer({ preferredName: 'Olu P.' })
    const { proveEmail, updateProfile, startJoining } = await import('@fairgarden/id/lib/server/accounts')
    const { db } = await import('@fairgarden/id/lib/server/db')
    /** So many people one after the other by their names, of whom only some are members. */
    const many = async (family: string, count: number, isOne: (at: number) => boolean) => {
      for (let at = 0; at < count; at += 1) {
        const { id } = (await proveEmail(await db(), SITE.tenant, `${family}-${at}@example.com`)).account
        await updateProfile(await db(), SITE.tenant, id, { legalName: 'Somebody Else Entirely', preferredName: `${family} ${String.fromCharCode(97 + Math.floor(at / 26), 97 + (at % 26))}q` })
        await startJoining(await db(), SITE.tenant, id)
        memberships.set(id, { status: isOne(at) ? 'active' : 'lapsed', since: SINCE })
      }
    }
    await many('Every', 60, (at) => at % 2 === 0)
    asked.length = 0
    const first = await search(olu, { name: 'every' })
    expect(first.people).toHaveLength(25)
    // Two groups were enough, and the last of them it had no room for is where the next begins.
    expect(first.next).toBe(49)
    expect(asked.filter((id) => id !== olu.id)).toHaveLength(50)
    const rest = await search(olu, { name: 'every', from: first.next! })
    expect(rest).toMatchObject({ next: null, people: { length: 5 } })
    expect(new Set([...first.people, ...rest.people].map(({ username }) => username)).size).toBe(30)

    await many('Rarely', 110, (at) => at === 105)
    asked.length = 0
    const nobody = await search(olu, { name: 'rarely' })
    expect(nobody).toEqual({ people: [], next: 100 })
    expect(asked.filter((id) => id !== olu.id)).toHaveLength(100)
    expect(await search(olu, { name: 'rarely', from: 100 })).toMatchObject({ next: null, people: [{ person: 'Rarely ebq' }] })
  })

  it('says nothing to a tag of a legal name that its owner has not agreed to', async () => {
    const { agreeToUsername, findAccount } = await import('@fairgarden/id/lib/server/accounts')
    const { db } = await import('@fairgarden/id/lib/server/db')
    const olu = await officer()
    const lena = await somebody({ legalName: 'Lena Legal' })
    expect((await make(olu, [{ username: 'lena-legal', person: 'Lena Legal' }])).code).toBe(409)
    // One that somebody gave them, which shows nothing of it, is no yes either.
    await database.pool.query(`insert into id_usernames (tenant, username, account_id, instead_of) values ('one.test', 'garden-friend', $1, 'lena-legal')`, [lena.id])
    await database.pool.query(`update id_accounts set username = 'garden-friend' where id = $1`, [lena.id])
    expect((await search(olu, { name: 'garden' })).people).toEqual([])
    expect((await search(olu, { name: 'Lena' })).people).toEqual([])
    await database.pool.query(`delete from id_usernames where account_id = $1`, [lena.id])
    await database.pool.query(`update id_accounts set username = null where id = $1`, [lena.id])
    await (await db()).transaction(async (tx) => agreeToUsername(tx, (await findAccount(tx, SITE.tenant, lena.id))!, 'lena-legal'))
    expect((await search(olu, { name: 'Lena' })).people).toMatchObject([{ username: 'lena-legal', person: 'Lena Legal' }])
    expect((await make(olu, [{ username: 'lena-legal', person: 'Lena Legal' }])).code).toBe(201)
  })

  it('makes a tag for each, or none where somebody can’t have one, and says who and not why', async () => {
    const olu = await officer()
    const [maya, bo] = [await somebody({ preferredName: 'Maya O.' }), await somebody({ preferredName: 'Bo L.', status: 'probationary', since: '2024-01-31T12:00:00Z' })]
    const others = [await somebody({ preferredName: 'Lee K.', status: 'lapsed' }), await somebody({ preferredName: 'Ad Visor', status: 'advisor' }), await somebody({ preferredName: 'Ned New', status: '' })]
    const refused = await make(olu, [maya, ...others, { ...bo, person: 'Bo Lee' }, { username: 'nobody-here', person: 'Nobody' }])
    expect(refused.code).toBe(409)
    expect(why(refused)).toEqual([['spec.people.1', 'NotPossible'], ['spec.people.2', 'NotPossible'], ['spec.people.3', 'NotPossible'], ['spec.people.4', 'DetailChanged'], ['spec.people.5', 'DetailChanged']])
    expect(new Set(refused.body.details!.causes!.slice(0, 3).map(({ message }) => message)).size).toBe(1)
    // Under what the page says over it, that no tag was made.
    const alone = await make(olu, [others[0]])
    expect([refused, alone].map((answer) => (answer.body as { message?: string }).message)).toEqual(['Some of them can’t have a name tag as it is.', 'They can’t have a name tag as it is.'])
    expect((await call<api.NameTagBatchList>(olu, 'listNameTagBatches')).body.items).toEqual([])

    const { code, body } = await make(olu, [maya, bo, maya])
    expect(code).toBe(201)
    expect(body.spec).toEqual({ on: { kind: 'Tray', tray: 'canon-mp' }, memberSince: true })
    expect(body.status.by).toBe(olu.person)
    expect(body.status.tags).toEqual([
      { username: 'maya-o', person: 'Maya O.', address: 'https://acme.org/members/maya-o', memberSince: SINCE, checked: false, locked: false, own: false, chipTimestamp: null },
      expect.objectContaining({ username: 'bo-l', memberSince: '2024-01-31T12:00:00.000Z' }),
    ])
    expect([body.status.outdated, body.status.impossible]).toEqual([[], []])
    // Where no documents say who may lock a name, nobody may.
    expect(body.status.may.lock).toBe(false)
    // Without since when, that isn't kept either.
    const without = await make(olu, [maya], { memberSince: false, on: { kind: 'Fold', size: 'Neck' } })
    expect(without.body.status.tags[0].memberSince).toBeNull()
    expect(without.body.spec.on).toEqual({ kind: 'Fold', size: 'Neck' })
    // Theirs is one as well.
    expect((await make(olu, [olu])).body.status.tags[0].own).toBe(true)
  })

  it('makes them once, however often it is sent, and for at most 20 at a time', async () => {
    const [olu, ada, maya, bo] = [await officer(), await officer(), await somebody({ preferredName: 'Maya O.' }), await somebody({ preferredName: 'Bo L.' })]
    const name = randomUUID()
    const all = await Promise.all([make(olu, [maya], {}, name), make(olu, [maya], {}, name)])
    expect(all.map(({ code }) => code)).toEqual([201, 201])
    expect((await call<api.NameTagBatchList>(olu, 'listNameTagBatches')).body.items).toHaveLength(1)
    expect((await make(ada, [maya], {}, name)).code).toBe(409)
    expect((await make(olu, [bo], {}, name)).body.reason).toBe('AlreadyExists')
    // Sent again once they go by another name, it was made all the same.
    const { updateProfile } = await import('@fairgarden/id/lib/server/accounts')
    const { db } = await import('@fairgarden/id/lib/server/db')
    await updateProfile(await db(), SITE.tenant, maya.id, { preferredName: 'Mayra O.' })
    expect((await make(olu, [maya], {}, name)).body.status).toMatchObject({ tags: [], outdated: [{ person: 'Mayra O.' }] })
    for (const count of [0, 21]) expect((await make(olu, Array(count).fill(bo))).code).toBe(422)
    expect((await make(olu, [bo], { on: { kind: 'Tray', tray: 'canon-l' } })).code).toBe(422)
    expect((await make(olu, [bo], { on: { kind: 'Tray', tray: 'own' } })).code).toBe(422)
    expect((await make(olu, [bo], {}, 'not-a-uuid')).code).toBe(422)
  })

  it('says who has another name or address since, and who is no member any more, and nowhere a name that somebody left behind', async () => {
    const { updateProfile } = await import('@fairgarden/id/lib/server/accounts')
    const { db } = await import('@fairgarden/id/lib/server/db')
    const [olu, maya, bo, cy, di] = [await officer(), await somebody({ preferredName: 'Maya O.' }), await somebody({ preferredName: 'Bo L.' }), await somebody({ preferredName: 'Cy D.' }), await somebody({ preferredName: 'Di F.' })]
    const { metadata } = (await make(olu, [maya, bo, cy, di])).body
    const now = async () => {
      const { tags, outdated, impossible } = (await read(olu, metadata.name)).body.status
      return { tags: tags.map(({ person }) => person), outdated: outdated.map(({ person }) => person), impossible: impossible.map(({ person }) => person) }
    }
    const before = async () => (await call<api.NameTagBatchList>(olu, 'listNameTagBatches')).body.items.map(({ status }) => status.people)
    expect(await now()).toEqual({ tags: ['Maya O.', 'Bo L.', 'Cy D.', 'Di F.'], outdated: [], impossible: [] })
    expect(await before()).toEqual([['Maya O.', 'Bo L.', 'Cy D.', 'Di F.']])
    await updateProfile(await db(), SITE.tenant, maya.id, { preferredName: 'Mayra O.' })
    memberships.set(bo.id, { status: 'lapsed', since: SINCE })
    // Without a preferred name the legal one would be told, which nobody said yes to.
    await updateProfile(await db(), SITE.tenant, cy.id, { preferredName: null })
    // Another name, and no member any more: neither the one nor the other is told.
    await updateProfile(await db(), SITE.tenant, di.id, { preferredName: 'Dan F.' })
    memberships.set(di.id, { status: 'lapsed', since: SINCE })
    expect(await now()).toEqual({ tags: [], outdated: ['Mayra O.'], impossible: ['Bo L.', null, null] })
    expect((await read(olu, metadata.name)).body.status.outdated).toEqual([{ username: 'mayra-o', person: 'Mayra O.' }])
    expect(await before()).toEqual([['Mayra O.', 'Bo L.', 'Dan F.']])
    for (const answer of [await read(olu, metadata.name), await call(olu, 'listNameTagBatches')]) expect(JSON.stringify(answer.body)).not.toMatch(/Maya O\.|maya-o|Cy D\.|Di F\.|Somebody Else/)
    expect((await search(olu)).people.map(({ person, last }) => [person, last?.outdated])).toContainEqual(['Mayra O.', true])
    // Made again, she is as she was made then; and the batch before still tells no name but hers now.
    await make(olu, [{ username: 'mayra-o', person: 'Mayra O.' }])
    expect((await search(olu)).people.map(({ person }) => person)).not.toContain('Mayra O.')
    expect(await now()).toMatchObject({ tags: [], outdated: ['Mayra O.'] })
    expect(await before()).toEqual([['Mayra O.'], ['Mayra O.', 'Bo L.', 'Dan F.']])
    // Of nobody who can have one now there is nothing to print, and nothing to list.
    const { body: hers } = await make(olu, [{ username: 'mayra-o', person: 'Mayra O.' }])
    await updateProfile(await db(), SITE.tenant, maya.id, { preferredName: null })
    expect(await before()).toEqual([['Bo L.', 'Dan F.']])
    expect((await read(olu, hers.metadata.name)).body.status).toMatchObject({ tags: [], outdated: [], impossible: [{ person: null }] })
  })

  it('has every tag out of date once members is at another address', async () => {
    const [olu, maya] = [await officer(), await somebody({ preferredName: 'Maya O.' })]
    const { metadata } = (await make(olu, [maya])).body
    const moved = await call<api.NameTagBatch>(olu, 'readNameTagBatch', { name: metadata.name, over: { services: [{ ...services[0], url: 'https://members.acme.org' }] } })
    expect(moved.body.status).toMatchObject({ tags: [], outdated: [{ username: 'maya-o', person: 'Maya O.' }] })
  })

  // It builds the documents, which takes as long as the computer has other things to do.
  withDocuments('locks the names on them by the lock there is, and says which are checked and locked', { timeout: 60_000 }, async () => {
    const documents = path.join(mkdtempSync(path.join(tmpdir(), 'name-tags-')), 'policies.tar.gz')
    execFileSync(path.join(ROOT, 'node_modules', '.bin', 'fg-policy'), ['build', '--dir', 'examples/privacy', '--out', documents], { cwd: ROOT, stdio: 'ignore' })
    vi.resetModules()
    vi.stubEnv('FG_POLICY_BUNDLE', documents)
    vi.stubEnv('FG_POLICY_ALLOW_UNSIGNED', 'true')
    const [olu, maya] = [await officer(), await somebody({ preferredName: 'Maya O.' })]
    const { metadata, status } = (await make(olu, [maya, olu])).body
    expect(status.may.lock).toBe(true)
    const lock = (whose: Somebody) => call(olu, 'createNameTagLock', { body: { spec: { detail: 'PreferredName', username: whose.username, person: whose.person } } })
    expect((await lock(maya)).code).toBe(201)
    expect((await lock(olu)).code).toBe(403)
    const { recordVerification } = await import('@fairgarden/id/lib/server/accounts')
    const { db } = await import('@fairgarden/id/lib/server/db')
    await recordVerification(await db(), SITE.tenant, maya.id, { detail: 'preferred_name', method: 'in_use', verifiedBy: olu.id, checked: 'Maya O.' })
    expect((await read(olu, metadata.name)).body.status.tags.map(({ checked, locked }) => [checked, locked])).toEqual([[true, true], [false, false]])
    expect((await search(olu, { name: 'maya' })).people[0]).toMatchObject({ checked: true, locked: true })
    vi.unstubAllEnvs()
    vi.resetModules()
  })

  it('keeps what became of each chip, and of nobody else’s', async () => {
    const [olu, maya, bo] = [await officer(), await somebody({ preferredName: 'Maya O.' }), await somebody({ preferredName: 'Bo L.' })]
    const { metadata } = (await make(olu, [maya, bo])).body
    const chip = (username: string, written: boolean, name = metadata.name) => call(olu, 'createNameTagChip', { name, body: { spec: { username, written } } })
    expect((await chip(maya.username, true)).code).toBe(200)
    const chips = async () => (await read(olu, metadata.name)).body.status.tags.map(({ chipTimestamp }) => chipTimestamp !== null)
    expect(await chips()).toEqual([true, false])
    expect((await chip(maya.username, false)).code).toBe(200)
    expect(await chips()).toEqual([false, false])
    expect((await chip('nobody-here', true)).code).toBe(404)
    expect((await chip(maya.username, true, randomUUID())).code).toBe(404)
  })

  it('keeps how far a tray is moved for everybody, and one of their own, and lets two people not undo each other', async () => {
    const [olu, ada] = [await officer(), await officer()]
    const trays = async (who: Somebody) => (await call<api.NameTagTrayList>(who, 'listNameTagTrays')).body.items
    expect((await trays(olu)).map(({ metadata }) => metadata.name)).toEqual(['canon-mp', 'canon-m', 'canon-m-120', 'canon-g', 'canon-j', 'canon-j-alternate', 'canon-k', 'epson-r200', 'epson-1430'])
    const patch = (who: Somebody, name: string, resourceVersion: string | null, spec: unknown) => call<Answer<api.NameTagTray>>(who, 'patchNameTagTray', { name, body: { metadata: { resourceVersion }, spec } })
    const first = await patch(olu, 'canon-mp', null, { move: { right: 0.75, down: -1.25 } })
    expect(first).toMatchObject({ code: 200, body: { spec: { move: { right: 0.75, down: -1.25 }, layout: null } } })
    expect((await trays(ada))[0]).toEqual(first.body)
    // She looked before he saved.
    const late = await patch(ada, 'canon-mp', null, { move: { right: 0, down: 0 } })
    expect([late.code, late.body.details?.causes?.[0].reason]).toEqual([409, 'TrayChanged'])
    expect((await patch(ada, 'canon-mp', first.body.metadata.resourceVersion!, { move: { right: 0, down: 0 } })).code).toBe(200)
    for (const wrong of [0.1, 10.25, -11]) expect((await patch(olu, 'canon-k', null, { move: { right: wrong, down: 0 } })).code, String(wrong)).toBe(422)

    const layout = { paper: { width: 120, height: 120 }, lies: 'Flat', unit: 'Inches', cards: [{ left: 17.145, top: 5 }, { left: 17.145, top: 61 }] }
    expect((await patch(olu, 'own', null, { move: { right: 1, down: 0 } })).code).toBe(422)
    const off = await patch(olu, 'own', null, { layout: { ...layout, cards: [{ left: 60, top: 5 }, { left: 17, top: 80 }] } })
    expect(off.body.details?.causes?.map(({ field }) => field)).toEqual(['spec.layout.cards.0.left', 'spec.layout.cards.1.top'])
    // Two cards on top of each other, by the length that has them so: a second one that was not measured, and one that is a little too near.
    const over = async (...cards: { left: number; top: number }[]) => why(await patch(olu, 'own', null, { layout: { ...layout, paper: { width: 300, height: 300 }, cards } }))
    expect(await over({ left: 17, top: 5 }, { left: 17, top: 5 })).toEqual([['spec.layout.cards.1.top', 'OverAnother']])
    expect(await over({ left: 17, top: 5 }, { left: 18, top: 50 })).toEqual([['spec.layout.cards.1.top', 'OverAnother']])
    expect(await over({ left: 10, top: 5 }, { left: 10, top: 61 }, { left: 80, top: 7 })).toEqual([['spec.layout.cards.2.left', 'OverAnother']])
    const own = await patch(olu, 'own', null, { layout })
    expect(own.body.spec).toEqual({ move: { right: 0, down: 0 }, layout })
    expect((await patch(olu, 'own', own.body.metadata.resourceVersion!, { move: { right: -0.5, down: 0 } })).body.spec).toEqual({ move: { right: -0.5, down: 0 }, layout })
    expect((await trays(ada)).at(-1)!.metadata.name).toBe('own')
    expect((await patch(olu, 'canon-mp', null, { layout })).code).toBe(422)
    expect((await patch(olu, 'canon-l', null, { move: { right: 0, down: 0 } })).code).toBe(404)
    const maya = await somebody({ preferredName: 'Maya O.' })
    expect((await make(olu, [maya], { on: { kind: 'Tray', tray: 'own' } })).code).toBe(201)
  })

  it('says of each tray whether somebody has checked the position, which one that is measured anew wants again', async () => {
    const olu = await officer()
    const trays = async () => Object.fromEntries((await call<api.NameTagTrayList>(olu, 'listNameTagTrays')).body.items.map(({ metadata, status }) => [metadata.name, status.checked]))
    const patch = async (name: string, spec: unknown) => {
      const { items } = (await call<api.NameTagTrayList>(olu, 'listNameTagTrays')).body
      const resourceVersion = items.find(({ metadata }) => metadata.name === name)?.metadata.resourceVersion ?? null
      return (await call<Answer<api.NameTagTray>>(olu, 'patchNameTagTray', { name, body: { metadata: { resourceVersion }, spec } })).body
    }
    expect(new Set(Object.values(await trays()))).toEqual(new Set([false]))
    // Saved as it is, it counts as much.
    expect((await patch('canon-mp', { move: { right: 0, down: 0 } })).status).toEqual({ checked: true })
    expect(Object.entries(await trays()).filter(([, checked]) => checked).map(([name]) => name)).toEqual(['canon-mp'])

    const layout = { paper: { width: 120, height: 120 }, lies: 'Flat', unit: 'Millimeters', cards: [{ left: 17, top: 5 }] }
    expect((await patch('own', { layout })).status).toEqual({ checked: false })
    expect((await patch('own', { move: { right: 0, down: 0 } })).status).toEqual({ checked: true })
    expect((await patch('own', { move: { right: 0.25, down: 0 } })).status).toEqual({ checked: true })
    // What says so is no tray of its own.
    expect(Object.keys(await trays())).toEqual(['canon-mp', 'canon-m', 'canon-m-120', 'canon-g', 'canon-j', 'canon-j-alternate', 'canon-k', 'epson-r200', 'epson-1430', 'own'])
    expect((await call(olu, 'patchNameTagTray', { name: 'own-checked', body: { metadata: { resourceVersion: null }, spec: { move: { right: 0, down: 0 } } } })).code).toBe(404)
    const again = await patch('own', { layout: { ...layout, cards: [{ left: 18, top: 5 }] } })
    expect([again.status, again.spec.move]).toEqual([{ checked: false }, { right: 0.25, down: 0 }])
  })

  it('tells whose tag it is that one was made and when, and nothing else', async () => {
    const [olu, maya] = [await officer(), await somebody({ preferredName: 'Maya O.', status: 'lapsed' })]
    const mine = async () => (await call<api.NameTagList>(maya, 'listNameTags')).body.items
    expect(await mine()).toEqual([])
    memberships.set(maya.id, { status: 'active', since: SINCE })
    const { metadata } = (await make(olu, [maya])).body
    const [tag] = await mine()
    expect(tag).toEqual({ apiVersion: 'id.fairgarden.org/v1alpha1', kind: 'NameTag', metadata: { name: expect.any(String), creationTimestamp: metadata.creationTimestamp } })
    expect(JSON.stringify(tag)).not.toContain(metadata.name)
    expect((await call<api.NameTagList>(olu, 'listNameTags')).body.items).toEqual([])
  })

  it('is of nobody whose account passes to somebody else while members is asked', async () => {
    const [olu, maya, bo] = [await officer(), await somebody({ preferredName: 'Maya O.' }), await somebody({ preferredName: 'Bo L.' })]
    const { metadata } = (await make(olu, [maya, bo])).body
    // As it is where an account passes on: see `passDetailsOn`.
    meanwhile = async (subject) => {
      if (subject !== maya.id) return
      await database.pool.query('update id_accounts set passed_on_at = clock_timestamp() where id = $1', [maya.id])
      await database.pool.query('delete from id_name_tags where account_id = $1', [maya.id])
    }
    expect((await read(olu, metadata.name)).body.status.tags.map(({ person }) => person)).toEqual(['Bo L.'])
    const refused = await make(olu, [bo, maya])
    expect([refused.code, why(refused)]).toEqual([409, [['spec.people.1', 'DetailChanged']]])
  })

  it('finds nothing of another site’s', async () => {
    const [olu, maya] = [await officer(), await somebody({ preferredName: 'Maya O.' })]
    const elsewhere = await officer({ site: OTHER_SITE })
    const { metadata } = (await make(olu, [maya])).body
    expect((await search(elsewhere, { name: 'maya' })).people).toEqual([])
    expect((await read(elsewhere, metadata.name)).code).toBe(404)
    expect((await call<api.NameTagBatchList>(elsewhere, 'listNameTagBatches')).body.items).toEqual([])
    expect((await make(elsewhere, [maya])).code).toBe(409)
    expect((await call(elsewhere, 'createNameTagChip', { name: metadata.name, body: { spec: { username: maya.username, written: true } } })).code).toBe(404)
  })

  it('is offered with a detail that was just checked, to whoever may, of somebody who can have one', async () => {
    const { db } = await import('@fairgarden/id/lib/server/db')
    const { askAbout } = await import('@fairgarden/id/lib/server/checks')
    const [olu, maya, ned] = [await officer(), await somebody({ preferredName: 'Maya O.' }), await somebody({ preferredName: 'Ned New', joins: false })]
    for (const [who, wanted] of [[maya, { username: 'maya-o', person: 'Maya O.' }], [ned, null]] as const) {
      const { id } = await askAbout(await db(), { account: await who.now(), sessionUid: who.uid }, 'preferred_name')
      const waiting = await call<api.DetailReview>(olu, 'readDetailReview', { name: id })
      expect(waiting.body.status.nameTag).toBeNull()
      const decided = await call<api.DetailReview>(olu, 'createDetailDecision', { name: id, body: { metadata: { resourceVersion: waiting.body.metadata.resourceVersion }, spec: { outcome: 'Right', method: 'InUse' } } })
      expect(decided.body.status.nameTag).toEqual(wanted)
    }
  })

  it('goes with whoever it was made for: their account, or the address somebody else proves', async () => {
    const [olu, maya] = [await officer(), await somebody({ preferredName: 'Maya O.' })]
    const { metadata } = (await make(olu, [maya])).body
    const { proveEmail } = await import('@fairgarden/id/lib/server/accounts')
    const { db } = await import('@fairgarden/id/lib/server/db')
    await database.pool.query('update id_accounts set email_verified = false where id = $1', [maya.id])
    await proveEmail(await db(), SITE.tenant, maya.email)
    expect((await database.pool.query('select * from id_name_tags')).rows).toEqual([])
    // A batch with nobody in it any more is in no list, and is not there.
    expect((await call<api.NameTagBatchList>(olu, 'listNameTagBatches')).body.items).toEqual([])
    expect((await read(olu, metadata.name)).code).toBe(404)
  })
})
