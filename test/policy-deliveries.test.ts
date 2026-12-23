import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { siteFor } from '@fairgarden/id/lib/server/site'
import { drizzleDeliveries } from '@fairgarden/policy/drizzle'
import { useDatabase } from './helpers/database'

/** Taking the organization's policy from procedure: only from there, only for this site, and kept in the database. */
describe('policy deliveries', () => {
  useDatabase()

  let on: typeof import('@fairgarden/id/lib/server/policy-deliveries')
  beforeAll(async () => {
    vi.stubEnv('FG_ID_PROCEDURE_URL', 'https://procedures.{tenant}/')
    on = await import('@fairgarden/id/lib/server/policy-deliveries')
  })
  afterAll(() => {
    vi.unstubAllEnvs()
  })

  const siteAt = (tenant: string) => siteFor(tenant, { base: `https://id.${tenant}`, name: 'FairGarden' })

  it('come from procedure, as each site is told it is, or as it is mounted', () => {
    const site = siteAt('one.test')
    expect(on.receivingAt(site)).toEqual({ tenant: 'one.test', audience: site.issuer, issuer: 'https://procedures.one.test' })
    vi.stubEnv('FG_ID_PROCEDURE_URL', '')
    vi.stubEnv('MONOLITH_APPS', '{}')
    expect(on.receivingAt(site).issuer).toBeUndefined()
    vi.stubEnv('MONOLITH_APPS', JSON.stringify({ '@fairgarden/procedure': { mount: '/procedures', tenant: true } }))
    expect(on.receivingAt(site).issuer).toMatch(/\/procedures$/)
    vi.stubEnv('FG_ID_PROCEDURE_URL', 'https://procedures.{tenant}/')
  })

  it('are taken from nobody else', async () => {
    const asking = (headers: Record<string, string> = {}) =>
      new Request('https://id.one.test/api/v1alpha1/policydeliveries', { method: 'POST', body: '{}', headers })
    expect((await on.takeDelivery(siteAt('one.test'), asking())).status).toBe(401)
    expect((await on.takeDelivery(siteAt('one.test'), asking({ authorization: 'Bearer nothing' }))).status).toBe(401)
  })

  it('are kept by site, and never give way to anything older', async () => {
    const [{ db }, { deliveredPolicies }] = await Promise.all([import('@fairgarden/id/lib/server/db'), import('@fairgarden/id/lib/server/schema')])
    const store = drizzleDeliveries(db, deliveredPolicies)
    const second = {
      tenant: 'one.test',
      base: 'a',
      version: 2,
      adoptedAt: new Date('2026-12-02'),
      revision: 'a2',
      minified: new Uint8Array([0, 254, 255]),
      whole: new Uint8Array(50_000).fill(7),
    }
    await store.keep(second)
    await store.keep({ ...second, version: 1, adoptedAt: new Date('2026-12-01'), revision: 'a1' })
    const kept = await store.find('one.test', 'a')
    expect(kept).toMatchObject({ version: 2, revision: 'a2' })
    expect(new Uint8Array(kept!.whole!)).toEqual(second.whole)
    expect(await store.peek('two.test', 'a')).toBeUndefined()
    expect(await store.last('one.test')).toMatchObject({ base: 'a', version: 2 })
  })
})
