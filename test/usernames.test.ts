import http from 'node:http'
import type { AddressInfo } from 'node:net'
import { exportJWK, generateKeyPair, SignJWT, type CryptoKey } from 'jose'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { agreeToUsername, createAccount, findAccount, proveEmail, startJoining, updateProfile, verifyEmail, withUsername, accountClaims, type Account } from '@fairgarden/id/lib/server/accounts'
import { adapterFor } from '@fairgarden/id/lib/server/adapter'
import { ROUTES } from '@fairgarden/id/lib/server/api'
import { parse } from '@fairgarden/id/lib/server/api-http'
import type { Route, RouteContext } from '@fairgarden/id/lib/server/api-route'
import type { Service } from '@fairgarden/id/lib/server/config'
import { db } from '@fairgarden/id/lib/server/db'
import { ApiError } from '@fairgarden/id/lib/server/errors'
import { asOneRequest } from '@fairgarden/id/lib/server/passing'
import { resealUsernameKeys } from '@fairgarden/id/lib/server/username-digests'
import { canAskFor, MOST_TRIES, MOST_USERNAMES, standingOf } from '@fairgarden/id/lib/server/usernames'
import type * as api from '@fairgarden/id/lib/api/schemas'
import { useDatabase } from './helpers/database'
import { interleaveTransaction } from './helpers/interleave'
import { OTHER_SITE, SITE } from './helpers/site'

