import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { db } from '@fairgarden/id/lib/server/db'
import { describeKeys, loadKeys, replaceKeys } from '@fairgarden/id/lib/server/keys'
import { useDatabase } from './helpers/database'
import { OTHER_SITE, SITE } from './helpers/site'

const DAY = 24 * 60 * 60 * 1000
const kids = (set: Awaited<ReturnType<typeof loadKeys>>) => set.jwks.keys.map((key) => key.kid)

describe('keys kept in the database', () => {
  const database = useDatabase()
  afterEach(() => {
    vi.useRealTimers()
  })

  it('creates a signing key and a cookie secret on first use, then keeps them', async () => {
    const first = await loadKeys(await db(), SITE)
    expect(first.jwks.keys).toHaveLength(1)
    expect(first.jwks.keys[0]).toMatchObject({ kty: 'EC', crv: 'P-256', alg: 'ES256', use: 'sig' })
    expect(first.jwks.keys[0].d).toBeTruthy()
    expect(first.cookieKeys).toHaveLength(1)
    expect(await loadKeys(await db(), SITE)).toEqual(first)
  })

  it('publishes the next key a day before signing with it, and keeps three', async () => {
    const start = Date.now()
    const initial = kids(await loadKeys(await db(), SITE))
    vi.useFakeTimers({ toFake: ['Date'] })

    vi.setSystemTime(start + 31 * DAY)
    const rotated = kids(await loadKeys(await db(), SITE))
    expect(rotated).toHaveLength(2)
    // Published, but the old key still signs.
    expect(rotated[0]).toBe(initial[0])

    vi.setSystemTime(start + 32 * DAY + 60_000)
    const signing = kids(await loadKeys(await db(), SITE))
    expect(signing[0]).not.toBe(initial[0])
    expect(signing).toContain(initial[0])

    vi.setSystemTime(start + 70 * DAY)
    await loadKeys(await db(), SITE)
    vi.setSystemTime(start + 110 * DAY)
    const later = kids(await loadKeys(await db(), SITE))
    expect(later).toHaveLength(3)
    expect(later).not.toContain(initial[0])
  })

  it('keeps every tenant its own keys, and rotating one leaves the others alone', async () => {
    vi.useRealTimers()
    const mine = kids(await loadKeys(await db(), SITE))
    const theirs = kids(await loadKeys(await db(), OTHER_SITE))
    expect(theirs).toHaveLength(1)
    expect(theirs.some((kid) => mine.includes(kid))).toBe(false)
    await replaceKeys(await db(), { tenant: SITE.tenant, retire: true })
    expect(kids(await loadKeys(await db(), OTHER_SITE))).toEqual(theirs)
    expect((await describeKeys(await db(), OTHER_SITE.tenant)).map((key) => key.kid)).not.toContain(mine[0])
  })

  describe('keys replaced before their time', () => {
    beforeEach(async () => {
      vi.useRealTimers()
      await database.pool.query('delete from id_sealed_keys')
    })

    /** Every key a site has, whatever it is for. */
    const everyKey = async (site = SITE) => {
      const { jwks, clientKeys, cookieKeys } = await loadKeys(await db(), site)
      return { sig: jwks.keys.map(({ kid }) => kid), client: clientKeys.map(({ kid }) => kid), cookie: cookieKeys }
    }

    it('replaces every kind before its time when asked, as it would have anyway', async () => {
      const before = await everyKey()
      const asked = await replaceKeys(await db(), { tenant: SITE.tenant })
      expect(new Set(asked.map(({ use }) => use))).toEqual(new Set(['sig', 'cookie', 'client']))
      expect((await describeKeys(await db(), SITE.tenant)).filter((key) => key.due)).toHaveLength(3)

      const published = await everyKey()
      for (const use of ['sig', 'cookie', 'client'] as const) {
        // The next is there to be found, and what was in use still is, so nobody is signed out.
        expect(published[use][0]).toBe(before[use][0])
        expect(published[use].filter((key) => !before[use].includes(key))).toHaveLength(1)
      }
      // Asked once, done once.
      expect(await everyKey()).toEqual(published)
      expect((await describeKeys(await db(), SITE.tenant)).filter((key) => key.due)).toEqual([])

      vi.useFakeTimers({ toFake: ['Date'] })
      vi.setSystemTime(Date.now() + DAY + 60_000)
      const taken = await everyKey()
      for (const use of ['sig', 'cookie', 'client'] as const) {
        expect(before[use]).not.toContain(taken[use][0])
        expect(taken[use]).toContain(before[use][0])
      }
    })

    it('never does away with the one in use, however often it is asked within the day', async () => {
      const before = await everyKey()
      for (let times = 0; times < 5; times += 1) {
        await replaceKeys(await db(), { tenant: SITE.tenant })
        const now = await everyKey()
        for (const use of ['sig', 'cookie', 'client'] as const) {
          expect(now[use][0], `${use}, asked ${times + 1} times`).toBe(before[use][0])
          expect(now[use].length).toBeLessThanOrEqual(3)
        }
      }
      // A day later the newest takes over, and what the first signed still verifies.
      vi.useFakeTimers({ toFake: ['Date'] })
      vi.setSystemTime(Date.now() + DAY + 60_000)
      const taken = await everyKey()
      for (const use of ['sig', 'cookie', 'client'] as const) {
        expect(taken[use][0]).not.toBe(before[use][0])
        expect(taken[use]).toContain(before[use][0])
      }
    })

    it('drops a key that never signed before one whose cookies are still out there', async () => {
      const first = await everyKey()
      await replaceKeys(await db(), { tenant: SITE.tenant })
      await everyKey()
      // The next has just taken over, and whoever was here yesterday has a cookie the first signed.
      vi.useFakeTimers({ toFake: ['Date'] })
      vi.setSystemTime(Date.now() + DAY + 60_000)
      const second = await everyKey()
      expect(second.cookie[0]).not.toBe(first.cookie[0])
      for (let times = 0; times < 3; times += 1) {
        await replaceKeys(await db(), { tenant: SITE.tenant })
        const now = await everyKey()
        for (const use of ['sig', 'cookie', 'client'] as const) {
          expect(now[use][0]).toBe(second[use][0])
          expect(now[use], `${use}, asked ${times + 1} times`).toContain(first[use][0])
          expect(now[use]).toHaveLength(3)
        }
      }
    })

    it('does away with what the release before would sign with too, which is not even encrypted', async () => {
      await everyKey()
      await database.pool.query(
        `insert into id_keys (tenant, kid, use, material) values ($1, 'old-sig', 'sig', '{}'), ($1, 'old-cookie', 'cookie', '{}'), ($2, 'theirs', 'sig', '{}')`,
        [SITE.tenant, OTHER_SITE.tenant]
      )
      const left = async () => (await database.pool.query('select kid from id_keys order by kid')).rows.map(({ kid }) => kid)
      await replaceKeys(await db(), { tenant: SITE.tenant })
      expect(await left()).toEqual(['old-cookie', 'old-sig', 'theirs'])
      const gone = await replaceKeys(await db(), { tenant: SITE.tenant, uses: ['sig', 'client'], retire: true })
      expect(await left()).toEqual(['old-cookie', 'theirs'])
      expect(gone).toContainEqual({ tenant: SITE.tenant, use: 'sig', kid: 'old-sig' })
      // All there is of a site nobody has visited since: said to be gone, not that there was nothing.
      await database.pool.query('delete from id_sealed_keys')
      expect(await replaceKeys(await db(), { tenant: OTHER_SITE.tenant, retire: true })).toEqual([
        { tenant: OTHER_SITE.tenant, use: 'sig', kid: 'theirs' },
      ])
      await replaceKeys(await db(), { retire: true })
      expect(await left()).toEqual([])
    })

    it('does away with those that may have leaked, only of the kind it is told', async () => {
      const before = await everyKey()
      const gone = await replaceKeys(await db(), { tenant: SITE.tenant, uses: ['sig'], retire: true })
      expect(gone.map(({ kid }) => kid).sort()).toEqual([...before.sig].sort())
      const after = await everyKey()
      expect(after.sig).toHaveLength(1)
      expect(before.sig).not.toContain(after.sig[0])
      expect({ ...after, sig: [] }).toEqual({ ...before, sig: [] })
    })

    it('does so for every tenant, and says when there was nothing to', async () => {
      const here = await everyKey()
      const there = await everyKey(OTHER_SITE)
      const gone = await replaceKeys(await db(), { retire: true })
      expect(new Set(gone.map(({ tenant }) => tenant))).toEqual(new Set([SITE.tenant, OTHER_SITE.tenant]))
      expect(await replaceKeys(await db(), { retire: true })).toEqual([])
      for (const [site, before] of [[SITE, here], [OTHER_SITE, there]] as const) {
        const after = Object.values(await everyKey(site)).flat()
        expect(after).toHaveLength(3)
        for (const key of Object.values(before).flat()) expect(after).not.toContain(key)
      }
    })
  })
})
