import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { nameIn, parseName } from '@fairgarden/id/lib/names'
import { parseServices } from '@fairgarden/id/lib/server/config'
import { serve } from '@fairgarden/id/lib/server/api'
import { readBrand } from '@fairgarden/id/lib/server/api-brand'
import { clientNameIn, saveClient, servicesFor } from '@fairgarden/id/lib/server/clients'
import { db } from '@fairgarden/id/lib/server/db'
import { signInEmail } from '@fairgarden/id/lib/server/emails'
import { forgetTenants, requireSite, saveTenant, siteIn } from '@fairgarden/id/lib/server/site'
import { useDatabase } from './helpers/database'

describe('a name', () => {
  it('is the same in every language, or another in some', () => {
    expect(parseName(' Acme ', 'It')).toEqual({ name: 'Acme', names: {} })
    const acme = parseName('{"en": "Acme", "es": "Acme Mundial"}', 'It')
    expect(acme).toEqual({ name: 'Acme', names: { es: 'Acme Mundial' } })
    expect(parseName({ en: 'Acme', es: 'Acme Mundial' }, 'It')).toEqual(acme)
    expect(['es', 'en', 'fr', undefined].map((locale) => nameIn(acme, locale))).toEqual(['Acme Mundial', 'Acme', 'Acme', 'Acme'])
  })

  it('says what is wrong with one that cannot be used', () => {
    for (const [given, why] of [
      ['{"en": ', /FG_ID_NAME is not JSON/],
      ['{"es": "Acme"}', /no name in en/],
      ['{"en": "Acme", "es": " "}', /no name in es/],
      ['{"en": "Acme", "xx": "Acme"}', /in "xx", which is none of en, es,/],
      [['Acme'], /is not a name/],
      ['', /is not a name/],
    ] as const) {
      expect(() => parseName(given, 'FG_ID_NAME')).toThrow(why)
    }
  })

  it('of a service comes from its environment, in each language', () => {
    const [service] = parseServices({ FG_ID_SERVICE_MEMBERS_URL: 'https://m.test', FG_ID_SERVICE_MEMBERS_NAME: '{"en":"Members","es":"Miembros"}' })
    expect(service).toMatchObject({ name: 'Members', names: { es: 'Miembros' } })
  })
})

describe('a deployment’s name', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.restoreAllMocks()
  })

  it('is the one in brand/brand.json, unless its environment says another', async () => {
    const root = mkdtempSync(path.join(tmpdir(), 'fg-id-name-'))
    mkdirSync(path.join(root, 'brand'))
    writeFileSync(path.join(root, 'brand', 'brand.json'), '{ "name": { "en": "Acme", "es": "Acme Mundial" } }')
    vi.spyOn(process, 'cwd').mockReturnValue(path.join(root, 'apps', 'any'))
    const brand = async () => {
      vi.resetModules()
      return (await import('@fairgarden/id/lib/server/config')).getConfig().brand
    }
    vi.stubEnv('FG_ID_NAME', '')
    expect(await brand()).toEqual({ name: 'Acme', names: { es: 'Acme Mundial' } })
    // Changed while developing, it shows without a restart.
    const { getConfig } = await import('@fairgarden/id/lib/server/config')
    writeFileSync(path.join(root, 'brand', 'brand.json'), '{ "name": "Acme" }')
    expect(getConfig().brand).toEqual({ name: 'Acme', names: {} })
    vi.stubEnv('FG_ID_NAME', 'Staging')
    expect(await brand()).toEqual({ name: 'Staging', names: {} })
    vi.stubEnv('FG_ID_NAME', '')
    rmSync(root, { recursive: true })
    expect(await brand()).toEqual({ name: 'FairGarden', names: {} })
  })
})

describe('a tenant’s names', () => {
  useDatabase()
  const headers = { host: 'acme.test', 'x-forwarded-proto': 'https' }

  it('are never this service’s own for one enrolled by hand, which would be taken for it', async () => {
    for (const id of ['id', 'fg-id-account']) {
      await expect(saveClient(await db(), 'acme.test', { id, url: 'https://events.acme.test' })).rejects.toThrow(/cannot be a client ID/)
    }
  })

  it('are told in the language asked for, and its services’ too', async () => {
    const database = await db()
    await saveTenant(database, 'acme.test', parseName({ en: 'Acme', es: 'Acme Mundial' }, 'It'))
    forgetTenants()
    await saveClient(database, 'acme.test', { id: 'events', url: 'https://events.acme.test', ...parseName({ en: 'Events', es: 'Eventos' }, 'It') })

    const displayName = async (language?: string) => {
      const request = new Request('https://acme.test/api/v1alpha1/brands/events', {
        headers: { ...headers, ...(language ? { 'accept-language': language } : {}) },
      })
      const response = await serve(readBrand)(request, { params: Promise.resolve({ tenant: 'host~acme.test', name: 'events' }) })
      return (await response.json()).spec.displayName
    }
    expect(await displayName('es-MX,es;q=0.9,en;q=0.5')).toBe('Acme Mundial')
    expect(await displayName('fr')).toBe('Acme')
    expect(await displayName()).toBe('Acme')

    const site = await requireSite('host~acme.test', new Headers(headers))
    const services = await servicesFor(site)
    expect(clientNameIn({ site, services, locale: 'es' }, 'events')).toBe('Eventos')
    expect(clientNameIn({ site, services, locale: 'es' }, 'fg-id-account')).toBe('Acme Mundial')
    expect(clientNameIn({ site, services, locale: 'es' }, 'gone')).toBe('gone')

    // An email is in its reader's language, and from the site as they know it.
    const email = await signInEmail(siteIn(site, 'es'), { to: 'a@b.test', code: '123456', link: 'https://acme.test/x', token: 'x', minutes: 10, locale: 'es' })
    expect(email.subject).toContain('Acme Mundial')
  })
})
