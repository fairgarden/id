import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  ConfigError,
  environmentOver,
  mountedServiceDefaults,
  parseServices,
} from '@fairgarden/id/lib/server/config'

describe('parseServices', () => {
  it('names a service after its variables, and fills in its URLs', () => {
    const [service] = parseServices({
      FG_ID_SERVICE_EVENT_TICKETS_URL: 'https://tickets.example.com/',
    })
    expect(service).toMatchObject({
      id: 'event-tickets',
      name: 'Event Tickets',
      url: 'https://tickets.example.com',
      jwksUri: 'https://tickets.example.com/auth/jwks',
      redirectUris: ['https://tickets.example.com/auth/callback'],
      postLogoutRedirectUris: ['https://tickets.example.com'],
      claims: {},
      claimsEndpoint: undefined,
    })
  })

  it('takes what it is given over the defaults', () => {
    const [service] = parseServices({
      FG_ID_SERVICE_APP_REDIRECT_URIS: 'https://app.example.com/callback https://app.example.com/cb',
      FG_ID_SERVICE_APP_ID: 'the-app',
      FG_ID_SERVICE_APP_NAME: 'The App',
      FG_ID_SERVICE_APP_JWKS_URI: 'https://keys.example.com/app',
    })
    expect(service).toMatchObject({
      id: 'the-app',
      name: 'The App',
      url: undefined,
      jwksUri: 'https://keys.example.com/app',
      redirectUris: ['https://app.example.com/callback', 'https://app.example.com/cb'],
      postLogoutRedirectUris: [],
    })
  })

  it('reads the scopes a service supplies claims for', () => {
    const [service] = parseServices({
      FG_ID_SERVICE_MEMBERS_URL: 'https://members.example.com',
      FG_ID_SERVICE_MEMBERS_CLAIMS: 'membership training:training_level,training_since',
    })
    expect(service.claims).toEqual({
      membership: ['membership'],
      training: ['training_level', 'training_since'],
    })
    expect(service.claimsEndpoint).toBe('https://members.example.com/api/v1alpha1/claimsreviews')
  })

  it.each([
    [{ FG_ID_SERVICE_X_URL: 'https://x.test', FG_ID_SERVICE_X_CLAIMS: 'profile' }, /answers for itself/],
    [{ FG_ID_SERVICE_X_URL: 'https://x.test', FG_ID_SERVICE_X_CLAIMS: 'extra:email' }, /issues itself/],
    [{ FG_ID_SERVICE_X_REDIRECT_URIS: 'https://x.test/cb', FG_ID_SERVICE_X_CLAIMS: 'extra' }, /needs a URL or CLAIMS_ENDPOINT/],
    [{ FG_ID_SERVICE_X_REDIRECT_URIS: 'https://x.test/cb' }, /needs a URL or JWKS_URI/],
    [{ FG_ID_SERVICE_X_URL: 'x.test' }, /FG_ID_SERVICE_X_URL .*"x\.test"/],
    [{ FG_ID_SERVICE_X_URL: 'localhost:3000' }, /FG_ID_SERVICE_X_URL .*"localhost:3000"/],
    [{ FG_ID_SERVICE_X_URL: 'https://x.test', FG_ID_SERVICE_X_JWKS_URI: '/keys' }, /FG_ID_SERVICE_X_JWKS_URI .*"\/keys"/],
    [{ FG_ID_SERVICE_X_URL: 'https://x.test', FG_ID_SERVICE_X_METADATA: '{}' }, /no longer read/],
    [
      {
        FG_ID_SERVICE_A_URL: 'https://a.test',
        FG_ID_SERVICE_A_CLAIMS: 'shared',
        FG_ID_SERVICE_B_URL: 'https://b.test',
        FG_ID_SERVICE_B_CLAIMS: 'shared',
      },
      /More than one service supplies/,
    ],
    [{ FG_ID_SERVICE_FG_ID_ACCOUNT_URL: 'https://x.test' }, /reserved ID/],
    [{ FG_ID_SERVICE_ID_URL: 'https://x.test' }, /reserved ID/],
    [{ FG_ID_SERVICE_X_URL: 'https://x.test', FG_ID_SERVICE_X_REQUIRES: 'member/ship' }, /FG_ID_SERVICE_X_REQUIRES has an invalid scope/],
  ])('refuses a service it cannot serve: %j', (env, message) => {
    expect(() => parseServices(env)).toThrow(ConfigError)
    expect(() => parseServices(env)).toThrow(message)
  })
})

