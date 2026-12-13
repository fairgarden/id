import { afterEach, describe, expect, it, vi } from 'vitest'
import { db } from '@fairgarden/id/lib/server/db'
import { seal, unseal, type SealingSecrets } from '@fairgarden/id/lib/server/sealing'
import { useDatabase } from './helpers/database'
import { OTHER_SITE, SITE } from './helpers/site'

/** A, B and C as a deployment has them with the pointer at one: the one before, the one in use, the next. */
const at = (current: string, { before, next }: { before?: string; next?: string } = {}): SealingSecrets => ({
  current,
  retired: before ? [before] : [],
  upcoming: next ? [next] : [],
})

describe('a secret sealed in the database', () => {
  it('opens with the secret it was sealed with, for what and whom it was sealed', async () => {
    const sealed = await seal(at('one'), 'sig', 'a.test', 'the key')
    expect(sealed).not.toContain('the key')
    expect(await unseal(at('one'), 'sig', 'a.test', sealed)).toBe('the key')
    expect(await unseal(at('another'), 'sig', 'a.test', sealed)).toBeUndefined()
    await expect(unseal(at('one'), 'sig', 'b.test', sealed)).rejects.toThrow()
    await expect(unseal(at('one'), 'cookie', 'a.test', sealed)).rejects.toThrow()
  })

  it('is sealed with the one in use alone, and opened with those either side of it too', async () => {
    const sealed = await seal(at('b', { before: 'a', next: 'c' }), 'sig', 'a.test', 'the key')
    expect(await unseal(at('b'), 'sig', 'a.test', sealed)).toBe('the key')
    for (const other of ['a', 'c']) expect(await unseal(at(other), 'sig', 'a.test', sealed)).toBeUndefined()

    // Ahead by a rotation, and behind by one.
    expect(await unseal(at('c', { before: 'b', next: 'd' }), 'sig', 'a.test', sealed)).toBe('the key')
    expect(await unseal(at('a', { next: 'b' }), 'sig', 'a.test', sealed)).toBe('the key')
  })
})

