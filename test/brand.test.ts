import { mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { eq } from 'drizzle-orm'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { GET as file } from '@fairgarden/id/app/[tenant]/brand/[file]/route'
import { serve } from '@fairgarden/id/lib/server/api'
import { readBrand } from '@fairgarden/id/lib/server/api-brand'
import { brandOf, logoFile, saveLogo, serviceLogos } from '@fairgarden/id/lib/server/brand'
import { LogoError, readLogo } from '@fairgarden/id/lib/server/deployment-brand'
import { getConfig } from '@fairgarden/id/lib/server/config'
import { db } from '@fairgarden/id/lib/server/db'
import { tenants } from '@fairgarden/id/lib/server/schema'
import { forgetTenants } from '@fairgarden/id/lib/server/site'
import { useDatabase } from './helpers/database'

const svg = (name: string, box = '0 0 40 40') => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}"><title>${name}</title></svg>`)
const png = (width: number, height: number) => {
  const bytes = Buffer.alloc(32)
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(bytes)
  bytes.writeUInt32BE(width, 16)
  bytes.writeUInt32BE(height, 20)
  return bytes
}
const named = (bytes: Buffer) => readLogo(bytes).image.file

describe('a logo', () => {
  it('is an SVG or a PNG, by what is in it, with its proportions and a name that is its digest', () => {
    expect(readLogo(svg('a', '0 0 120 40'))).toMatchObject({
      type: 'image/svg+xml',
      image: { file: expect.stringMatching(/^[0-9a-f]{32}\.svg$/), width: 120, height: 40 },
    })
    expect(readLogo(Buffer.from('<?xml version="1.0"?>\n<svg width="30px" height="10px"></svg>')).image).toMatchObject({ width: 30, height: 10 })
    expect(readLogo(png(300, 100))).toMatchObject({ type: 'image/png', image: { width: 300, height: 100 } })
    expect(named(svg('a'))).toBe(named(svg('a')))
    expect(named(svg('a'))).not.toBe(named(svg('b')))
  })

  it('is nothing else, nor one without a size, nor a huge one', () => {
    for (const bytes of [Buffer.from('hello'), Buffer.from('<svg></svg>'), Buffer.from([0xff, 0xd8, 0xff, 0xe0]), svg('a', '0 0 0 40')]) {
      expect(() => readLogo(bytes)).toThrow(LogoError)
    }
    expect(() => readLogo(Buffer.concat([svg('a'), Buffer.alloc(600 * 1024)]))).toThrow(/KB at most/)
  })
})

