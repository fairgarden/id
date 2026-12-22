import { describe, expect, it, vi } from 'vitest'
import { adapterFor, findGrantId, listGrants, revokeGrant } from '@fairgarden/id/lib/server/adapter'
import { proveEmail } from '@fairgarden/id/lib/server/accounts'
import { saveClient, servicesFor } from '@fairgarden/id/lib/server/clients'
import { db } from '@fairgarden/id/lib/server/db'
import { loadKeys } from '@fairgarden/id/lib/server/keys'
import { siteProvider } from '@fairgarden/id/lib/server/provider'
import { forgetTenants, requireSite, saveTenant, TenantNotFound } from '@fairgarden/id/lib/server/site'
import { useDatabase } from './helpers/database'
import { OTHER_SITE, SITE } from './helpers/site'

/**
 * One deployment, many sites: whatever one tenant keeps, another must never
 * read, change or be signed in with.
 */
describe('tenants', () => {
  const database = useDatabase()

  it("keep their own OIDC rows: one tenant's provider never finds another's", async () => {
    const mine = adapterFor(SITE.tenant)('Grant')
    const theirs = adapterFor(OTHER_SITE.tenant)('Grant')
    const a = (await proveEmail(await db(), SITE.tenant, 'a@example.com')).account.id
    const b = (await proveEmail(await db(), OTHER_SITE.tenant, 'a@example.com')).account.id
    await mine.upsert('grant-1', { accountId: a, clientId: 'members' }, 3600)
    expect(await mine.find('grant-1')).toMatchObject({ accountId: a })
    expect(await theirs.find('grant-1')).toBeUndefined()

    // The same ID on the other site is another row, and leaves this one alone.
    await theirs.upsert('grant-1', { accountId: b, clientId: 'members' }, 3600)
    expect(await mine.find('grant-1')).toMatchObject({ accountId: a })
    await theirs.destroy('grant-1')
    expect(await mine.find('grant-1')).toMatchObject({ accountId: a })
    // Nor can one site's grant be to another's account.
    await expect(theirs.upsert('grant-2', { accountId: a, clientId: 'members' }, 3600)).rejects.toThrow()

    expect(await findGrantId(SITE.tenant, a, 'members')).toBe('grant-1')
    expect(await findGrantId(OTHER_SITE.tenant, a, 'members')).toBeUndefined()
    expect(await listGrants(OTHER_SITE.tenant, a)).toEqual([])
    await revokeGrant(OTHER_SITE.tenant, 'grant-1')
    expect(await mine.find('grant-1')).toBeDefined()
    await revokeGrant(SITE.tenant, 'grant-1')
    expect(await mine.find('grant-1')).toBeUndefined()
  })

  it('enrol services for one tenant alone, each with keys of its own there', async () => {
    const events = { id: 'events', url: 'https://events.one.test', claims: { tickets: ['seat', 'tickets'] } }
    await saveClient(await db(), SITE.tenant, { ...events, name: 'Events', names: { es: 'Eventos' } })
    const enrolled = async (site = SITE) => (await servicesFor(site)).find((service) => service.id === 'events')
    expect(await enrolled()).toEqual({
      id: 'events',
      name: 'Events',
      names: { es: 'Eventos' },
      url: 'https://events.one.test',
      jwksUri: 'https://events.one.test/auth/jwks',
      redirectUris: ['https://events.one.test/auth/callback'],
      postLogoutRedirectUris: ['https://events.one.test'],
      claims: { tickets: ['seat', 'tickets'] },
      claimsEndpoint: 'https://events.one.test/api/v1alpha1/claimsreviews',
      requires: [],
    })
    expect(await enrolled(OTHER_SITE)).toBeUndefined()

    // Enrolled again, it is what it is now, with nothing left of before.
    await saveClient(await db(), SITE.tenant, { ...events, jwksUri: 'https://keys.one.test/events' })
    expect(await enrolled()).toMatchObject({ names: {}, jwksUri: 'https://keys.one.test/events' })
  })

  it('refuse a service whose address is not one, and go on without one that was let in before', async () => {
    const save = async (input: Omit<Parameters<typeof saveClient>[2], 'id'>) =>
      saveClient(await db(), SITE.tenant, { id: 'lost', ...input })
    await expect(save({ url: 'lost.one.test' })).rejects.toThrow(/lost .*"lost\.one\.test"/)
    await expect(save({ url: 'https://lost.one.test', jwksUri: 'lost.one.test/keys' })).rejects.toThrow(/"lost\.one\.test\/keys"/)

    // As migration 0007 makes of one enrolled before anything looked.
    await database.pool.query(
      `insert into id_clients (tenant, id, name, url, jwks_uri) values ($1, 'lost', 'Lost', 'lost.one.test', 'lost.one.test/auth/jwks')`,
      [SITE.tenant]
    )
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const site = { ...SITE, issuer: 'http://localhost:3010/lost' }
    const { provider, services } = await siteProvider(site)
    expect(await provider.Client.find('events')).toBeDefined()
    expect(services.map(({ id }) => id)).not.toContain('lost')
    expect(warn).toHaveBeenCalledWith(expect.stringMatching(/lost cannot sign in to one\.test/))
    warn.mockRestore()
    await database.pool.query(`delete from id_clients where id = 'lost'`)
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

    // Each site publishes its own keys, and the account signs in to each with another.
    const kids = async (site: typeof SITE) => {
      const { jwks, clientKeys, cookieKeys } = await loadKeys(await db(), site)
      return [...jwks.keys, ...clientKeys].map(({ kid }) => kid).concat(cookieKeys)
    }
    const here = await kids(SITE)
    expect(new Set(here).size).toBe(3)
    for (const other of await kids(OTHER_SITE)) expect(here).not.toContain(other)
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
    await saveTenant(await db(), 'added.test', { name: 'Added', names: { es: 'Añadido' } })
    forgetTenants()
    expect(await requireSite('host~added.test', headers)).toMatchObject({
      tenant: 'added.test',
      issuer: 'https://added.test',
      name: 'Added',
      names: { es: 'Añadido' },
    })
    // The preview of it too, under its hostname.
    expect(
      await requireSite('path~added.test', new Headers({ host: 'localhost:3010', 'x-forwarded-proto': 'http' }))
    ).toMatchObject({ issuer: 'http://localhost:3010/added.test', basePath: '/added.test' })
    await expect(requireSite('added.test', headers)).rejects.toBeInstanceOf(TenantNotFound)
  })
})