describe("a site's keys", () => {
  const database = useDatabase()
  afterEach(() => vi.unstubAllEnvs())

  /** A deployment's own copy of everything, with the slots as they were when it was made. */
  const deployment = async (pointer: string, slots: Record<string, string>) => {
    vi.resetModules()
    vi.stubEnv('FG_ID_SECRET', '')
    vi.stubEnv('FG_ID_ROTATION', pointer)
    for (const slot of ['A', 'B', 'C']) vi.stubEnv(`FG_ID_SECRET_${slot}`, slots[slot] ?? '')
    const keys = await import('@fairgarden/id/lib/server/keys')
    const { getConfig } = await import('@fairgarden/id/lib/server/config')
    const { secretId } = await import('@fairgarden/id/lib/server/sealing')
    // Read now: the next one changes the environment.
    getConfig()
    return {
      load: async (site = SITE) => keys.loadKeys(await db(), site),
      reseal: async (limit?: number) => keys.resealKeys(await db(), limit),
      unreadable: async () => keys.countUnreadableKeys(await db()),
      replace: async (what: Parameters<typeof keys.replaceKeys>[1]) => keys.replaceKeys(await db(), what),
      secretId,
    }
  }
  const rows = async () => (await database.pool.query('select * from id_sealed_keys order by tenant, kid')).rows
  const sealedWith = async () => [...new Set((await rows()).map((row) => row.sealed_with))]

  it('are nowhere in the database as they are', async () => {
    const { load } = await deployment('B', { B: 'one', C: 'two' })
    const keys = await load()
    const kept = JSON.stringify(await rows())
    for (const key of [...keys.jwks.keys, ...keys.clientKeys]) expect(kept).not.toContain(key.d)
    for (const secret of keys.cookieKeys) expect(kept).not.toContain(secret)
  })

  it('stay the same through every rotation, with no tenant left behind', async () => {
    // A site nobody visits again in the whole of this.
    const first = await deployment('B', { B: 'one', C: 'two' })
    const idle = await first.load(OTHER_SITE)
    const keys = await first.load()
    expect(await sealedWith()).toEqual([first.secretId('one')])

    // Each month: on to the next, and one more handed out where the one before last was.
    const months: Array<[string, Record<string, string>]> = [
      ['C', { A: 'three', B: 'one', C: 'two' }],
      ['A', { A: 'three', B: 'four', C: 'two' }],
      ['B', { A: 'three', B: 'four', C: 'five' }],
    ]
    for (const [pointer, slots] of months) {
      const { load, secretId } = await deployment(pointer, slots)
      expect(await load()).toEqual(keys)
      // One site's visit saw to the rest of them.
      expect(await sealedWith()).toEqual([secretId(slots[pointer])])
    }
    const last = await deployment(...months.at(-1)!)
    expect(await last.load(OTHER_SITE)).toEqual(idle)
  })

  it('are read by replicas on both sides of a rollout, neither undoing what the other seals', async () => {
    const behind = await deployment('B', { A: 'three', B: 'four', C: 'five' })
    const ahead = await deployment('C', { A: 'six', B: 'four', C: 'five' })
    const keys = await behind.load()
    expect(await ahead.load()).toEqual(keys)
    const moved = await rows()
    expect(await sealedWith()).toEqual([ahead.secretId('five')])
    // Still serving, for hours perhaps: it reads them, and leaves them as they are.
    expect(await behind.load()).toEqual(keys)
    expect(await behind.reseal()).toBe(0)
    expect(await rows()).toEqual(moved)
    // A site first visited through the one behind is sealed with what that uses, until the other comes by.
    const found = await behind.load({ ...SITE, tenant: 'new.test' })
    expect(await sealedWith()).toHaveLength(2)
    expect(await ahead.load({ ...SITE, tenant: 'new.test' })).toEqual(found)
    expect(await sealedWith()).toEqual([ahead.secretId('five')])
  })

  it('are sealed again a few at a time, and one that cannot be opened holds up none of the others', async () => {
    const { reseal, secretId } = await deployment('A', { A: 'six', B: 'seven', C: 'five' })
    const [broken, ...others] = await rows()
    await database.pool.query(`update id_sealed_keys set sealed = $1 where tenant = $2 and kid = $3`, [others.at(-1).sealed, broken.tenant, broken.kid])
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    let done = 0
    for (let batch = await reseal(4); batch > 0; batch = await reseal(4)) {
      expect(batch).toBeLessThanOrEqual(4)
      done += batch
    }
    warn.mockRestore()
    expect(done).toBe(others.length)
    expect((await rows()).filter((row) => row.sealed_with !== secretId('six')).map((row) => row.kid)).toEqual([broken.kid])
    await database.pool.query('delete from id_sealed_keys where kid = $1', [broken.kid])
  })

  it('that a deployment cannot read are another’s, which it leaves alone', async () => {
    const before = await rows()
    const { load, unreadable } = await deployment('B', { B: 'unrelated' })
    expect(await unreadable()).toBe(before.length)
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const others = await load()
    expect(warn).toHaveBeenCalledOnce()
    warn.mockRestore()
    expect(before.map((row) => row.kid)).not.toContain(others.jwks.keys[0].kid)
    // Its own beside them, and every one of theirs still there.
    expect(await rows()).toEqual(expect.arrayContaining(before))
  })

  it('are replaced by whoever has the database, with none of its secrets', async () => {
    const service = await deployment('A', { A: 'six', B: 'seven', C: 'five' })
    const leaked = await service.load()
    const { replace } = await deployment('B', { B: 'development' })
    expect(await replace({ tenant: SITE.tenant, retire: true })).not.toEqual([])
    // Made by the service, with the secret it has.
    const fresh = await service.load()
    expect(fresh.jwks.keys.map((key) => key.kid)).not.toContain(leaked.jwks.keys[0].kid)
    expect((await rows()).filter((row) => row.tenant === SITE.tenant).map((row) => row.sealed_with)).toEqual(
      Array(3).fill(service.secretId('six'))
    )
  })

  it('are not made without a secret to seal them with', async () => {
    const { load } = await deployment('', {})
    await expect(load()).rejects.toThrow(/Set FG_ID_SECRET/)
  })
})