describe('usernames', () => {
  const database = useDatabase()
  const { tenant } = SITE
  const rows = async (query: string, values: unknown[] = []) => (await database.pool.query(query, values)).rows as Record<string, string | null>[]

  let people = 0
  const address = () => `username-${(people += 1)}@example.com`
  const save = async (id: string, update: Parameters<typeof updateProfile>[3], site = tenant) => updateProfile(await db(), site, id, update)
  const now = async (id: string) => (await findAccount(await db(), tenant, id))!
  const standing = async (id: string) => standingOf(await now(id))
  /** Somebody with these names, who is joining and whose address is proven. */
  const somebody = async (preferredName: string | null, legalName = 'Nobody Knows', { proven = true, joining = true, site = tenant } = {}): Promise<Account> => {
    const email = address()
    const { id } = proven ? (await proveEmail(await db(), site, email)).account : (await createAccount(await db(), site, { email }))!
    if (joining) await startJoining(await db(), site, id)
    return save(id, { legalName, preferredName }, site)
  }

  describe('a username', () => {
    it('is made of the preferred name, follows it, and is there again when they go back', async () => {
      const maya = await somebody('Maya Oro')
      expect(standingOf(maya)).toEqual({ username: 'maya-oro' })
      expect(accountClaims(maya)).toMatchObject({ preferred_username: 'maya-oro' })
      // What changes nothing in it changes nothing.
      expect(standingOf(await save(maya.id, { preferredName: 'MAYA ORO', phoneNumber: '+1 555 010 0000' }))).toEqual({ username: 'maya-oro' })
      expect(standingOf(await save(maya.id, { preferredName: 'Mai Oro' }))).toEqual({ username: 'mai-oro' })
      expect(accountClaims(await now(maya.id)).preferred_username).toBe('mai-oro')
      expect(standingOf(await save(maya.id, { preferredName: 'Maya Oro' }))).toEqual({ username: 'maya-oro' })
      expect((await now(maya.id)).usernames.map(({ username }) => username).sort()).toEqual(['mai-oro', 'maya-oro'])
      // Nobody is told of the other.
      expect(JSON.stringify(accountClaims(await now(maya.id)))).not.toContain('mai-oro')
    })

    it('is somebody’s for good: nobody else has it while they do, once they have another, or once they are gone', async () => {
      const first = await somebody('Rana Taken')
      const taken = { username: null, why: 'Taken', would: 'rana-taken' }
      const second = await somebody('Rana Taken')
      expect(standingOf(second)).toEqual(taken)
      // Everything else was saved, and is told.
      expect(accountClaims(second)).toMatchObject({ name: 'Rana Taken', nickname: 'Rana Taken' })
      expect(accountClaims(second)).not.toHaveProperty('preferred_username')
      await save(first.id, { preferredName: 'Rana Else' })
      expect(standingOf(await somebody('Rana Taken'))).toEqual(taken)
      // As nothing in this service does to an account with a username: with whatever hangs on it.
      await rows('delete from id_accounts where id = $1', [first.id])
      for (const name of ['Rana Taken', 'Rana Else', 'RÁNA  TAKEN', 'rana-taken']) expect(standingOf(await somebody(name)), name).toMatchObject({ username: null, why: 'Taken' })
      // Nothing that is left says what it was or whose.
      const left = await rows('select * from id_username_digests')
      expect(Object.keys(left[0]).sort()).toEqual(['digest', 'tenant'])
      expect(await rows(`select * from id_usernames where username like 'rana%'`)).toEqual([])
      const { createHash } = await import('node:crypto')
      for (const digest of left.map((row) => row.digest)) for (const as of ['hex', 'base64url'] as const) expect(digest).not.toBe(createHash('sha256').update('rana-taken').digest(as))
      // It is one a site.
      const there = await somebody('Rana Taken', 'Nobody Knows', { site: OTHER_SITE.tenant })
      expect(standingOf(there)).toEqual({ username: 'rana-taken' })
    })

    it('is not one of a service’s own pages, nor one that looks like somebody else’s', async () => {
      for (const name of ['Roll', 'Help', 'zh-Hans', 'арі', 'Admin']) expect(standingOf(await somebody(name)), name).toMatchObject({ username: null, why: 'Taken' })
      await somebody('Coco Pax')
      expect(standingOf(await somebody('Сосо Рах'))).toMatchObject({ username: null, why: 'Taken' })
      await somebody('Алёна Дом')
      expect(standingOf(await somebody('Алена Дом'))).toMatchObject({ username: null, why: 'Taken' })
    })

    it('that looks like another of their own is theirs, and both lead to them', async () => {
      const one = await somebody('Семён Дом')
      expect(standingOf(await save(one.id, { preferredName: 'Семен Дом' }))).toEqual({ username: 'семен-дом' })
      expect(standingOf(await save(one.id, { preferredName: 'Семён Дом' }))).toEqual({ username: 'семён-дом' })
    })

    it('is the first one’s, of two people at once', async () => {
      const one = await somebody(null)
      const other = await somebody(null)
      // The other is done while this one is at it: with its name saved, and just before it looks whether it is free.
      const racing = interleaveTransaction(await db(), 'transaction', async (tx) => {
        await updateProfile(tx, tenant, other.id, { preferredName: 'Ida Race' })
      })
      await updateProfile(racing, tenant, one.id, { preferredName: 'Ida Race' })
      const both = [await standing(one.id), await standing(other.id)]
      expect(both.filter(({ username }) => username === 'ida-race')).toHaveLength(1)
      expect(both.filter((it) => it.username === null && it.why === 'Taken')).toHaveLength(1)
      expect((await now(one.id)).preferredName).toBe('Ida Race')
    })

    it('is none of a name that makes none, and is asked for then', async () => {
      const one = await somebody('M\u0430ya 李')
      expect(standingOf(one)).toEqual({ username: null, why: 'NotMade', would: null })
      expect(canAskFor(one)).toBe(true)
      expect(standingOf(await save(one.id, { preferredName: 'Maya 李' }))).toEqual({ username: 'maya' })
    })

    it('is not somebody’s to collect: there is an end to it, and the ones they had are still theirs', async () => {
      const one = await somebody('Hoard A')
      const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
      for (let at = 1; at < MOST_USERNAMES; at += 1) expect(standingOf(await save(one.id, { preferredName: `Hoard ${letters[at]}` })).username).toBe(`hoard-${letters[at].toLowerCase()}`)
      const more = await save(one.id, { preferredName: 'Hoard Z' })
      expect(standingOf(more)).toEqual({ username: null, why: 'TooMany', would: 'hoard-z' })
      expect(canAskFor(more)).toBe(true)
      expect(standingOf(await somebody('Hoard Z'))).toEqual({ username: 'hoard-z' })
      expect(standingOf(await save(one.id, { preferredName: 'Hoard A' }))).toEqual({ username: 'hoard-a' })
    })
  })

  describe('before there is one', () => {
    const NOTHING = { username: null, why: 'NotJoining', would: null }
    const join = async (id: string) => (await startJoining(await db(), tenant, id))!

    it('is nothing of it for somebody who has not started to join, and nobody else goes without for them', async () => {
      const one = await somebody('Ola Early', 'Ola Vale', { joining: false })
      expect([standingOf(one), canAskFor(one)]).toEqual([NOTHING, false])
      expect(standingOf(await withUsername(await db(), one))).toEqual(NOTHING)
      expect(accountClaims(one)).not.toHaveProperty('preferred_username')
      expect(standingOf(await somebody('Ola Early'))).toEqual({ username: 'ola-early' })
      // Whoever joins later finds it taken, as anybody would.
      expect(standingOf(await join(one.id))).toEqual({ username: null, why: 'Taken', would: 'ola-early' })
    })

    it('is made as they start to, which is kept for good, and said again changes nothing', async () => {
      const one = await somebody('Jo Inn', 'Jo Vale', { joining: false })
      const joined = await join(one.id)
      expect(standingOf(joined)).toEqual({ username: 'jo-inn' })
      // What services are told of them is another.
      expect(joined.updatedAt.getTime()).toBeGreaterThan(one.updatedAt.getTime())
      const again = await join(one.id)
      expect([again.joiningSince, again.updatedAt, again.username]).toEqual([joined.joiningSince, joined.updatedAt, 'jo-inn'])
      expect(await startJoining(await db(), tenant, 'nobody')).toBeUndefined()
      expect(await startJoining(await db(), OTHER_SITE.tenant, one.id)).toBeUndefined()

      // What can't be made then is made as soon as it can: here, once they have a name of their own.
      const legal = await join((await somebody(null, 'Kay Later', { joining: false })).id)
      expect(standingOf(legal)).toEqual({ username: null, why: 'LegalName', would: 'kay-later' })
      expect(standingOf(await save(legal.id, { preferredName: 'Kay L.' }))).toEqual({ username: 'kay-l' })
    })

    it('waits for their address to be proven, takes nothing until then, and is made with that', async () => {
      const waits = (would: string | null) => ({ username: null, why: 'Unproven', would })
      const one = await somebody('Una Early', 'Una Vale', { proven: false })
      expect([standingOf(one), canAskFor(one)]).toEqual([waits('una-early'), false])
      expect(standingOf(await withUsername(await db(), one))).toEqual(waits('una-early'))
      expect(accountClaims(one)).not.toHaveProperty('preferred_username')
      // The same is said of one that is taken, or a page: it is not looked up. And nothing of one that would show their legal name.
      await somebody('Una Gone')
      for (const [name, would] of [['Una Gone', 'una-gone'], ['Roll', 'roll'], [null, null], ['Vale Una', null], ['M\u0430ya', null]] as const) expect(standingOf(await save(one.id, { preferredName: name })), String(name)).toEqual(waits(would))
      expect(await rows('select * from id_usernames where account_id = $1', [one.id])).toEqual([])

      await save(one.id, { preferredName: 'Una Early' })
      expect(standingOf((await verifyEmail(await db(), tenant, one.id, one.email))!)).toEqual({ username: 'una-early' })
      // By a code as they sign in, too; and somebody else had it first.
      const other = await somebody('Una Late', 'Una Vale', { proven: false })
      await somebody('Una Late')
      expect(standingOf((await proveEmail(await db(), tenant, other.email, { holder: other.id })).account)).toEqual({ username: null, why: 'Taken', would: 'una-late' })
    })

    it('is what they have once, whatever becomes of their address after, and no new one meanwhile', async () => {
      const one = await somebody('Abe Moves')
      // As nothing here does yet.
      await rows(`update id_accounts set email = 'abe-moved@example.com', email_verified = false where id = $1`, [one.id])
      expect(accountClaims(await withUsername(await db(), await now(one.id)))).toMatchObject({ email: null, preferred_username: 'abe-moves' })
      expect(standingOf(await save(one.id, { preferredName: 'Abe Anew' }))).toEqual({ username: null, why: 'Unproven', would: 'abe-anew' })
      expect(standingOf(await save(one.id, { preferredName: 'Abe Moves' }))).toEqual({ username: 'abe-moves' })
      await save(one.id, { preferredName: 'Abe Anew' })
      expect(standingOf((await verifyEmail(await db(), tenant, one.id, 'abe-moved@example.com'))!)).toEqual({ username: 'abe-anew' })
    })

    it('is nothing of whoever had the account before it passed to somebody else', async () => {
      // One that a release before this gave out all the same, with a yes to it and another they had.
      const mistyped = await somebody(null, 'Gil Moss', { proven: false })
      for (const username of ['gil-moss', 'gil-m']) await rows('insert into id_usernames (tenant, username, account_id) values ($1, $2, $3)', [tenant, username, mistyped.id])
      await rows(`update id_accounts set username = 'gil-moss', username_agreed_at = now() where id = $1`, [mistyped.id])
      expect(accountClaims(await now(mistyped.id))).toMatchObject({ preferred_username: 'gil-moss' })
      const { account } = await proveEmail(await db(), tenant, mistyped.email)
      expect(account).toMatchObject({ id: mistyped.id, usernames: [], usernameAgreed: false })
      expect(standingOf(account)).toEqual(NOTHING)
      expect(accountClaims(account)).not.toHaveProperty('preferred_username')
      expect(await rows('select * from id_usernames where account_id = $1', [mistyped.id])).toEqual([])

      // That somebody started to join was said of them, and not of who has it now: neither is asked about nor waited for until it is said of that one.
      expect(account.joiningSince).toBeNull()
      expect(standingOf(await withUsername(await db(), await now(mistyped.id)))).toEqual(NOTHING)
      expect(standingOf(await save(mistyped.id, { preferredName: 'Gil M.' }))).toEqual(NOTHING)
      expect(standingOf(await join(mistyped.id))).toEqual({ username: 'gil-m' })

      // With a preferred name that shows it they are asked, as anybody is; and with one that does not they have it as it is said.
      const shows = await somebody('Moss Gia', 'Gia Moss', { proven: false })
      await proveEmail(await db(), tenant, shows.email)
      expect(standingOf(await join(shows.id))).toEqual({ username: null, why: 'LegalName', would: 'moss-gia' })
      const plain = await somebody('Gus M.', 'Gus Moss', { proven: false })
      expect(standingOf((await proveEmail(await db(), tenant, plain.email)).account)).toEqual(NOTHING)
      expect(standingOf(await join(plain.id))).toEqual({ username: 'gus-m' })
      // Whoever proves the address of an account that is theirs already is who it was said of.
      const own = await somebody('Gwen O.', 'Gwen Oduya', { proven: false })
      expect(standingOf((await proveEmail(await db(), tenant, own.email, { holder: own.id })).account)).toEqual({ username: 'gwen-o' })
    })
  })

  describe('somebody’s legal name', () => {
    const asks = (would: string) => ({ username: null, why: 'LegalName', would })
    const agree = async (id: string, username: string) => (await db()).transaction(async (tx) => agreeToUsername(tx, (await findAccount(tx, tenant, id))!, username))

    it('is in no username without their yes: not with no preferred name, nor once that is taken away', async () => {
      const one = await somebody(null, 'Lena Quill')
      expect(standingOf(one)).toEqual(asks('lena-quill'))
      expect(accountClaims(one)).not.toHaveProperty('preferred_username')
      expect(canAskFor(one)).toBe(false)
      expect(standingOf(await save(one.id, { preferredName: 'Lena Q.' }))).toEqual({ username: 'lena-q' })
      expect(standingOf(await save(one.id, { preferredName: null }))).toEqual(asks('lena-quill'))
      // Nor was it kept for them: whoever has it first has it.
      expect(await rows(`select * from id_usernames where username = 'lena-quill'`)).toEqual([])

      expect(standingOf(await agree(one.id, 'lena-q'))).toEqual(asks('lena-quill'))
      expect(standingOf(await agree(one.id, 'lena-quill'))).toEqual({ username: 'lena-quill' })
      expect(standingOf(await save(one.id, { phoneNumber: '+1 555 010 0000' }))).toEqual({ username: 'lena-quill' })
      // The yes was to that, while they had it: not to it for ever.
      expect(standingOf(await save(one.id, { preferredName: 'Lena Q.' }))).toEqual({ username: 'lena-q' })
      expect(standingOf(await save(one.id, { preferredName: null }))).toEqual(asks('lena-quill'))
    })

    it('is not in one by being changed, whoever does that', async () => {
      const one = await somebody(null, 'Omar Finch')
      await agree(one.id, 'omar-finch')
      expect(standingOf(await save(one.id, { legalName: 'Omar Finch Reed' }))).toEqual(asks('omar-finch-reed'))
      expect(accountClaims(await now(one.id))).not.toHaveProperty('preferred_username')
      const { changeDetailOf } = await import('@fairgarden/id/lib/server/accounts')
      await (await db()).transaction((tx) => changeDetailOf(tx, tenant, one.id, 'legal_name', 'Omar Finch'))
      expect(await standing(one.id)).toEqual(asks('omar-finch'))

      // Beside a preferred name, a correction takes nothing away: what was there is there.
      const other = await somebody('Ada Reed', 'Ada Reid')
      await (await db()).transaction((tx) => changeDetailOf(tx, tenant, other.id, 'legal_name', 'Ada Reed'))
      expect(await standing(other.id)).toEqual({ username: 'ada-reed' })
      // Until it is theirs alone to say.
      await (await db()).transaction((tx) => changeDetailOf(tx, tenant, other.id, 'preferred_name', null))
      expect(await standing(other.id)).toEqual(asks('ada-reed'))
    })

    it('is asked about where what they prefer comes to the same', async () => {
      for (const [preferred, legal, would] of [['Vale Nora', 'Nora Vale', 'vale-nora'], ['NORA VÁLE', 'Nora Vale', 'nora-vale'], ['Nora-Vale', 'Nora Vale', 'nora-vale'], ['NoraVale', 'Nora Vale', 'noravale'], ['Nora J. Vale', 'Nora Vale', 'nora-j-vale'], ['Noor B.', 'Noor', 'noor-b']]) {
        expect(standingOf(await somebody(preferred, legal)), preferred).toEqual(asks(would))
      }
      // Part of it is theirs to be called.
      expect(standingOf(await somebody('Nora V.', 'Nora Vale'))).toEqual({ username: 'nora-v' })
    })

    it('is not in one where the release before passed the account on, which knows of no yes', async () => {
      const one = await somebody(null, 'Hal Pike')
      await agree(one.id, 'hal-pike')
      await rows('update id_accounts set passed_on_at = now() where id = $1', [one.id])
      expect(accountClaims(await now(one.id))).not.toHaveProperty('preferred_username')
      expect(standingOf(await withUsername(await db(), await now(one.id)))).toEqual(asks('hal-pike'))
    })
  })

  describe('somebody who had an account before there were usernames', () => {
    const before = async (names: { name: string | null; legal?: string; preferred?: string }) => {
      const { account } = await proveEmail(await db(), tenant, address())
      await rows(`update id_accounts set name = $2, legal_name = $3, preferred_name = $4, username = null, updated_at = '2026-01-01' where id = $1`, [account.id, names.name, names.legal ?? null, names.preferred ?? null])
      return account.id
    }
    const here = async (id: string) => withUsername(await db(), await now(id))
    const join = async (id: string) => (await startJoining(await db(), tenant, id))!

    it('has one once the service that keeps the membership says that they joined, and not by being here', async () => {
      const one = await before({ name: 'Bea K.', legal: 'Bea Kerr', preferred: 'Bea K.' })
      expect(standingOf(await here(one))).toEqual({ username: null, why: 'NotJoining', would: null })
      expect(standingOf(await join(one))).toEqual({ username: 'bea-k' })
      // As many at once as come.
      const other = await before({ name: 'Bea L.', legal: 'Bea Lane', preferred: 'Bea L.' })
      expect(new Set((await Promise.all([join(other), join(other), join(other)])).map((account) => account.username))).toEqual(new Set(['bea-l']))
    })

    it('has one that could not be made then the next time they are here, and nothing of theirs counts as changed', async () => {
      const one = await before({ name: 'Bea M.', legal: 'Bea Marsh', preferred: 'Bea M.' })
      await rows('update id_accounts set joining_since = now() where id = $1', [one])
      expect(standingOf(await now(one))).toMatchObject({ username: null, why: 'Unavailable' })
      const found = await here(one)
      expect([standingOf(found), found.updatedAt.toISOString()]).toEqual([{ username: 'bea-m' }, new Date('2026-01-01').toISOString()])
      expect(await standing(one)).toEqual({ username: 'bea-m' })
    })

    it('is asked where their name is a legal one, or says it', async () => {
      const legal = await join(await before({ name: 'Bo Ash', legal: 'Bo Ash' }))
      expect(standingOf(legal)).toEqual({ username: null, why: 'LegalName', would: 'bo-ash' })
      const same = await join(await before({ name: 'bo ash', legal: 'Bo Ash', preferred: 'bo ash' }))
      expect(standingOf(same)).toEqual({ username: null, why: 'LegalName', would: 'bo-ash' })
      const old = await join(await before({ name: 'Cy Ash' }))
      expect(standingOf(old)).toEqual({ username: null, why: 'LegalName', would: 'cy-ash' })
      const nameless = await join(await before({ name: null }))
      expect(standingOf(nameless)).toEqual({ username: null, why: 'NoName', would: null })
    })

    it('has it follow what the release before writes while both run', async () => {
      const one = await somebody('Dee One', 'Dee Dow')
      await rows(`update id_accounts set name = 'Dee Two' where id = $1`, [one.id])
      // Until it is looked at, the one they had is not told for a name they no longer go by.
      expect(accountClaims(await now(one.id))).not.toHaveProperty('preferred_username')
      expect(standingOf(await here(one.id))).toEqual({ username: 'dee-two' })
    })
  })

  describe('what usernames are kept with', () => {
    afterEach(() => void vi.restoreAllMocks())

    it('is one key a site, that the database can’t read, and never another', async () => {
      await somebody('Key One')
      const [before] = await rows('select * from id_username_keys where tenant = $1', [tenant])
      await somebody('Key Two')
      expect(await rows('select * from id_username_keys where tenant = $1', [tenant])).toEqual([before])
      expect(before.sealed!.split('.')).toHaveLength(5)
    })

    it('stops nothing else where it can’t be opened, gives nothing out, and says nothing of anybody in a log', async () => {
      const [{ sealed }] = await rows('select sealed from id_username_keys where tenant = $1', [tenant])
      await rows(`update id_username_keys set sealed = 'broken' where tenant = $1`, [tenant])
      const logged = vi.spyOn(console, 'error').mockImplementation(() => {})
      const one = await somebody('Secretia Unkept')
      expect(one).toMatchObject({ preferredName: 'Secretia Unkept', legalName: 'Nobody Knows' })
      expect(standingOf(one)).toMatchObject({ username: null, why: 'Unavailable' })
      await somebody('Secretia Second')
      expect(logged).toHaveBeenCalledTimes(1)
      expect(logged.mock.calls.flat().map(String).join('\n')).not.toMatch(/Secretia/i)
      // Which they had is theirs all the while.
      await rows('update id_username_keys set sealed = $2 where tenant = $1', [tenant, sealed])
      expect(standingOf(await withUsername(await db(), await now(one.id)))).toEqual({ username: 'secretia-unkept' })
    })

    it('is not all that says who has one: with a digest that is of another by now, nobody has what somebody has', async () => {
      const one = await somebody('Digi One')
      // As if what a username looks like were worked out another way since (`looksOf`).
      await rows('delete from id_username_digests where tenant = $1', [tenant])
      expect(standingOf(await somebody('Digi One'))).toEqual({ username: null, why: 'Taken', would: 'digi-one' })
      expect(await rows(`select account_id from id_usernames where username = 'digi-one'`)).toEqual([{ account_id: one.id }])
      expect(await standing(one.id)).toEqual({ username: 'digi-one' })
    })

    it('is made anew, with all that people here have, once somebody deletes the key', async () => {
      const one = await somebody('Anew One')
      await rows('delete from id_username_keys where tenant = $1', [tenant])
      await rows('delete from id_username_digests where tenant = $1', [tenant])
      await somebody('Anew Two')
      expect(standingOf(await somebody('Anew One'))).toMatchObject({ username: null, why: 'Taken' })
      expect(await standing(one.id)).toEqual({ username: 'anew-one' })
    })
  })

  describe('sealing what usernames are kept with again', () => {
    it('goes along with a rotation, and none is given out twice after it', async () => {
      await somebody('Rota One')
      const { getConfig } = await import('@fairgarden/id/lib/server/config')
      const { secrets } = getConfig()
      const kept = { ...secrets }
      const [before] = await rows('select * from id_username_keys where tenant = $1', [tenant])
      try {
        Object.assign(secrets, { current: 'the next one', retired: [kept.current], upcoming: [] })
        expect(await resealUsernameKeys(await db())).toBe((await rows('select count(*)::int as n from id_username_keys'))[0].n)
        expect(await resealUsernameKeys(await db())).toBe(0)
        expect((await rows('select * from id_username_keys where tenant = $1', [tenant]))[0].sealed_with).not.toBe(before.sealed_with)
        Object.assign(secrets, { retired: [] })
        expect(standingOf(await somebody('Rota One'))).toMatchObject({ username: null, why: 'Taken' })
      } finally {
        Object.assign(secrets, { ...kept, retired: ['the next one'] })
        await resealUsernameKeys(await db())
        Object.assign(secrets, kept)
      }
    })
  })

  describe('the API', () => {
    const roles = new Map<string, string[]>()
    let members: http.Server
    let services: Service[]
    let signing: CryptoKey
    beforeAll(async () => {
      process.env.FG_POLICY_BUNDLE = 'none'
      const keys = await generateKeyPair('ES256')
      signing = keys.privateKey
      const published = JSON.stringify({ keys: [{ ...(await exportJWK(keys.publicKey)), kid: 'members-1', alg: 'ES256', use: 'sig' }] })
      members = http.createServer(async (req, res) => {
        if (req.url === '/jwks') return void res.writeHead(200, { 'content-type': 'application/json' }).end(published)
        let body = ''
        for await (const chunk of req) body += chunk
        const { request } = JSON.parse(body) as { request: { uid: string; subject: string } }
        const has = roles.get(request.subject)
        res.writeHead(200, { 'content-type': 'application/json' })
        res.end(JSON.stringify({ kind: 'ClaimsReview', response: { uid: request.uid, claims: has ? { membership: { status: 'active', roles: has } } : {} } }))
      })
      await new Promise<void>((resolve) => void members.listen(0, '127.0.0.1', resolve))
      const url = `http://127.0.0.1:${(members.address() as AddressInfo).port}`
      services = [{ id: 'members', name: 'Members', names: {}, url, jwksUri: `${url}/jwks`, redirectUris: [], postLogoutRedirectUris: [], claims: { membership: ['membership'] }, claimsEndpoint: url, requires: [] }]
    })
    afterAll(() => void members.close())
    beforeEach(() => vi.restoreAllMocks())

    type Who = Pick<Account, 'id' | 'email'> & { uid: string }
    const signedIn = async ({ id, email }: Account, has?: string[]): Promise<Who> => {
      if (has) roles.set(id, has)
      const uid = `uid-${id}`
      await adapterFor(tenant)('Session').upsert(`session-${id}`, { uid, accountId: id, loginTs: 1 } as never, 600)
      return { id, email, uid }
    }
    /** Whatever an operation answers with, by what a test looks at. */
    interface Answered extends Pick<api.DetailReview, 'metadata'> {
      spec: api.DetailReview['spec'] & api.Account['spec']
      status: api.DetailReview['status'] & api.Account['status']
      details?: api.Status['details']
      items: Pick<api.DetailReview, 'metadata' | 'spec' | 'status'>[]
    }
    const call = async (who: Who, operation: string, { name = '', body }: { name?: string; body?: unknown } = {}): Promise<{ code: number; body: Answered }> => {
      const route: Route = ROUTES.find(({ operationId }) => operationId === operation)!
      const provider = { createContext: () => ({}), Session: { get: async () => ({ accountId: who.id, uid: who.uid }) } }
      const context = { request: new Request('http://localhost/x'), params: { name }, locale: 'en', site: SITE, services, provider, oidc: {} } as unknown as RouteContext
      try {
        const result = await asOneRequest(async () => route.handle(context, route.body ? parse(route.body, body) : undefined))
        return 'body' in result ? { code: result.status, body: result.body as never } : { code: 0, body: {} as never }
      } catch (error) {
        if (!(error instanceof ApiError)) throw error
        return { code: error.code, body: error.toStatus() as never }
      }
    }
    const read = async (who: Who) => (await call(who, 'readAccount', { name: 'me' })).body
    const settle = (who: Who, spec: Record<string, unknown>, name = 'me') => call(who, 'createAccountUsername', { name, body: { spec } })
    const why = ({ body }: { body: Answered }) => body.details?.causes?.[0]?.reason
    const ask = (who: Who) => call(who, 'createDetailRequest', { body: { spec: { detail: 'Username' } } })
    const open = (who: Who, name: string) => call(who, 'readDetailReview', { name })
    const answer = async (who: Who, name: string, spec: Record<string, unknown>, seen?: Answered) =>
      call(who, 'createDetailDecision', { name, body: { metadata: { resourceVersion: (seen ?? (await open(who, name)).body).metadata?.resourceVersion ?? '' }, spec } })
    const messages = (to: string) => rows('select subject, text_body as text, html_body as html from id_mock_messages where to_address = $1 order by id', [to])

    interface Told {
      kind?: string
      spec?: { subject: string }
      status?: { username?: string } | string
    }
    /** What the service that keeps the membership sends as somebody starts to join, with all of it as it should be but for `wrong`. `clock` is how many seconds its own is ahead. */
    const tell = async (subject: string, { key = signing, typ = 'fg-username+jwt', sub = subject, iss = 'members', aud = SITE.issuer, jti = crypto.randomUUID(), kept = services, clock = 0, lasts = 60 }: { key?: CryptoKey; typ?: string; sub?: string; iss?: string; aud?: string; jti?: string; kept?: Service[]; clock?: number; lasts?: number } = {}): Promise<{ code: number; body: Told }> => {
      const signedAt = Math.floor(Date.now() / 1000) + clock
      const token = await new SignJWT().setProtectedHeader({ alg: 'ES256', kid: 'members-1', typ }).setIssuer(iss).setAudience(aud).setSubject(sub).setJti(jti).setIssuedAt(signedAt).setExpirationTime(signedAt + lasts).sign(key)
      const route: Route = ROUTES.find(({ operationId }) => operationId === 'createUsername')!
      const request = new Request('http://localhost/x', { method: 'POST', headers: { authorization: `Bearer ${token}` } })
      try {
        const body = parse(route.body!, { apiVersion: 'id.fairgarden.org/v1alpha1', kind: 'Username', spec: { subject } })
        const result = await asOneRequest(async () => route.handle({ request, params: {}, locale: 'en', site: SITE, services: kept } as unknown as RouteContext, body))
        return { code: (result as { status: number }).status, body: (result as { body: Told }).body }
      } catch (error) {
        if (!(error instanceof ApiError)) throw error
        return { code: error.code, body: error.toStatus() as Told }
      }
    }
    /** They let that service have these. */
    const shares = async (id: string, scope: string) => adapterFor(tenant)('Grant').upsert(`grant-${crypto.randomUUID()}`, { accountId: id, clientId: 'members', openid: { scope } } as never, 600)

    it('hears from the service that keeps the membership that somebody is joining, and says their username where they share it', async () => {
      const one = await somebody('Tia Joins', 'Tia Vale', { joining: false })
      const who = await signedIn(one)
      expect((await read(who)).status).toMatchObject({ username: null, usernameHeld: null })
      // Signed in there with an address alone, it is not told; and never why.
      await shares(one.id, 'openid email')
      expect(await tell(one.id)).toEqual({ code: 200, body: { apiVersion: 'id.fairgarden.org/v1alpha1', kind: 'Username', spec: { subject: one.id }, status: {} } })
      expect((await read(who)).status).toMatchObject({ username: 'tia-joins', usernameHeld: null })
      await rows('delete from id_grants where account_id = $1', [one.id])
      await shares(one.id, 'openid email profile')
      // Told again, it answers what is so now, and does nothing twice.
      for (let time = 0; time < 2; time += 1) expect(await tell(one.id)).toMatchObject({ code: 200, body: { status: { username: 'tia-joins' } } })

      const taken = await somebody('Tia Joins', 'Tia Else', { joining: false })
      await shares(taken.id, 'openid profile')
      expect(await tell(taken.id)).toMatchObject({ code: 200, body: { status: {} } })
      expect(JSON.stringify(await tell(taken.id))).not.toMatch(/taken|tia/i)
      const unproven = await somebody('Tia Unproven', 'Tia Else', { joining: false, proven: false })
      await shares(unproven.id, 'openid profile')
      expect((await tell(unproven.id)).body.status).toEqual({})
      expect(await standing(unproven.id)).toEqual({ username: null, why: 'Unproven', would: 'tia-unproven' })
      await verifyEmail(await db(), tenant, unproven.id, unproven.email)
      expect(await tell(unproven.id)).toMatchObject({ body: { status: { username: 'tia-unproven' } } })
    })

    it('hears it from nobody else, of nobody else, and once with each token', async () => {
      const one = await somebody('Tom Quiet', 'Tom Vale', { joining: false })
      const other = (await generateKeyPair('ES256')).privateKey
      const kept = (services: Service[]) => services.map((service) => ({ ...service, claims: { training: ['training'] } }))
      for (const wrong of [{ key: other }, { typ: 'fg-invitation+jwt' }, { typ: 'JWT' }, { iss: 'events' }, { aud: 'https://another.example' }, { kept: [] }, { kept: kept(services) }]) expect((await tell(one.id, wrong)).code, JSON.stringify(wrong)).toBe(401)
      expect((await tell(one.id, { sub: 'somebody-else' })).code).toBe(403)
      expect((await tell('nobody-here')).code).toBe(404)
      const there = await somebody('Tom Quiet', 'Tom Vale', { joining: false, site: OTHER_SITE.tenant })
      expect((await tell(there.id)).code).toBe(404)
      expect(await standing(one.id)).toMatchObject({ why: 'NotJoining' })
      const jti = crypto.randomUUID()
      expect([(await tell(one.id, { jti })).code, (await tell(one.id, { jti })).code]).toEqual([200, 401])
      expect(await standing(one.id)).toEqual({ username: 'tom-quiet' })
    })

    it('hears it by a clock that is a few seconds off, either way, and no more', async () => {
      const one = await somebody('Tick Tock', 'Tick Vale', { joining: false })
      for (const [clock, lasts, code] of [[3, 60, 200], [-3, 60, 200], [-62, 60, 200], [15, 60, 401], [-75, 60, 401], [-130, 300, 401]]) expect((await tell(one.id, { clock, lasts })).code, `${clock} s, for ${lasts} s`).toBe(code)
      // Once with each all the same, for as long as it is taken: also where what was used up is cleared away.
      const jti = crypto.randomUUID()
      expect((await tell(one.id, { jti, clock: -58 })).code).toBe(200)
      const [{ left }] = (await rows(`select extract(epoch from expires_at - now())::int as left from id_replays where id like $1`, [`%${jti}`])) as unknown as { left: number }[]
      expect(left).toBeGreaterThanOrEqual(5)
      expect((await tell(one.id, { jti, clock: -58 })).code).toBe(401)
    })

    it('settles none, asks for none and gives none before they can have one', async () => {
      const [early, unproven] = [await signedIn(await somebody('Vi Early', 'Vi Vale', { joining: false })), await signedIn(await somebody('Vi Unproven', 'Vi Vale', { proven: false }))]
      for (const [who, username] of [[early, 'vi-early'], [unproven, 'vi-unproven']] as const) {
        for (const spec of [{ username }, { username: 'vi-vale', preferredName: null, showsLegalName: true }, { username: 'vi-new', preferredName: 'Vi New' }]) {
          const refused = await settle(who, spec)
          expect([refused.code, why(refused)], JSON.stringify(spec)).toEqual([409, 'NoUsernameYet'])
        }
        expect((await ask(who)).code).toBe(409)
        expect((await read(who)).spec.preferredName).not.toBe('Vi New')
      }
      expect((await read(early)).status).toMatchObject({ username: null, usernameHeld: null })
      expect((await read(unproven)).status).toMatchObject({ username: null, usernameHeld: { reason: 'Unproven', username: 'vi-unproven' } })

      // A request that a release before this took, of somebody whose address is not proven: whoever answers it gives none.
      const olu = await signedIn(await somebody('Olu Early'), ['officers'])
      const [{ id: name }] = await rows(`insert into id_detail_requests (tenant, id, account_id, detail, kind) values ($1, gen_random_uuid(), $2, 'username', 'check') returning id`, [tenant, unproven.id])
      expect((await answer(olu, name!, { outcome: 'Given', username: 'vi-given' })).code).toBe(409)
      expect(await rows('select * from id_usernames where account_id = any($1)', [[early.id, unproven.id]])).toEqual([])
    })

    it('says the username and what stands in its way, and takes neither from anybody', async () => {
      const one = await signedIn(await somebody('Api One'))
      expect((await read(one)).status).toMatchObject({ username: 'api-one', usernameHeld: null })
      const two = await signedIn(await somebody('Api One', 'Api Secretia'))
      expect((await read(two)).status).toMatchObject({ username: null, usernameHeld: { reason: 'Taken', username: 'api-one' } })
      // No more than that: not whose, nor since when, and the same of one that is a page.
      const page = await signedIn(await somebody('Roll'))
      expect((await read(page)).status.usernameHeld).toEqual({ reason: 'Taken', username: 'roll' })
      for (const spec of [{ username: 'mine' }, { usernameHeld: null }]) expect((await call(two, 'patchAccount', { name: 'me', body: { spec } })).code).toBe(422)
      // Nobody else's account.
      expect((await settle(two, { username: 'api-one' }, one.id)).code).toBe(403)
    })

    it('settles one by another name, all of it or nothing', async () => {
      await somebody('Uma P.')
      const uma = await signedIn(await somebody('Uma P.', 'Uma Jo Park'))
      // Taken as well: the name they had stays, and what they typed is for the page to keep.
      await somebody('Uma J. P.')
      const refused = await settle(uma, { preferredName: 'Uma J. P.', username: 'uma-j-p' })
      expect([refused.code, why(refused)]).toEqual([409, 'UsernameTaken'])
      expect((await read(uma)).spec.preferredName).toBe('Uma P.')
      const other = await settle(uma, { preferredName: 'Uma Pa.', username: 'uma-p' })
      expect([other.code, why(other)]).toEqual([409, 'UsernameChanged'])
      expect((await settle(uma, { preferredName: 'U. P.', username: 'u-p' })).code).toBe(422)
      const done = await settle(uma, { preferredName: 'Uma Pa.', username: 'uma-pa' })
      expect(done.body).toMatchObject({ spec: { preferredName: 'Uma Pa.', legalName: 'Uma Jo Park' }, status: { displayName: 'Uma Pa.', username: 'uma-pa', usernameHeld: null } })
      // Sent twice, it is done once.
      expect((await settle(uma, { preferredName: 'Uma Pa.', username: 'uma-pa' })).body.status.username).toBe('uma-pa')
      expect(await rows('select username from id_usernames where account_id = $1', [uma.id])).toEqual([{ username: 'uma-pa' }])
    })

    it('takes their legal name only where they say that it shows it', async () => {
      const ivy = await signedIn(await somebody(null, 'Ivy Stone'))
      const refused = await settle(ivy, { username: 'ivy-stone' })
      expect([refused.code, why(refused)]).toEqual([409, 'ShowsLegalName'])
      expect((await settle(ivy, { username: 'ivy-stone', showsLegalName: false })).code).toBe(409)
      expect((await settle(ivy, { username: 'ivy-stones', showsLegalName: true })).code).toBe(409)
      expect((await read(ivy)).status.usernameHeld).toEqual({ reason: 'LegalName', username: 'ivy-stone' })
      expect((await settle(ivy, { username: 'ivy-stone', showsLegalName: true })).body.status).toMatchObject({ username: 'ivy-stone', usernameHeld: null })

      // Taken, which they learn by saying yes: there is nothing to undo.
      const other = await signedIn(await somebody(null, 'Ivy Stone'))
      const taken = await settle(other, { username: 'ivy-stone', showsLegalName: true })
      expect([taken.code, taken.body.status.usernameHeld]).toEqual([200, { reason: 'Taken', username: 'ivy-stone' }])
      // Or from a preferred name to that, at once; which changes nothing where it is taken.
      const third = await signedIn(await somebody('Ivy S.', 'Ivy Stone'))
      expect(why(await settle(third, { username: 'ivy-stone', preferredName: null, showsLegalName: true }))).toBe('UsernameTaken')
      expect((await read(third)).status.username).toBe('ivy-s')
      const fourth = await signedIn(await somebody('Ivy S.', 'Ivy Stoneman'))
      expect(why(await settle(fourth, { username: 'ivy-stoneman', preferredName: null }))).toBe('ShowsLegalName')
      expect((await settle(fourth, { username: 'ivy-stoneman', preferredName: null, showsLegalName: true })).body).toMatchObject({ spec: { preferredName: null }, status: { username: 'ivy-stoneman' } })
    })

    it('says whether a name is taken twenty times an hour, and saves whatever they save', async () => {
      await somebody('Prue Taken')
      const prue = await signedIn(await somebody('Prue V.', 'Prue Vane'))
      const attempt = (name: string, username: string) => settle(prue, { preferredName: name, username })
      const tries = async () => Number((await rows('select username_tries from id_accounts where id = $1', [prue.id]))[0].username_tries)
      // One that is free, or is refused for anything else, is no try.
      expect((await attempt('Prue Va.', 'prue-va')).code).toBe(200)
      expect((await attempt('P. V.', 'p-v')).code).toBe(422)
      expect(why(await settle(prue, { preferredName: null, username: 'prue-vane' }))).toBe('ShowsLegalName')
      expect(await tries()).toBe(0)
      for (let at = 1; at < MOST_TRIES; at += 1) expect(why(await attempt(at % 2 ? 'Prue Taken' : 'Roll', at % 2 ? 'prue-taken' : 'roll'))).toBe('UsernameTaken')
      expect(await tries()).toBe(MOST_TRIES - 1)
      // Many at once are as many: one of these is the twentieth.
      const many = await Promise.all(Array.from({ length: 4 }, () => attempt('Prue Taken', 'prue-taken')))
      expect(many.map(why).sort()).toEqual(['TooManyTries', 'TooManyTries', 'TooManyTries', 'UsernameTaken'])
      const refused = await attempt('Prue Free', 'prue-free')
      expect([refused.code, why(refused)]).toEqual([429, 'TooManyTries'])
      expect(refused.body.details!.retryAfterSeconds).toBeGreaterThan(3500)
      expect(refused.body.details!.retryAfterSeconds).toBeLessThanOrEqual(3600)
      expect((await read(prue)).spec.preferredName).toBe('Prue Va.')

      // A save goes through all the same, with whatever name, and does not say whether that is free.
      for (const name of ['Prue Taken', 'Prue Free']) {
        const saved = await call(prue, 'patchAccount', { name: 'me', body: { spec: { preferredName: name, phoneNumber: '+1 555 010 0000' } } })
        expect([saved.code, saved.body.spec.preferredName]).toEqual([200, name])
        expect(saved.body.status).toMatchObject({ username: null, usernameHeld: { reason: 'TooManyTries', username: name.toLowerCase().replace(' ', '-'), retryAfterTimestamp: expect.any(String) } })
      }
      expect(await rows(`select * from id_usernames where username = 'prue-free'`)).toEqual([])
      expect((await ask(prue)).code).toBe(409)
      // The ones they had are theirs, whatever they tried.
      expect((await attempt('Prue V.', 'prue-v')).body.status.username).toBe('prue-v')
      expect((await call(prue, 'patchAccount', { name: 'me', body: { spec: { preferredName: 'Prue Free' } } })).body.status.usernameHeld?.reason).toBe('TooManyTries')

      // Once the hour is over they have it as they are next here, and can try again.
      await rows(`update id_accounts set username_tries_since = now() - interval '61 minutes' where id = $1`, [prue.id])
      expect((await read(prue)).status).toMatchObject({ username: 'prue-free', usernameHeld: null })
      expect(why(await attempt('Prue Taken', 'prue-taken'))).toBe('UsernameTaken')
      expect(await tries()).toBe(1)
      // A name that is saved and turns out to be taken is one as well: the answer says so.
      expect((await call(prue, 'patchAccount', { name: 'me', body: { spec: { preferredName: 'Prue Taken' } } })).body.status.usernameHeld).toEqual({ reason: 'Taken', username: 'prue-taken' })
      expect(await tries()).toBe(2)
    })

    it('leaves it as it is while the preferred name is locked', async () => {
      const lou = await signedIn(await somebody('Lou B.'))
      await rows(`insert into id_detail_locks (tenant, id, account_id, detail, locked_by) values ($1, gen_random_uuid(), $2, 'preferred_name', 'somebody')`, [tenant, lou.id])
      for (const tried of [await settle(lou, { preferredName: 'Lou Else', username: 'lou-else' }), await settle(lou, { preferredName: null, username: 'nobody-knows', showsLegalName: true }), await call(lou, 'patchAccount', { name: 'me', body: { spec: { preferredName: 'Lou Else' } } })]) {
        expect([tried.code, why(tried)]).toEqual([409, 'DetailLocked'])
      }
      expect((await read(lou)).status.username).toBe('lou-b')
    })

    it('has whoever checks names give one, where the one of their name is taken', async () => {
      await somebody('Kim Dale')
      const kim = await signedIn(await somebody('Kim Dale', 'Kim Secretia Dalerymple'))
      const olu = await signedIn(await somebody('Olu Checks'), ['officers'])
      const ann = await signedIn(await somebody('Ann Checks'), ['officers'])
      const guest = await signedIn(await somebody('Gus Guest'), ['Greeter'])
      const asked = await ask(kim)
      expect(asked.body).toMatchObject({ spec: { detail: 'Username', change: null }, status: { phase: 'Waiting' } })
      const { name } = asked.body.metadata
      // Asked twice, it is asked once.
      expect((await ask(kim)).body.metadata.name).toBe(name)
      expect((await call(kim, 'createDetailRequest', { body: { spec: { detail: 'Username', change: { name: 'anything' } } } })).code).toBe(422)

      const listed = (await call(olu, 'listDetailReviews')).body.items.find(({ metadata }) => metadata.name === name)!
      expect(listed.spec).toEqual({ detail: 'Username', person: 'Kim Dale', asks: 'Check' })
      const seen = (await open(olu, name)).body
      expect(seen.spec).toEqual({ detail: 'Username', person: 'Kim Dale', asks: 'Check', value: { name: 'kim-dale' }, change: null })
      expect(seen.status).toMatchObject({ phase: 'Waiting', verified: false, may: { correct: false, lock: false, unlock: false } })
      expect(JSON.stringify(seen)).not.toMatch(/Secretia|example\.com/)
      expect(JSON.stringify(seen)).not.toContain(kim.id)
      // Not for whoever may not, nor for whose it is.
      expect([(await open(guest, name)).code, (await answer(guest, name, { outcome: 'Given', username: 'kim-d' }, seen)).code]).toEqual([404, 404])
      roles.set(kim.id, ['officers'])
      expect([(await open(kim, name)).code, (await answer(kim, name, { outcome: 'Given', username: 'kim-d' }, seen)).code]).toEqual([403, 403])
      roles.delete(kim.id)

      // By the same rules as one that is made.
      for (const username of ['kim-dale2', 'kim2', '7', 'kim-李', '...', '😀']) expect((await answer(olu, name, { outcome: 'Given', username }, seen)).code, username).toBe(422)
      for (const username of ['kim-dale', 'Kim Dale', 'roll', 'olu-checks']) expect(why(await answer(olu, name, { outcome: 'Given', username }, seen)), username).toBe('UsernameTaken')
      for (const spec of [{ outcome: 'Right', method: 'InUse' }, { outcome: 'Wrong', method: 'InUse', correction: { name: 'Kim' } }]) expect((await answer(olu, name, spec, seen)).code).toBe(422)
      expect((await call(olu, 'createDetailLock', { name, body: { metadata: { resourceVersion: seen.metadata.resourceVersion } } })).code).not.toBe(200)
      expect((await read(kim)).status.username).toBeNull()

      // Two at once: the first is the answer, and the same from the same person is that again.
      const given = { outcome: 'Given', username: 'Kim J. Dale' }
      const done = await answer(olu, name, given, seen)
      expect(done.body).toMatchObject({ spec: { value: null }, status: { phase: 'Given', decision: { outcome: 'Given', by: 'Olu Checks', reason: null } } })
      expect((await answer(olu, name, given, seen)).code).toBe(200)
      for (const [who, spec] of [[ann, { outcome: 'Given', username: 'kim-other' }], [ann, given], [olu, { outcome: 'Given', username: 'kim-other' }], [ann, { outcome: 'TurnedDown', reason: 'No.' }]] as const) {
        expect(why(await answer(who, name, spec, seen))).toBe('RequestDecided')
      }
      expect((await read(kim)).status).toMatchObject({ username: 'kim-j-dale', usernameHeld: null })
      expect(accountClaims(await now(kim.id)).preferred_username).toBe('kim-j-dale')
      // She is told that, and not what it is; and reads who did it.
      const sent = await messages(kim.email)
      expect(sent.map(({ subject }) => subject)).toEqual(['Your FairGarden account: Username'])
      expect(sent[0].text).toContain('A username was found for you. See it in your account.')
      expect(JSON.stringify(sent)).not.toMatch(/kim|Dale|Olu/i)
      expect((await call(kim, 'listDetailEvents')).body.items.map(({ spec }) => spec)).toEqual([{ detail: 'Username', act: 'Given', by: 'Olu Checks', reason: null, otherMethod: null }])

      // It is for the name she goes by: another has its own, and with this one again it is back.
      await call(kim, 'patchAccount', { name: 'me', body: { spec: { preferredName: 'Kimmy Dale' } } })
      expect((await read(kim)).status.username).toBe('kimmy-dale')
      expect((await call(kim, 'listDetailRequests')).body.items).toEqual([])
      await call(kim, 'patchAccount', { name: 'me', body: { spec: { preferredName: 'Kim Dale' } } })
      expect((await read(kim)).status.username).toBe('kim-j-dale')
      // For this case alone: who has one can't ask for another.
      expect((await ask(kim)).code).toBe(409)
    })

    it('gives none, and says that this is why, while nobody can tell which were somebody’s', async () => {
      await somebody('Wyn Dale')
      const wyn = await signedIn(await somebody('Wyn Dale', 'Wyn Secretia'))
      const olu = await signedIn(await somebody('Olu Tries'), ['officers'])
      const { name } = (await ask(wyn)).body.metadata
      const [{ sealed }] = await rows('select sealed from id_username_keys where tenant = $1', [tenant])
      await rows(`update id_username_keys set sealed = 'broken' where tenant = $1`, [tenant])
      const logged = vi.spyOn(console, 'error').mockImplementation(() => {})
      const given = { outcome: 'Given', username: 'wyn-given' }
      try {
        const refused = await answer(olu, name, given)
        expect([refused.code, why(refused)]).toEqual([503, 'UsernameUnavailable'])
        expect(logged).toHaveBeenCalled()
        expect(JSON.stringify([refused.body, logged.mock.calls.flat().map(String)])).not.toMatch(/wyn|dale|secretia/i)
      } finally {
        await rows('update id_username_keys set sealed = $2 where tenant = $1', [tenant, sealed])
        logged.mockRestore()
      }
      // It waits as it did, for them to try again.
      expect((await open(olu, name)).body.status.phase).toBe('Waiting')
      expect((await answer(olu, name, given)).code).toBe(200)
      expect((await read(wyn)).status.username).toBe('wyn-given')
    })

    it('leaves one that shows more of their legal name to them', async () => {
      await somebody('Sol R.')
      const sol = await signedIn(await somebody('Sol R.', 'Sol Rivera'))
      const olu = await signedIn(await somebody('Olu Gives'), ['officers'])
      const { name } = (await ask(sol)).body.metadata
      expect((await answer(olu, name, { outcome: 'Given', username: 'sol-rivera' })).code).toBe(200)
      expect((await read(sol)).status).toMatchObject({ username: null, usernameHeld: { reason: 'LegalName', username: 'sol-rivera' } })
      expect(accountClaims(await now(sol.id))).not.toHaveProperty('preferred_username')
      // They would rather not: they ask again, and get another.
      const again = (await ask(sol)).body.metadata.name
      expect(again).not.toBe(name)
      expect((await answer(olu, again, { outcome: 'Given', username: 'sol-r-garden' })).code).toBe(200)
      expect((await read(sol)).status.username).toBe('sol-r-garden')

      const ray = await signedIn(await somebody('Sol R.', 'Sol Ramos'))
      await answer(olu, (await ask(ray)).body.metadata.name, { outcome: 'Given', username: 'sol-ramos' })
      expect(why(await settle(ray, { username: 'sol-ramos' }))).toBe('ShowsLegalName')
      expect((await settle(ray, { username: 'sol-ramos', showsLegalName: true })).body.status.username).toBe('sol-ramos')
    })

    it('follows what they do while it waits, and turns down with a reason', async () => {
      await somebody('Tess N.')
      const tess = await signedIn(await somebody('Tess N.'))
      const olu = await signedIn(await somebody('Olu Waits'), ['officers'])
      const { name } = (await ask(tess)).body.metadata
      const seen = (await open(olu, name)).body
      // Another name that is taken too: what they looked at is not what is asked.
      await somebody('Tessa N.')
      await call(tess, 'patchAccount', { name: 'me', body: { spec: { preferredName: 'Tessa N.' } } })
      expect(why(await answer(olu, name, { outcome: 'Given', username: 'tess-nn' }, seen))).toBe('DetailChanged')
      expect((await open(olu, name)).body.spec).toMatchObject({ person: 'Tessa N.', value: { name: 'tessa-n' } })
      const down = await answer(olu, name, { outcome: 'TurnedDown', reason: 'Come and see us.' })
      expect(down.body.status).toMatchObject({ phase: 'TurnedDown', decision: { reason: 'Come and see us.' } })
      expect((await messages(tess.email))[0].text).toContain('No username yet. The reason is in your account.')
      expect((await call(tess, 'listDetailRequests')).body.items).toMatchObject([{ status: { phase: 'TurnedDown' } }])
      // Asked again, and then settled by them: nothing waits any more.
      const later = (await ask(tess)).body.metadata.name
      const opened = (await open(olu, later)).body
      await settle(tess, { preferredName: 'Tess Nye', username: 'tess-nye' })
      expect([(await open(olu, later)).code, (await answer(olu, later, { outcome: 'Given', username: 'tess-x' }, opened)).code]).toEqual([404, 404])
      expect((await read(tess)).status.username).toBe('tess-nye')

      // Taken back, and gone with the account.
      await somebody('Tom N.')
      const tom = await signedIn(await somebody('Tom N.'))
      const toms = (await ask(tom)).body.metadata.name
      expect((await call(tom, 'deleteDetailRequest', { name: toms })).code).toBe(200)
      const last = (await ask(tom)).body.metadata.name
      const before = (await open(olu, last)).body
      await rows('delete from id_accounts where id = $1', [tom.id])
      expect((await answer(olu, last, { outcome: 'Given', username: 'tom-nn' }, before)).code).toBe(404)
      expect(standingOf(await somebody('Tom NN'))).toEqual({ username: 'tom-nn' })
    })

    it('keeps who is on their way in out of nothing', async () => {
      const one = await signedIn(await somebody('Wes O.', 'Wes Orr'))
      await rows('delete from id_accounts where id <> $1 and preferred_name = $2', [one.id, 'Wes O.'])
      const two = await somebody('Wes O.', 'Wes Oak')
      expect(standingOf(two)).toMatchObject({ why: 'Taken' })
      const { previewOwnScope } = await import('@fairgarden/id/lib/server/scopes')
      expect(previewOwnScope('profile', two)).not.toContain('wes-o')
      expect(previewOwnScope('profile', await now(one.id))).toEqual(expect.arrayContaining(['Wes O.', 'wes-o']))
    })
  })
})
