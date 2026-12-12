import { describe, expect, it, vi } from 'vitest'
import { PostgresAdapter, findGrantId, listGrants, revokeGrant } from '@fairgarden/id/lib/server/adapter'
import { hashSecret, rotateClientSecret, saveClient, servicesFor } from '@fairgarden/id/lib/server/clients'
import { db } from '@fairgarden/id/lib/server/db'
import { siteProvider } from '@fairgarden/id/lib/server/provider'
import { tenants } from '@fairgarden/id/lib/server/schema'
import { forgetTenants, requireSite, TenantNotFound } from '@fairgarden/id/lib/server/site'
import { useDatabase } from './helpers/database'
import { OTHER_SITE, SITE } from './helpers/site'

/**
 * One deployment, many sites: whatever one tenant keeps, another must never
 * read, change or be signed in with.
 */
describe('tenants', () => {
  useDatabase()

  it("keep their own OIDC rows: one tenant's provider never finds another's", async () => {
    const mine = new PostgresAdapter(SITE.tenant, 'Grant')
    const theirs = new PostgresAdapter(OTHER_SITE.tenant, 'Grant')
    await mine.upsert('grant-1', { accountId: 'a', clientId: 'members', iat: 1 } as never, 3600)
    expect(await mine.find('grant-1')).toMatchObject({ accountId: 'a' })
    expect(await theirs.find('grant-1')).toBeUndefined()

    // The same ID on the other site is another row, and leaves this one alone.
    await theirs.upsert('grant-1', { accountId: 'b', clientId: 'members', iat: 2 } as never, 3600)
    expect(await mine.find('grant-1')).toMatchObject({ accountId: 'a' })
    await theirs.destroy('grant-1')
    expect(await mine.find('grant-1')).toMatchObject({ accountId: 'a' })

    expect(await findGrantId(SITE.tenant, 'a', 'members')).toBe('grant-1')
    expect(await findGrantId(OTHER_SITE.tenant, 'a', 'members')).toBeUndefined()
    expect(await listGrants(OTHER_SITE.tenant, 'a')).toEqual([])
    await revokeGrant(OTHER_SITE.tenant, 'grant-1')
    expect(await mine.find('grant-1')).toBeDefined()
    await revokeGrant(SITE.tenant, 'grant-1')
    expect(await mine.find('grant-1')).toBeUndefined()
  })

  it('enrol services for one tenant alone, keeping only a digest of the secret', async () => {
    await saveClient(await db(), SITE.tenant, {
      id: 'events',
      url: 'https://events.one.test',
      claims: { tickets: ['tickets'] },
      secret: 'first',
    })
    const here = await servicesFor(SITE)
    expect(here.find((service) => service.id === 'events')).toMatchObject({
      redirectUris: ['https://events.one.test/auth/callback'],
      claimsEndpoint: 'https://events.one.test/api/v1alpha1/claimsreviews',
      secret: undefined,
      secretHashes: [hashSecret('first')],
    })
    expect((await servicesFor(OTHER_SITE)).map((service) => service.id)).not.toContain('events')

    // A new secret, and the one before it until the next.
    const second = await rotateClientSecret(await db(), SITE.tenant, 'events')
    expect((await servicesFor(SITE)).find((service) => service.id === 'events')?.secretHashes).toEqual([
      hashSecret(second!),
      hashSecret('first'),
    ])
    expect(await rotateClientSecret(await db(), OTHER_SITE.tenant, 'events')).toBeUndefined()
  })

  it('refuse a service that would supply a scope this one answers, or another already does', async () => {
    await expect(
      saveClient(await db(), SITE.tenant, { id: 'greedy', url: 'https://g.test', claims: { email: ['email'] } })
    ).rejects.toThrow(/answers for itself/)
    await expect(
      saveClient(await db(), SITE.tenant, { id: 'rival', url: 'https://r.test', claims: { tickets: ['seat'] } })
    ).rejects.toThrow(/More than one service/)
  })

  it('get a provider each, signing with keys of their own, that signs in only their own services', async () => {
    const mine = await siteProvider(SITE)
    const theirs = await siteProvider(OTHER_SITE)
    expect(mine.provider).not.toBe(theirs.provider)
    expect(mine.provider.issuer).toBe(SITE.issuer)
    expect(await mine.provider.Client.find('events')).toBeDefined()
    expect(await theirs.provider.Client.find('events')).toBeUndefined()

    // Its digest is the secret's stand-in: the secret itself signs in.
    const events = (await mine.provider.Client.find('events'))!
    expect(await events.compareClientSecret('first')).toBe(true)
    expect(await events.compareClientSecret('wrong')).toBe(false)
  })

  it('are called by a new translation as soon as their services are looked at again', async () => {
    const site = { ...SITE, issuer: 'http://localhost:3010/renamed', names: {} }
    const before = await siteProvider(site)
    vi.useFakeTimers({ now: Date.now() + 2 * 60_000, toFake: ['Date'] })
    try {
      expect((await siteProvider(site)).provider).toBe(before.provider)
      vi.setSystemTime(Date.now() + 2 * 60_000)
      expect((await siteProvider({ ...site, names: { es: 'Jardín' } })).provider).not.toBe(before.provider)
    } finally {
      vi.useRealTimers()
    }
  })

  it('are served only once added, when the deployment serves many', async () => {
    forgetTenants()
    const headers = new Headers({ host: 'added.test', 'x-forwarded-proto': 'https' })
    await expect(requireSite('host~added.test', headers)).rejects.toBeInstanceOf(TenantNotFound)
    await (await db()).insert(tenants).values({ tenant: 'added.test', name: 'Added' })
    forgetTenants()
    expect(await requireSite('host~added.test', headers)).toMatchObject({
      tenant: 'added.test',
      issuer: 'https://added.test',
      name: 'Added',
    })
    // The preview of it too, under its hostname.
    expect(
      await requireSite('path~added.test', new Headers({ host: 'localhost:3010', 'x-forwarded-proto': 'http' }))
    ).toMatchObject({ issuer: 'http://localhost:3010/added.test', basePath: '/added.test' })
    await expect(requireSite('added.test', headers)).rejects.toBeInstanceOf(TenantNotFound)
  })
})