describe('the services a site enrols from its deployment', () => {
  const apps = {
    '@fairgarden/id': { mount: '/id', tenant: true, fairgarden: {} },
    '@fairgarden/members': {
      mount: '/members',
      tenant: true,
      fairgarden: { idClient: { clientId: 'members', name: 'Members', claims: 'membership' } },
    },
  }
  const ownDomain = (mount: string) => `https://acme.org${mount}`
  const preview = (mount: string, tenantAware: boolean) =>
    `http://localhost:3000${mount}${tenantAware ? '/acme.org' : ''}`

  it('enrols the apps a monolith mounts beside it, at their mounts on the site', () => {
    const [members] = parseServices(
      environmentOver(mountedServiceDefaults(ownDomain, apps), { single: false }, { FG_ID_SERVICE_MEMBERS_JWKS_URI: 'https://elsewhere.example/keys' })
    )
    expect(members).toMatchObject({
      id: 'members',
      name: 'Members',
      url: 'https://acme.org/members',
      // Where it is follows the site, and so does where its keys are.
      jwksUri: 'https://acme.org/members/auth/jwks',
      redirectUris: ['https://acme.org/members/auth/callback'],
      claims: { membership: ['membership'] },
      claimsEndpoint: 'https://acme.org/members/api/v1alpha1/claimsreviews',
    })
  })

  it('knows what an app is no use without, from the app, or from the environment for one deployed apart', () => {
    const procedure = { '@fairgarden/procedure': { mount: '/procedure', tenant: true, fairgarden: { idClient: { clientId: 'procedure', requires: 'membership' } } } }
    const mounted = (env = {}) => parseServices(environmentOver(mountedServiceDefaults(ownDomain, procedure), { single: false }, env))[0]
    expect(mounted().requires).toEqual(['membership'])
    expect(mounted({ FG_ID_SERVICE_PROCEDURE_REQUIRES: 'membership email' }).requires).toEqual(['membership', 'email'])
    const [apart] = parseServices({ FG_ID_SERVICE_PROCEDURE_URL: 'https://p.test', FG_ID_SERVICE_PROCEDURE_REQUIRES: 'membership' })
    expect(apart.requires).toEqual(['membership'])
    expect(parseServices({ FG_ID_SERVICE_X_URL: 'https://x.test' })[0].requires).toEqual([])
  })

  it('lets no service require what may be shown to others, which nobody is asked as they sign in', () => {
    const requiring = (scopes: string) => parseServices({ FG_ID_SERVICE_BANK_URL: 'https://bank.test', FG_ID_SERVICE_BANK_REQUIRES: scopes })
    for (const scope of ['email_shown', 'phone_shown']) expect(() => requiring(`email ${scope}`)).toThrow(new RegExp(`FG_ID_SERVICE_BANK_REQUIRES has ${scope}`))
    expect(requiring('legal_name')[0].requires).toEqual(['legal_name'])
  })

  it('puts the tenant after the mount on a preview, for an app with a tenant segment only', () => {
    const [withTenant] = parseServices(mountedServiceDefaults(preview, apps))
    expect(withTenant.redirectUris).toEqual(['http://localhost:3000/members/acme.org/auth/callback'])
    const [without] = parseServices(
      mountedServiceDefaults(preview, { '@fairgarden/members': { ...apps['@fairgarden/members'], tenant: false } })
    )
    expect(without.redirectUris).toEqual(['http://localhost:3000/members/auth/callback'])
  })

  it('lets the environment say otherwise about a mounted app, variable by variable', () => {
    const env = { FG_ID_SERVICE_MEMBERS_NAME: 'The Garden', FG_ID_SERVICE_MEMBERS_URL: 'https://elsewhere.example' }
    const [single] = parseServices(environmentOver(mountedServiceDefaults(ownDomain, apps), { single: true }, env))
    expect(single).toMatchObject({ name: 'The Garden', url: 'https://elsewhere.example' })
    // Serving many tenants, where it is follows the site; what it is called need not.
    const [many] = parseServices(environmentOver(mountedServiceDefaults(ownDomain, apps), { single: false }, env))
    expect(many).toMatchObject({ name: 'The Garden', url: 'https://acme.org/members' })
  })

  it('enrols services from the environment alone only for a deployment serving one tenant', () => {
    const env = { FG_ID_SERVICE_EVENTS_URL: 'https://events.example' }
    expect(parseServices(environmentOver({}, { single: true }, env)).map((service) => service.id)).toEqual(['events'])
    expect(parseServices(environmentOver({}, { single: false }, env))).toEqual([])
  })
})

