import { sql } from 'drizzle-orm'
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { accountClaims, changeDetailOf, createAccount, findAccount, giveUsernameTo, proveEmail, recordVerification, startJoining, updateProfile, verifyEmail, type Account } from '@fairgarden/id/lib/server/accounts'
import { adapterFor, findGrantId, passOn, revokeGrant, sweepExpired } from '@fairgarden/id/lib/server/adapter'
import { listClients } from '@fairgarden/id/lib/server/clients'
import { db } from '@fairgarden/id/lib/server/db'
import { asOneRequest, hasSomethingToTell } from '@fairgarden/id/lib/server/passing'
import * as policy from '@fairgarden/id/lib/server/policy'
import { OWN_CLAIMS } from '@fairgarden/id/lib/server/scopes'
import { ADDRESSES, LIMIT_MS, sessionsEnded, takenBack } from '@fairgarden/id/lib/server/signals'
import { tellServices } from '@fairgarden/id/lib/server/signals-sending'
import { useDatabase } from './helpers/database'
import { browser, Service, startSite, TENANT, type Browser, type StartedSite } from './helpers/services'

/** What is to be done once a request has its answer, which Next does. */
const later = vi.hoisted(() => [] as (() => Promise<unknown>)[])
vi.mock('next/server', async (actual) => ({ ...(await actual<typeof import('next/server')>()), after: (task: () => Promise<unknown>) => void later.push(task) }))

const events = new Service('events', 'openid email profile offline_access')
const market = new Service('market', 'openid legal_name phone address membership')
const members = new Service('members', 'openid email profile')
const all = [events, market, members]