describe('the logos of a site', () => {
  useDatabase()
  const root = mkdtempSync(path.join(tmpdir(), 'fg-id-brand-'))

  beforeAll(async () => {
    // The deployment's own, at the root of a distribution that builds this app, or a monolith of it, in a folder of `apps`.
    for (const [name, bytes] of [
      ['brand/logo.svg', svg('deployment')],
      ['brand/logo-dark.svg', svg('deployment, dark')],
      ['brand/members/logo.svg', svg('deployment, members')],
    ] as const) {
      mkdirSync(path.dirname(path.join(root, name)), { recursive: true })
      writeFileSync(path.join(root, name), bytes)
    }
    vi.spyOn(process, 'cwd').mockReturnValue(path.join(root, 'apps', 'any'))
    await (await db()).insert(tenants).values([{ tenant: 'one.test', name: 'One' }, { tenant: 'two.test' }])
    forgetTenants()
  })
  afterAll(() => {
    vi.restoreAllMocks()
    rmSync(root, { recursive: true, force: true })
  })

  it('are the deployment’s, with a service’s own where it has one', async () => {
    expect(await brandOf('one.test', 'id')).toEqual({
      name: 'One',
      logo: {
        light: { file: named(svg('deployment')), width: 40, height: 40 },
        dark: { file: named(svg('deployment, dark')), width: 40, height: 40 },
      },
    })
    expect((await brandOf('two.test', 'members')).logo?.light.file).toBe(named(svg('deployment, members')))
    // In a list of services, only a service's own tells it from the others.
    const logoOf = await serviceLogos('one.test')
    expect(logoOf('members')?.light.file).toBe(named(svg('deployment, members')))
    expect(logoOf('events')).toBeNull()
  })

  it('are the tenant’s once it has some, and only its own', async () => {
    const database = await db()
    await saveLogo(database, 'one.test', undefined, { light: svg('one'), dark: svg('one, dark') })
    expect((await brandOf('one.test', 'id')).logo).toMatchObject({
      light: { file: named(svg('one')) },
      dark: { file: named(svg('one, dark')) },
    })
    // Its site's, before the deployment's for that service.
    expect((await brandOf('one.test', 'members')).logo?.light.file).toBe(named(svg('one')))
    expect((await serviceLogos('one.test'))('members')).toBeNull()

    await saveLogo(database, 'one.test', 'members', { light: svg('one, members') })
    expect((await brandOf('one.test', 'members')).logo?.light.file).toBe(named(svg('one, members')))
    expect((await brandOf('one.test', 'id')).logo?.light.file).toBe(named(svg('one')))
    expect((await brandOf('two.test', 'id')).logo?.light.file).toBe(named(svg('deployment')))

    await saveLogo(database, 'one.test', 'members', undefined)
    expect((await brandOf('one.test', 'members')).logo?.light.file).toBe(named(svg('one')))
    await expect(saveLogo(database, 'unknown.test', undefined, { light: svg('x') })).rejects.toThrow(/not served here/)
  })

  it('are served for good, to that tenant alone, and run nothing if opened', async () => {
    const get = (tenant: string, name: string) =>
      file(new Request(`https://${tenant}/brand/${name}`), { params: Promise.resolve({ tenant: `host~${tenant}`, file: name }) })

    const own = await get('one.test', named(svg('one')))
    expect(own.status).toBe(200)
    expect(Buffer.from(await own.arrayBuffer())).toEqual(svg('one'))
    expect(Object.fromEntries(own.headers)).toMatchObject({
      'content-type': 'image/svg+xml',
      'cache-control': expect.stringContaining('immutable'),
      'content-security-policy': expect.stringMatching(/default-src 'none'.*sandbox/),
      'x-content-type-options': 'nosniff',
    })
    expect((await get('two.test', named(svg('deployment')))).status).toBe(200)

    // One it does not have is answered with the logo it does, not to be kept:
    // the deployment's before a new one, or here another tenant's.
    const gone = await get('two.test', named(svg('one')))
    expect(Buffer.from(await gone.arrayBuffer())).toEqual(svg('deployment'))
    expect(gone.headers.get('cache-control')).toBe('no-store')
    for (const name of ['logo.svg', '../../secrets.svg']) expect((await get('two.test', name)).status).toBe(404)
    expect(await logoFile('one.test', '../../secrets.svg')).toBeUndefined()
    expect(await logoFile('one.test', `${'0'.repeat(32)}.svg`)).toBeUndefined()
  })

  it('are what the API tells the other apps on the site', async () => {
    const read = async (name: string) => {
      const response = await serve(readBrand)(
        new Request(`https://one.test/api/v1alpha1/brands/${name}`, { headers: { host: 'one.test', 'x-forwarded-proto': 'https' } }),
        { params: Promise.resolve({ tenant: 'host~one.test', name }) }
      )
      return { status: response.status, body: await response.json() }
    }
    expect(await read('current')).toMatchObject({
      status: 200,
      body: {
        kind: 'Brand',
        spec: {
          displayName: 'One',
          logo: { light: { url: `https://one.test/brand/${named(svg('one'))}`, width: 40, height: 40 } },
        },
      },
    })
    expect(await read('nobody')).toMatchObject({ status: 404, body: { kind: 'Status', reason: 'NotFound' } })
  })

  it('are kept by digest, so storing one again changes nothing', async () => {
    const kept = path.join(getConfig().dataDir, 's3', 'development', 'id', 'one.test', 'brand')
    const before = readdirSync(kept)
    await saveLogo(await db(), 'one.test', undefined, { light: svg('one') })
    expect(readdirSync(kept)).toEqual(before)
    const [row] = await (await db()).select().from(tenants).where(eq(tenants.tenant, 'one.test'))
    expect(row.logos.site).toEqual({ light: { file: named(svg('one')), width: 40, height: 40 } })
  })
})