describe('getConfig and the site a request is for', () => {
  const saved = { ...process.env }
  beforeEach(() => {
    vi.resetModules()
    for (const key of Object.keys(process.env)) {
      if (
        key.startsWith('FG_ID_') ||
        key.startsWith('FG_POLICY_') ||
        key.startsWith('VERCEL') ||
        key.startsWith('MONOLITH_') ||
        key.startsWith('RESEND_') ||
        key === 'FG_TENANT'
      ) {
        delete process.env[key]
      }
    }
  })
  afterEach(() => {
    process.env = { ...saved }
  })

  const load = async () => (await import('@fairgarden/id/lib/server/config')).getConfig()
  const site = async (segment: string, headers: Record<string, string> = {}) =>
    (await import('@fairgarden/id/lib/server/site')).resolveSite(segment, new Headers(headers))
  const siteModule = () => import('@fairgarden/id/lib/server/site')

  it('is at its own domain, whatever port or scheme a request says it came to', async () => {
    // The same for whoever asks, as what is signed says it: nobody else's word for it.
    expect(await site('host~acme.org', { host: 'acme.org:1234', 'x-forwarded-proto': 'http' })).toMatchObject({ base: 'https://acme.org' })
    process.env.FG_ID_URL = 'http://garden.lan:8080'
    expect(await site('host~acme.org', { host: 'acme.org:1234', 'x-forwarded-proto': 'https' })).toMatchObject({ base: 'http://acme.org:8080' })
    expect(await site('host~acme.localhost', { host: 'acme.localhost:3000', 'x-forwarded-proto': 'http' })).toMatchObject({ base: 'http://acme.localhost:3000' })
  })

  it("serves a tenant on its own domain, at the request's origin and the mount", async () => {
    process.env.MONOLITH_MOUNTS = JSON.stringify({ '@fairgarden/id': '/id' })
    expect(await site('host~acme.org', { host: 'acme.org', 'x-forwarded-proto': 'https' })).toMatchObject({
      tenant: 'acme.org',
      single: false,
      inPath: false,
      issuer: 'https://acme.org/id',
      basePath: '/id',
    })
  })

  it('serves a tenant on a preview under its hostname, after the mount', async () => {
    process.env.MONOLITH_MOUNTS = JSON.stringify({ '@fairgarden/id': '/id' })
    const preview = await site('path~acme.org', { host: 'localhost:3000', 'x-forwarded-proto': 'http' })
    expect(preview).toMatchObject({
      tenant: 'acme.org',
      inPath: true,
      issuer: 'http://localhost:3000/id/acme.org',
      origin: 'http://localhost:3000',
      basePath: '/id/acme.org',
    })
    const { appUrl } = await siteModule()
    expect(appUrl(preview!, '/members')).toBe('http://localhost:3000/members/acme.org')
    expect(appUrl(preview!, '/members', false)).toBe('http://localhost:3000/members')
  })

  it('has a tenant in the path at its own address alone, and not at one that whoever asks made up', async () => {
    // Its rewrites put one there for every host of Vercel's, and anybody can have one of those.
    const made = { host: 'evil.vercel.app', 'x-forwarded-proto': 'https' }
    expect(await site('path~acme.org', made)).toBeUndefined()
    vi.resetModules()
    process.env.FG_ID_URL = 'https://apps.example.com'
    expect(await site('path~acme.org', made)).toBeUndefined()
    expect(await site('path~acme.org', { host: 'apps.example.com' })).toMatchObject({ tenant: 'acme.org', base: 'https://apps.example.com' })
    // There, nothing else gets as far as this.
    vi.resetModules()
    delete process.env.FG_ID_URL
    process.env.VERCEL_ENV = 'production'
    expect(await site('path~acme.org', { host: 'garden.vercel.app' })).toMatchObject({ tenant: 'acme.org', base: 'https://garden.vercel.app' })
  })

  it('refuses a segment the rewrites did not write', async () => {
    expect(await site('acme.org', { host: 'acme.org' })).toBeUndefined()
    expect(await site('-', {})).toBeUndefined()
    expect(await site('path~Not A Host', { host: 'localhost' })).toBeUndefined()
  })

  it('serves one tenant, FG_TENANT, at FG_ID_URL and the mount, whatever the host', async () => {
    process.env.FG_TENANT = 'example.com'
    process.env.FG_ID_URL = 'https://example.com/'
    process.env.MONOLITH_MOUNTS = JSON.stringify({ '@fairgarden/id': '/id' })
    const one = await site('host~example.com', { host: 'my-app-git-x.vercel.app' })
    expect(one).toMatchObject({ tenant: 'example.com', single: true, issuer: 'https://example.com/id' })
    expect((await siteModule()).passkeysFor(one!).rpId).toBe('example.com')
    // No other tenant is served.
    expect(await site('host~acme.org', { host: 'acme.org' })).toBeUndefined()
  })

  it('takes a host the segment does not name for a build serving one tenant, told or not', async () => {
    process.env.FG_ID_URL = 'https://example.com'
    expect(await site('host~example.com', { host: 'localhost:3000' })).toMatchObject({
      single: true,
      issuer: 'https://example.com',
    })
  })

  it('falls back to the Vercel deployment, then to localhost', async () => {
    process.env.FG_TENANT = 'example.com'
    process.env.VERCEL_URL = 'id-abc123.vercel.app'
    expect((await site('host~example.com'))?.issuer).toBe('https://id-abc123.vercel.app')
    vi.resetModules()
    delete process.env.VERCEL_URL
    expect((await site('host~example.com'))?.issuer).toBe('http://localhost:3010')
  })

  it('knows a preview, at a domain Vercel made up for it, whose passkeys are its own', async () => {
    const at = async (segment: string, host?: string) => {
      vi.resetModules()
      const { isPreview, passkeysFor } = await siteModule()
      const found = (await site(segment, host ? { host } : {}))!
      const { rpId, origins } = passkeysFor(found)
      expect(origins[0]).toBe(found.origin)
      expect(origins.slice(1)).toEqual(isPreview(found) || !process.env.FG_TENANT ? [] : ['https://www.example.com'])
      return [rpId, isPreview(found)]
    }
    process.env.VERCEL_ENV = 'preview'
    // Serving many: their own domains, staging's among them, and local development.
    expect(await at('host~acme.org', 'acme.org')).toEqual(['acme.org', false])
    expect(await at('host~staging.acme.org', 'staging.acme.org')).toEqual(['staging.acme.org', false])
    expect(await at('path~acme.org', 'localhost:3000')).toEqual(['localhost', false])
    expect(await at('path~acme.org', 'my-app-git-x.vercel.app')).toEqual(['my-app-git-x.vercel.app', true])
    // A project with no domain but Vercel's is there to stay.
    process.env.VERCEL_PROJECT_PRODUCTION_URL = 'my-app.vercel.app'
    expect(await at('path~acme.org', 'my-app.vercel.app')).toEqual(['my-app.vercel.app', false])

    // Serving one, a preview is at the domain made for it, whatever its
    // suffix, and not at the one the environment names.
    process.env.FG_TENANT = 'example.com'
    process.env.FG_ID_PASSKEY_RP_ID = 'example.com'
    process.env.FG_ID_PASSKEY_ORIGINS = 'https://www.example.com'
    process.env.VERCEL_URL = 'id-abc123.vercel.app'
    expect(await at('host~example.com')).toEqual(['id-abc123.vercel.app', true])
    process.env.VERCEL_URL = 'id-abc123.previews.example.com'
    expect(await at('host~example.com')).toEqual(['id-abc123.previews.example.com', true])
    // A staging branch given a domain says so.
    process.env.FG_ID_URL = 'https://staging.example.com'
    expect(await at('host~example.com')).toEqual(['example.com', false])
  })

  it('only mocks email on a local host, unless told to', async () => {
    const mock = async (segment: string, host: string) => {
      const { emailFor } = await siteModule()
      return emailFor((await site(segment, { host }))!).mock
    }
    expect(await mock('path~acme.org', 'localhost:3010')).toBe(true)

    vi.resetModules()
    expect(await mock('host~acme.org', 'acme.org')).toBe(false)

    vi.resetModules()
    process.env.FG_ID_MOCK_EMAIL = 'true'
    expect(await mock('host~acme.org', 'acme.org')).toBe(true)

    vi.resetModules()
    process.env.FG_ID_SMTP_URL = 'smtp://mail.example.com'
    expect(await mock('path~acme.org', 'localhost:3010')).toBe(false)
  })

  it("sends through Resend's Vercel integration, from its domain, unless SMTP is set", async () => {
    process.env.RESEND_API_KEY = 're_test'
    process.env.RESEND_EMAIL_DOMAIN = 'mail.example.org'
    process.env.FG_ID_NAME = 'FairGarden'
    const from = async () => {
      const { emailFor } = await siteModule()
      return emailFor((await site('host~acme.org', { host: 'acme.org' }))!).from
    }
    expect(await from()).toBe('FairGarden <account@mail.example.org>')
    expect((await load()).email).toMatchObject({ resendApiKey: 're_test', smtpUrl: undefined })

    vi.resetModules()
    process.env.FG_ID_SMTP_URL = 'smtp://mail.example.com'
    expect(await from()).toBe('FairGarden <account@acme.org>')
    expect((await load()).email.resendApiKey).toBeUndefined()
  })

  it('reads signing keys as JSON or base64url JSON, and needs their private part', async () => {
    const jwks = { keys: [{ kty: 'RSA', kid: 'k1', n: 'n', e: 'AQAB', d: 'd' }] }
    process.env.FG_ID_JWKS = Buffer.from(JSON.stringify(jwks)).toString('base64url')
    expect((await load()).keys.jwks?.keys[0].kid).toBe('k1')

    vi.resetModules()
    process.env.FG_ID_JWKS = JSON.stringify({ keys: [{ kty: 'RSA', kid: 'k1', n: 'n', e: 'AQAB' }] })
    await expect(load()).rejects.toThrow(/private part/)
  })

  it("takes the organization's policy from the settings every service shares", async () => {
    process.env.FG_POLICY_BUNDLE = 'none'
    expect((await load()).policy).toEqual({ source: undefined })

    vi.resetModules()
    delete process.env.FG_POLICY_BUNDLE
    process.env.FG_POLICY_OPA_URL = 'http://opa:8181'
    expect((await load()).policy).toEqual({ source: { engine: 'server', url: 'http://opa:8181' } })

    vi.resetModules()
    delete process.env.FG_POLICY_OPA_URL
    process.env.FG_POLICY_BUNDLE = 'policies.tar.gz'
    process.env.FG_POLICY_PUBLIC_KEY = '{"kty":"EC"}'
    expect((await load()).policy).toEqual({
      source: { engine: 'bundle', source: 'policies.tar.gz', publicKey: '{"kty":"EC"}' },
    })
  })

  it('does not go on without the rules of its own an organization gave it before', async () => {
    process.env.FG_ID_POLICY_PACKAGE = 'example.id'
    await expect(load()).rejects.toThrow(/FG_ID_POLICY_PACKAGE is no longer read/)
  })

  it('refuses a bundle it has no key to check', async () => {
    process.env.FG_POLICY_BUNDLE = 'policies.tar.gz'
    await expect(load()).rejects.toThrow(/FG_POLICY_PUBLIC_KEY/)
  })
})