describe('telling the services of a site', () => {
  const database = useDatabase()
  let app: StartedSite

  beforeAll(async () => {
    app = await startSite(...all)
  })
  afterEach(async () => {
    vi.restoreAllMocks()
    for (const service of all) service.how = undefined
    await hurried()
    for (const service of all) service.came.length = 0
  })
  afterAll(() => app.stop())

  const waiting = async () => (await database.pool.query('select * from id_signals order by client_id, kind')).rows as Record<string, any>[]
  /** Everything told, however much of it is told already, after the answer to a request. */
  const settled = async () => {
    for (let round = 0; round < 50; round += 1) {
      await tellServices(app.site)
      if ((await waiting()).length === 0) return
      await new Promise((resolve) => setTimeout(resolve, 20))
    }
    throw new Error('It never was told')
  }
  /** The same, of what is only to be told again later. */
  const hurried = async () => {
    await database.pool.query('update id_signals set next_at = now()')
    await settled()
  }
  const now = async (id: string) => (await findAccount(await db(), TENANT, id))!
  const save = async (id: string, update: Parameters<typeof updateProfile>[3]) => updateProfile(await db(), TENANT, id, update)
  const address = { street_address: '1 Main St', locality: 'New York', country: 'US' }

  let people = 0
  /** Somebody new, signed in to these services in one browser. */
  const somebody = async (...at: Service[]) => {
    const n = [...(people += 1).toString(26)].map((digit) => String.fromCharCode(97 + parseInt(digit, 26))).join('')
    const { account } = await proveEmail(await db(), TENANT, `ann-${n}@example.com`)
    await save(account.id, { legalName: `Ann Oro ${n.toUpperCase()}`, preferredName: `Annie Vale-${n.toUpperCase()}`, phoneNumber: '+1 212 555 0100', address })
    const go = browser()
    const sessions = []
    for (const service of at) sessions.push(await app.signIn(service, account.id, go))
    await settled()
    for (const service of all) service.came.length = 0
    return { id: account.id, n, go, sessions }
  }
  const told = (service: Service) => service.came.map(({ kind, claims }) => claims ?? kind)

  it('names each sign-in to each service, the same for as long as it lasts, and for no two the same', async () => {
    const { id, go, sessions } = await somebody(events, members)
    const [one, two] = sessions.map(({ claims }) => claims.sid)
    expect(one).toMatch(/^[\w-]{20,}$/)
    expect(two).toMatch(/^[\w-]{20,}$/)
    expect(one).not.toBe(two)
    expect((await app.signIn(events, id, go)).claims.sid).toBe(one)
    expect((await sessions[0].refresh()).claims()!.sid).toBe(one)
    expect((await app.signIn(events, id)).claims.sid).not.toBe(one)
    // And promises no other way to hear of it.
    const offered = await (await fetch(`${app.issuer}/.well-known/openid-configuration`)).json()
    expect(Object.keys(offered).filter((key) => /channel_logout|session_iframe/.test(key))).toEqual([])
    expect(offered.claims_supported).toEqual(expect.arrayContaining(['sub', ...Object.values(OWN_CLAIMS).flat()]))
  })

  it('offers every claim there is of an account', async () => {
    const { id } = await somebody()
    await startJoining(await db(), TENANT, id)
    await save(id, { gender: 'female', locale: 'fr', residentialAddress: address })
    const { sub: _who, ...claims } = accountClaims(await now(id))
    expect(Object.keys(claims).filter((claim) => !Object.values(OWN_CLAIMS).flat().includes(claim))).toEqual([])
    // An event has no objects.
    expect(Object.entries(claims).flatMap(([claim, is]) => (is !== null && typeof is === 'object' ? [claim] : [])).sort()).toEqual([...ADDRESSES, 'pronouns'].sort().filter((claim) => typeof claims[claim] === 'object'))
  })

  it('tells each what changed of what it may know, and none that anything else did', async () => {
    const { id } = await somebody(...all)
    await save(id, { preferredName: 'Nan' })
    await settled()
    expect(told(events)).toEqual([{ name: 'Nan', nickname: 'Nan' }])
    expect(told(members)).toEqual([{ name: 'Nan', nickname: 'Nan' }])
    expect(told(market)).toEqual([])
    expect(events.knows(id)).toMatchObject({ name: 'Nan' })

    await save(id, { phoneNumber: '+1 212 555 0199' })
    await settled()
    expect(told(market)).toEqual([{ phone_number: '+1 212 555 0199', phone_number_verified: false }])
    // The other two hear nothing at all of what they may not know.
    expect([events.came.length, members.came.length]).toEqual([1, 1])

    await save(id, { legalName: 'Ann Else' })
    await save(id, { locale: 'fr' })
    await save(id, { gender: 'female' })
    await settled()
    expect(told(market).at(-1)).toEqual({ legal_name: 'Ann Else', legal_name_verified: false })
    expect(Object.assign({}, ...told(events).slice(1))).toEqual({ locale: 'fr', gender: 'female', pronouns: expect.stringContaining('she') })
    // The same again is no change.
    await save(id, { preferredName: 'Nan', gender: 'female' })
    expect(await waiting()).toEqual([])
  })

  it('tells of a username: the first, the next, and one that somebody gave them', async () => {
    const { id, n } = await somebody(events, market)
    await startJoining(await db(), TENANT, id)
    await settled()
    expect(told(events)).toEqual([{ preferred_username: `annie-vale-${n}` }])
    const name = `Nan Vale-${n.toUpperCase()}`
    await save(id, { preferredName: name })
    await settled()
    expect(told(events).at(-1)).toEqual({ name, nickname: name, preferred_username: `nan-vale-${n}` })
    // Somebody whose name makes the same one has none, until they are given another.
    const other = await somebody(events)
    await startJoining(await db(), TENANT, other.id)
    await save(other.id, { preferredName: name })
    await settled()
    expect(told(events).at(-1)).toEqual({ name, nickname: name, preferred_username: null })
    expect((await now(other.id)).username).toBeNull()
    await (await db()).transaction(async (tx) => {
      await tx.execute(sql`select 1 from id_accounts where id = ${other.id} for update`)
      expect(await giveUsernameTo(tx, (await findAccount(tx, TENANT, other.id))!, `nan-the-${n}`)).toBeDefined()
    })
    await settled()
    expect(told(events).at(-1)).toEqual({ preferred_username: `nan-the-${n}` })
    expect(told(market)).toEqual([])
  })

  it('tells what somebody else put right, or found to be so', async () => {
    const { id } = await somebody(events, market)
    await (await db()).transaction((tx) => changeDetailOf(tx, TENANT, id, 'legal_name', 'Ann Corrected'))
    await settled()
    expect(told(market)).toEqual([{ legal_name: 'Ann Corrected', legal_name_verified: false }])
    const checked = { method: 'other', said: 'Met', verifiedBy: id } as const
    expect(await recordVerification(await db(), TENANT, id, { ...checked, detail: 'legal_name', checked: 'Ann Corrected' })).toBe(true)
    expect(await recordVerification(await db(), TENANT, id, { ...checked, detail: 'mailing_address', checked: address })).toBe(true)
    await settled()
    expect(Object.assign({}, ...told(market).slice(1))).toEqual({ legal_name: 'Ann Corrected', legal_name_verified: true, address_verified: true })
    // One is not verified any more where it is another.
    await save(id, { address: { ...address, street_address: '2 Main St' } })
    await settled()
    expect(told(market).at(-1)).toEqual({ address_verified: false })
    // Another one is for the next sign-in, and says nothing.
    await save(id, { address: { ...address, street_address: '3 Main St' } })
    expect(await waiting()).toEqual([])
    await save(id, { address: null })
    await settled()
    expect(told(market).at(-1)).toEqual({ address: null, address_verified: null })
    expect(told(events)).toEqual([])
  })

  it('tells of an address once it is proven, and never of one that is not', async () => {
    const account = (await createAccount(await db(), TENANT, { email: 'unproven@example.com' }))!
    const { claims } = await app.signIn(events, account.id)
    expect(claims).not.toHaveProperty('email', 'unproven@example.com')
    await settled()
    events.came.length = 0
    await verifyEmail(await db(), TENANT, account.id, 'unproven@example.com')
    await settled()
    expect(told(events)).toEqual([{ email: 'unproven@example.com', email_verified: true }])
  })

  it('takes back what somebody shares no more, another service’s as well', async () => {
    const { id } = await somebody(events, market)
    await app.agree(market, id, 'openid legal_name address', 'phone membership')
    await settled()
    expect(told(market)).toEqual([{ phone_number: null, phone_number_verified: null, membership: null }])
    // What it was left with is still told.
    await save(id, { legalName: 'Ann Still', phoneNumber: null })
    await settled()
    expect(told(market).at(-1)).toEqual({ legal_name: 'Ann Still', legal_name_verified: false })
    // Given again before that is sent, it is told what it may know.
    await app.agree(market, id, 'openid address', 'legal_name phone membership')
    market.how = 503
    await tellServices(app.site)
    await app.agree(market, id, 'openid legal_name address membership', 'phone')
    market.how = undefined
    await hurried()
    expect(told(market).at(-1)).toEqual({ legal_name: 'Ann Still', legal_name_verified: false })
    expect(told(events)).toEqual([])
  })

  it('never says when anything of theirs changed, by which a service could tell that something it may not know did', async () => {
    const { id } = await somebody(events)
    await app.agree(events, id, 'openid email', 'profile')
    await settled()
    expect(told(events)[0]).toHaveProperty('name', null)
    // Given again, and taken back and given again before that is told.
    await app.agree(events, id, 'openid email profile')
    await app.agree(events, id, 'openid', 'email profile')
    await app.agree(events, id, 'openid email profile')
    await settled()
    expect(told(events)[1]).toMatchObject({ name: expect.any(String), email: expect.any(String) })
    for (const claims of told(events)) expect(claims).not.toHaveProperty('updated_at')
  })

  it('takes back everything, and ends its sessions, where its access is removed', async () => {
    const { id, sessions } = await somebody(events, market)
    await revokeGrant(TENANT, (await findGrantId(TENANT, id, 'market'))!)
    await settled()
    expect(told(market)).toEqual([
      'sessions-ended',
      { legal_name: null, legal_name_verified: null, phone_number: null, phone_number_verified: null, address: null, address_verified: null, membership: null },
    ])
    expect(market.isOver(sessions[1].claims)).toBe(true)
    await expect(sessions[1].me()).rejects.toThrow()
    // The other stays as it was.
    expect(told(events)).toEqual([])
    expect(await sessions[0].me()).toMatchObject({ sub: id })
    // Of what changes from here on it hears nothing.
    await save(id, { legalName: 'Ann Private' })
    expect(await waiting()).toEqual([])
  })

  it('does the same where that ran out', async () => {
    const { id } = await somebody(events)
    await database.pool.query(`update id_grants set expires_at = now() - interval '2 hours' where account_id = $1`, [id])
    await save(id, { preferredName: 'Late' })
    expect(await waiting()).toEqual([])
    await sweepExpired(await db())
    await settled()
    expect(told(events)[0]).toBe('sessions-ended')
    expect(told(events)[1]).toEqual({ email: null, email_verified: null, name: null, nickname: null, preferred_username: null, locale: null, gender: null, pronouns: null })
  })

  describe('where they said yes again after that ran out', () => {
    const over = (grant: string, ago: string) => database.pool.query(`update id_grants set expires_at = now() - $2::interval where id = $1`, [grant, ago])
    /** Somebody who signed in to events in two browsers, and said yes to it again in the first, with the old yes. */
    const again = async () => {
      const { id, go } = await somebody(events)
      const there = browser()
      const elsewhere = await app.signIn(events, id, there)
      const old = (await findGrantId(TENANT, id, 'events'))!
      await over(old, '5 minutes')
      const { claims } = await app.signIn(events, id, go)
      expect(await findGrantId(TENANT, id, 'events')).not.toBe(old)
      return { id, there, elsewhere, old, claims }
    }

    it('goes on with their sessions, and takes back what they said no more', async () => {
      const { id, there, elsewhere, old, claims } = await again()
      await database.pool.query(`insert into id_grant_scopes (tenant, grant_id, scope, granted) values ($1, $2, 'phone', true)`, [TENANT, old])
      await over(old, '61 minutes')
      await sweepExpired(await db())
      expect((await database.pool.query('select id from id_grants where id = $1', [old])).rows).toEqual([])
      await settled()
      expect(told(events)).toEqual([{ phone_number: null, phone_number_verified: null }])
      expect(events.isOver(claims) || events.isOver(elsewhere.claims)).toBe(false)
      // The sign-in that the old one was named in is still known by its name, once it is over.
      await app.signOut(there)
      await settled()
      expect(events.came.at(-1)).toMatchObject({ kind: 'sign-in-ended', sub: id, sid: elsewhere.claims.sid })
      expect(events.isOver(claims)).toBe(false)
    })

    it('tells nothing where they said the same', async () => {
      const { old } = await again()
      await over(old, '61 minutes')
      await sweepExpired(await db())
      expect(await waiting()).toEqual([])
    })

    it('goes on with a session that they began before the end of the last was told', async () => {
      const { id, go } = await somebody(events)
      await over((await findGrantId(TENANT, id, 'events'))!, '61 minutes')
      await sweepExpired(await db())
      await new Promise((resolve) => setTimeout(resolve, 1_000))
      const { claims } = await app.signIn(events, id, go)
      await settled()
      expect(told(events)).toContain('sessions-ended')
      expect(events.isOver(claims)).toBe(false)
      expect(events.knows(id)).toMatchObject({ email: expect.any(String) })
    })

    it('ends all of it where they take its access away, or sign out everywhere', async () => {
      const { id, claims } = await again()
      await revokeGrant(TENANT, (await findGrantId(TENANT, id, 'events'))!)
      expect((await database.pool.query('select id from id_grants where account_id = $1', [id])).rows).toEqual([])
      await settled()
      expect(told(events)).toEqual(['sessions-ended', expect.objectContaining({ email: null, name: null })])
      expect(events.isOver(claims)).toBe(true)

      events.came.length = 0
      const other = await again()
      expect((await app.signOutEverywhere(other.there)).status).toBe(200)
      await settled()
      expect(told(events)).toEqual(['sessions-ended'])
      expect(events.isOver(other.claims)).toBe(true)
    })
  })

  it('ends one sign-in at each service that has it, and no other', async () => {
    const { id, go, sessions } = await somebody(events, market)
    const elsewhere = await app.signIn(events, id)
    const pending = await app.authorize(members, id, go)
    // Asked, and staying signed in: nothing is over.
    await app.signOut(go, { yes: false })
    expect(await waiting()).toEqual([])
    await app.signOut(go)
    await settled()
    expect(events.came).toEqual([expect.objectContaining({ kind: 'sign-in-ended', sub: id, sid: sessions[0].claims.sid })])
    expect(market.came).toEqual([expect.objectContaining({ kind: 'sign-in-ended', sub: id, sid: sessions[1].claims.sid })])
    // One that had only a code by then hears of it as well, and has nothing to begin a session with.
    expect(told(members)).toEqual(['sign-in-ended'])
    await expect(pending.exchange()).rejects.toThrow()
    await expect(sessions[0].me()).rejects.toThrow()
    await expect(sessions[0].refresh()).rejects.toThrow()
    expect(events.isOver(sessions[0].claims)).toBe(true)
    // Another browser goes on, and so does what they share.
    expect(events.isOver(elsewhere.claims)).toBe(false)
    expect(await elsewhere.me()).toMatchObject({ sub: id })
    expect(await findGrantId(TENANT, id, 'events')).toBeDefined()
    expect(events.knows(id)).toHaveProperty('name')
  })

  it('gives nothing for a code or a token that went as they signed out', async () => {
    /** Have them sign out in this browser once the server has read what it is to make tokens from, and before it keeps any. */
    const meanwhile = (model: string, go: Browser) => {
      const store = Object.getPrototypeOf(adapterFor(TENANT)(model)) as { upsert(...args: unknown[]): Promise<void> }
      const original = store.upsert
      vi.spyOn(store, 'upsert').mockImplementationOnce(async function (this: unknown, ...args) {
        await app.signOut(go)
        return original.apply(this, args)
      })
    }
    const left = async (id: string) =>
      (await database.pool.query('select 1 from id_access_tokens t join id_grants g on g.id = t.grant_id where g.account_id = $1 union all select 1 from id_refresh_tokens t join id_grants g on g.id = t.grant_id where g.account_id = $1', [id])).rows

    const { id, go } = await somebody()
    const pending = await app.authorize(events, id, go)
    meanwhile('AccessToken', go)
    await expect(pending.exchange()).rejects.toThrow()
    expect(await left(id)).toEqual([])

    const { refresh } = await app.signIn(events, id, go)
    meanwhile('AccessToken', go)
    await expect(refresh()).rejects.toThrow()
    expect(await left(id)).toEqual([])

    // One that ran out by itself is another matter: what a service was given to go on with is still good.
    const lasting = await app.signIn(events, id, go)
    await database.pool.query('delete from id_sessions where account_id = $1', [id])
    expect((await lasting.refresh()).claims()).toMatchObject({ sub: id })
  })

  it('goes on with one sign-in as they prove again who they are in it', async () => {
    const { id, sessions } = await somebody(events, market)
    const session = async () => (await database.pool.query('select id, uid from id_sessions where account_id = $1', [id])).rows
    const [before] = await session()
    // Under another ID, as oidc-provider has it: it does away with the one, and saves the other.
    await asOneRequest(async () => {
      const kept = adapterFor(TENANT)('Session')
      const { jti: _jti, ...payload } = (await kept.findByUid(before.uid))!
      vi.spyOn(Object.getPrototypeOf(kept) as { key: (id: string) => string }, 'key').mockImplementationOnce(() => before.id)
      await kept.destroy('as it was')
      await kept.upsert('another', payload, 600)
    })
    const [now, ...more] = await session()
    expect(more).toEqual([])
    expect(now.uid).toBe(before.uid)
    expect(now.id).not.toBe(before.id)
    const known = (await database.pool.query('select client_id, sid from id_session_clients where session_id = $1 order by client_id', [now.id])).rows
    expect(known).toEqual([{ client_id: 'events', sid: sessions[0].claims.sid }, { client_id: 'market', sid: sessions[1].claims.sid }])
    expect(await waiting()).toEqual([])
    expect(events.came).toEqual([])
    expect(await sessions[0].me()).toMatchObject({ sub: id })
  })

  it('ends all of it where they sign out everywhere', async () => {
    const { id, go, sessions } = await somebody(...all)
    const elsewhere = await app.signIn(events, id)
    const pending = await app.authorize(members, id)
    const answer = await app.signOutEverywhere(go)
    expect(answer.status, await answer.clone().text()).toBe(200)
    await settled()
    for (const service of all) expect(told(service)).toEqual(['sessions-ended'])
    for (const { claims } of [sessions[0], elsewhere]) expect(events.isOver(claims)).toBe(true)
    for (const one of [sessions[0], elsewhere]) {
      await expect(one.me()).rejects.toThrow()
      await expect(one.refresh()).rejects.toThrow()
    }
    await expect(pending.exchange()).rejects.toThrow()
    for (const table of ['id_sessions', 'id_interactions where session_account_id = $1 or login_account_id']) {
      const where = table.includes('where') ? table : `${table} where account_id`
      expect((await database.pool.query(`select 1 from ${where} = $1`, [id])).rows).toEqual([])
    }
    // What they share is as it was, and signing in again is all there is to do.
    const out = await app.signOutEverywhere(go)
    expect(out.status).toBe(401)
    // By which a page that was left open tells this from anything else that is refused.
    expect(await out.json()).toMatchObject({ reason: 'Unauthorized', details: { kind: 'Session' } })
    await new Promise((resolve) => setTimeout(resolve, 1_000))
    const again = await app.signIn(events, id, go)
    expect(events.isOver(again.claims)).toBe(false)
    expect(again.claims).toHaveProperty('name')
  })

  it('is told once the request that brought it about has its answer, however lately another was', async () => {
    // The second right after the first, so not as what was left from before, which is looked for now and then.
    for (const { id, go, sessions } of [await somebody(events), await somebody(events)]) {
      later.length = 0
      expect((await app.signOutEverywhere(go)).status).toBe(200)
      // Nobody waits for a service.
      expect(events.came.filter(({ sub }) => sub === id)).toEqual([])
      await Promise.all(later.map((task) => task()))
      expect(events.isOver(sessions[0].claims)).toBe(true)
    }
  })

  it('leaves the browser that asks signed in here, where they say so, and no service', async () => {
    const { id, go, sessions } = await somebody(events)
    await app.signIn(events, id)
    expect((await app.signOutEverywhere(go, { stay: true })).status).toBe(200)
    await settled()
    expect(told(events)).toEqual(['sessions-ended'])
    expect((await database.pool.query('select 1 from id_sessions where account_id = $1', [id])).rows).toHaveLength(1)
    expect(events.isOver(sessions[0].claims)).toBe(true)
    await expect(sessions[0].me()).rejects.toThrow()
    await new Promise((resolve) => setTimeout(resolve, 1_000))
    const again = await app.signIn(events, id, go)
    expect(again.claims.sid).toBe(sessions[0].claims.sid)
    expect(events.isOver(again.claims)).toBe(false)
    const wrong = await go(`${app.issuer}/api/v1alpha1/sessions?fieldSelector=metadata.name%3Dcurrent`, { method: 'DELETE', headers: { origin: new URL(app.issuer).origin } })
    expect(wrong.status).toBe(400)
  })

  it('keeps nothing of a request that was under way as they signed out everywhere', async () => {
    const { id, go } = await somebody(events)
    // Signed in elsewhere, as far as its answer, which is saved once they have signed out.
    const session = { uid: 'late', accountId: id, loginTs: Math.floor(Date.now() / 1000) }
    await adapterFor(TENANT)('Session').upsert('late', session as never, 600)
    let goOn = () => {}
    const going = new Promise<void>((resolve) => (goOn = resolve))
    let hasRead = () => {}
    const reading = new Promise<void>((resolve) => (hasRead = resolve))
    const late = asOneRequest(async () => {
      const read = (await adapterFor(TENANT)('Session').find('late'))!
      hasRead()
      await going
      const { jti: _jti, ...payload } = read
      // As a sign-in goes on: under another ID.
      await adapterFor(TENANT)('Session').destroy('late')
      await adapterFor(TENANT)('Session').upsert('later', payload as never, 600)
      await adapterFor(TENANT)('Interaction').upsert('left', { session: { accountId: id, uid: 'late' }, params: {} } as never, 600)
    }).catch(() => undefined)
    await reading
    expect((await app.signOutEverywhere(go)).status).toBe(200)
    goOn()
    await late
    expect((await database.pool.query('select 1 from id_sessions where account_id = $1', [id])).rows).toEqual([])
    expect((await database.pool.query('select 1 from id_interactions where session_account_id = $1', [id])).rows).toEqual([])
  })

  it('says that sessions are over before anything of whoever has the account next', async () => {
    const account = (await createAccount(await db(), TENANT, { email: 'passes@example.com' }))!
    await save(account.id, { legalName: 'Pat Before', phoneNumber: '+1 212 555 0100' })
    const { claims } = await app.signIn(events, account.id)
    await app.signIn(market, account.id)
    await settled()
    for (const service of all) service.came.length = 0
    events.how = 503
    market.how = 503
    // A change of theirs is not told before it passes on, nor after.
    await save(account.id, { preferredName: 'Patty' })
    await tellServices(app.site)
    await proveEmail(await db(), TENANT, 'passes@example.com')
    const started = (await waiting()).map(({ client_id, kind }) => `${client_id} ${kind}`)
    expect(started).toEqual(['events claims-changed', 'events sessions-ended', 'market claims-changed', 'market sessions-ended'])
    for (const service of all) service.came.length = 0
    await database.pool.query('update id_signals set next_at = now()')
    await tellServices(app.site)
    expect(new Set(told(events))).toEqual(new Set(['sessions-ended']))
    events.how = undefined
    market.how = undefined
    await hurried()
    expect(told(events).slice(-2)).toEqual(['sessions-ended', { name: 'Patty', nickname: 'Patty', email: 'passes@example.com', email_verified: true }])
    expect(told(market).slice(-2)).toEqual(['sessions-ended', { legal_name: null, legal_name_verified: null, phone_number: null, phone_number_verified: null, address: null, address_verified: null, membership: null }])
    expect(events.isOver(claims)).toBe(true)
  })

  it('tells nothing of what the documents keep from a service, and nobody at once where they change', async () => {
    const { id } = await somebody(events)
    let closed = ['email']
    const decide = policy.decideRelease
    vi.spyOn(policy, 'decideRelease').mockImplementation(async (site, input) => ({ ...(await decide(site, input)), scopes: input.scopes.filter((scope) => !closed.includes(scope)) }))
    expect(await waiting()).toEqual([])
    await save(id, { preferredName: 'Open' })
    await settled()
    // With what it may be told now, that it may not know the other any more.
    expect(told(events)).toEqual([{ name: 'Open', nickname: 'Open', email: null, email_verified: null }])
    closed = ['email', 'profile']
    await save(id, { preferredName: 'Shut' })
    await settled()
    expect(events.came).toHaveLength(1)
    // It cannot be decided: it is not forgotten.
    vi.mocked(policy.decideRelease).mockRejectedValue(new Error('unavailable'))
    await save(id, { preferredName: 'Wait' })
    await tellServices(app.site)
    expect(await waiting()).toHaveLength(1)
    vi.mocked(policy.decideRelease).mockImplementation(decide)
    await hurried()
    expect(told(events).at(-1)).toEqual({ name: 'Wait', nickname: 'Wait' })
  })

  describe('a service that does not take it', () => {
    const waits = async () => Number((await database.pool.query(`select extract(epoch from next_at - clock_timestamp()) as s from id_signals`)).rows[0].s)
    const again = async () => {
      await database.pool.query('update id_signals set next_at = now()')
      await tellServices(app.site)
    }

    it('is told again, the same, longer each time, until it does', async () => {
      const said = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
      const { id } = await somebody(events)
      events.how = 500
      await save(id, { preferredName: 'Kept' })
      // Once right away, and then not for as long as that is not taken either.
      await tellServices(app.site)
      expect(events.came).toHaveLength(2)
      expect(await waits()).toBeGreaterThan(20)
      events.how = 400
      await again()
      expect(await waits()).toBeGreaterThan(50)
      events.how = 200
      await again()
      expect(await waits()).toBeGreaterThan(100)
      for (let time = 0; time < 7; time += 1) await again()
      expect(await waits()).toBeLessThanOrEqual(3_600)
      const [first] = events.came
      expect(new Set(events.came.map(({ jti }) => jti)).size).toBe(1)
      expect(new Set(events.came.map(({ at }) => at)).size).toBe(1)
      expect(events.knows(id)).not.toMatchObject({ name: 'Kept' })
      events.how = undefined
      await again()
      expect(await waiting()).toEqual([])
      expect(events.knows(id)).toMatchObject({ name: 'Kept' })
      expect(events.came.at(-1)).toEqual(first)
      // Of the service and what it answered, and of nobody.
      expect(said.mock.calls.flat().join('\n')).toContain('events has not taken what it is told of somebody yet: It answered 500')
      // And once, however often it was tried.
      expect(said.mock.calls.filter(([line]) => String(line).includes('has not taken'))).toHaveLength(1)
      expect(said.mock.calls.flat().join('\n')).not.toMatch(new RegExp(`Kept|${id}`))
    })

    it('is told how things are by then, once, with one moment for all of it', async () => {
      const { id } = await somebody(events)
      events.how = 503
      await save(id, { preferredName: 'First' })
      await tellServices(app.site)
      const [{ jti, happened_at: at }] = await waiting()
      await save(id, { preferredName: 'Second' })
      await save(id, { locale: 'de' })
      expect(await waiting()).toMatchObject([{ attempts: 0, happened_at: null, claims: expect.arrayContaining(['name', 'nickname', 'locale']) }])
      events.how = undefined
      await settled()
      const last = events.came.at(-1)!
      expect(last).toMatchObject({ claims: { name: 'Second', nickname: 'Second', locale: 'de' } })
      expect(last.jti).not.toBe(jti)
      expect(last.at * 1000).toBeGreaterThan(at.getTime())
    })

    it('hears of what changed while the last was on its way', async () => {
      const { id } = await somebody(events)
      let changed = false
      events.how = async () => {
        if (changed) return
        changed = true
        await save(id, { preferredName: 'Meanwhile' })
      }
      await save(id, { preferredName: 'Before' })
      await settled()
      expect(told(events)).toEqual([{ name: 'Before', nickname: 'Before' }, { name: 'Meanwhile', nickname: 'Meanwhile' }])
      expect(events.knows(id)).toMatchObject({ name: 'Meanwhile' })
    })

    it('holds up no other, however much there is for it, and hears that something is over first', async () => {
      const ids = Array.from({ length: 60 }, (_, n) => `nobody-${n}`)
      await (await db()).transaction(async (tx) => {
        for (const accountId of ids) for (const { name: clientId } of [events, members]) await takenBack(tx, { tenant: TENANT, accountId, clientId }, ['email'])
        await sessionsEnded(tx, [events, members].map(({ name: clientId }) => ({ tenant: TENANT, accountId: 'nobody-over', clientId })))
      })
      let goOn = () => {}
      const down = new Promise<void>((resolve) => (goOn = resolve))
      events.how = () => down
      const telling = tellServices(app.site)
      await vi.waitFor(() => expect(members.came).toHaveLength(61), { timeout: 20_000 })
      expect(events.came.length).toBeLessThan(20)
      for (const { came } of [events, members]) expect(came.slice(0, 20).map(({ kind }) => kind)).toContain('sessions-ended')
      goOn()
      await telling
      expect(events.came).toHaveLength(61)
    })

    it('is one release on record once it does, and none before', async () => {
      vi.spyOn(console, 'warn').mockImplementation(() => undefined)
      const { id } = await somebody(events)
      const released = async () =>
        (await database.pool.query(`select 1 from id_policy_decisions where subject = $1 and path like '%/release' and input ->> 'purpose' = 'Release'`, [id])).rows.length
      const before = await released()
      expect(before).toBeGreaterThan(0)
      events.how = 503
      await save(id, { preferredName: 'Often' })
      for (let time = 0; time < 3; time += 1) await again()
      expect(events.came.length).toBeGreaterThan(2)
      expect(await released()).toBe(before)
      events.how = undefined
      await again()
      expect(await waiting()).toEqual([])
      expect(await released()).toBe(before + 1)
    })

    it('is told once by two servers that look at once', async () => {
      const { id } = await somebody(events)
      await save(id, { preferredName: 'Once' })
      await Promise.all([tellServices(app.site), tellServices(app.site), tellServices(app.site)])
      expect(events.came).toHaveLength(1)
    })

    it('keeps no other waiting, and is given up after three days', async () => {
      const said = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
      const { id } = await somebody(events, members)
      events.how = 503
      await save(id, { preferredName: 'Third' })
      await tellServices(app.site)
      expect(told(members)).toEqual([{ name: 'Third', nickname: 'Third' }])
      const [{ expires_at: until }] = await waiting()
      expect((until.getTime() - Date.now()) / 86_400_000).toBeCloseTo(3, 1)
      await database.pool.query('update id_signals set expires_at = now()')
      await tellServices(app.site)
      expect(await waiting()).toEqual([])
      expect(said.mock.calls.at(-1)).toEqual(['[id] events took none of 1 events in 3 days, and is not told of them any more'])
    })

    it('is told nothing where it is not enrolled any more, or this is a preview', async () => {
      const { id } = await somebody(events)
      vi.stubEnv('VERCEL_ENV', 'preview')
      await save(id, { preferredName: 'Previewed' })
      await tellServices(app.site)
      await tellServices({ ...app.site, origin: 'https://fg-core-abc.vercel.app' })
      vi.unstubAllEnvs()
      await tellServices({ ...app.site, origin: 'https://fg-core-abc.vercel.app' })
      expect(events.came).toEqual([])
      expect(await waiting()).toHaveLength(1)
      await settled()
      await (await db()).transaction((tx) => sessionsEnded(tx, [{ tenant: TENANT, accountId: id, clientId: 'gone' }]))
      expect((await listClients(await db(), TENANT)).map((one) => one.id)).not.toContain('gone')
      await tellServices(app.site)
      expect(await waiting()).toEqual([])
    })
  })

  it('writes names and no values, once for each service, however many claims', async () => {
    const { id } = await somebody(...all)
    const wrote = await asOneRequest(async () => {
      await save(id, { legalName: 'Very Private', preferredName: 'Quite Private', phoneNumber: '+1 212 555 0123', locale: 'it' })
      return hasSomethingToTell()
    })
    expect(wrote).toBe(true)
    const rows = await waiting()
    expect(rows).toHaveLength(3)
    expect(JSON.stringify(rows)).not.toMatch(/Private|0123|"it"|example\.com/)
    // Read-only, and what services are told nothing of, leaves nothing.
    await settled()
    expect(await asOneRequest(async () => (await save(id, { residentialAddress: address }), hasSomethingToTell()))).toBe(false)
  })

  it('has a limit on how long what writes it goes on, far less than the minute it is dated within', async () => {
    const { id } = await somebody(events)
    const settings = async (tx: { execute: (query: ReturnType<typeof sql>) => Promise<{ rows: unknown[] }> }) =>
      (await tx.execute(sql`select current_setting('transaction_timeout', true) as whole, current_setting('statement_timeout') as step, current_setting('idle_in_transaction_session_timeout') as idle`)).rows[0]
    const database = await db()
    const before = await settings(database)
    await database.transaction(async (tx) => {
      await updateProfile(tx, TENANT, id, { preferredName: 'Quick' })
      expect(await settings(tx)).toMatchObject({ whole: `${LIMIT_MS / 1000}s` })
    })
    expect(await settings(database)).toEqual(before)
    expect(LIMIT_MS).toBeLessThan(30_000)
  })

  it('is all undone with what brought it about', async () => {
    const { id } = await somebody(events)
    await expect(
      (await db()).transaction(async (tx) => {
        await updateProfile(tx, TENANT, id, { preferredName: 'Never' })
        await passOn(tx, TENANT, id, [])
        throw new Error('no')
      })
    ).rejects.toThrow('no')
    expect(await waiting()).toEqual([])
    expect((await now(id)) as Account).not.toMatchObject({ preferredName: 'Never' })
  })
})
