import path from 'node:path'
import { secretsOf, type Secrets } from '@fairgarden/distribution/secrets'
import { policySourceFromEnv, type PolicySource } from '@fairgarden/policy'
// Relative, as the CLI loads this with Node, which resolves no alias.
// eslint-disable-next-line no-relative-import-paths/no-relative-import-paths
import { parseName, type Name, type Names } from '../names.ts'
import { deploymentBrand } from './deployment-brand.ts'

/**
 * Everything this service is told by its environment.
 *
 * Read on first use rather than at import, because a monolith and `next build`
 * both load server modules long before a request supplies the real
 * environment. Loaded natively by the key CLI as well, so it keeps to syntax
 * Node can strip and imports its neighbours with their extension.
 */

const PACKAGE_NAME = '@fairgarden/id'

/** The OIDC client the account page signs in with. Never listed as a service. */
export const ACCOUNT_CLIENT_ID = 'fg-id-account'
/** What this service is called where it is the one that writes to somebody: see `writerOf`. */
export const THIS_SERVICE = 'id'
/** What no service that signs in may be called, as it would be taken for this one. */
export const RESERVED_IDS: readonly string[] = [ACCOUNT_CLIENT_ID, THIS_SERVICE]

/** Scopes this service answers for itself, which no service can take over. */
export const OWN_SCOPES = [
  'openid',
  'email',
  'profile',
  'legal_name',
  'email_shown',
  'phone',
  'phone_shown',
  'address',
  'residential_address',
  'offline_access',
] as const

/** Those that let a service show something to the other people who use it, which somebody is only asked about when they set out to: see `askedIn` in scopes.ts. */
export const SHOWN_SCOPES = ['email_shown', 'phone_shown'] as const

/** What a scope can be called. */
const SCOPE_NAME = /^[a-z0-9_.-]+$/i

/** Claims this service issues itself, which no service can supply. */
export const OWN_CLAIMS = [
  'sub',
  'amr',
  'organizer',
  'email',
  'email_verified',
  'email_shown',
  'name',
  'nickname',
  'preferred_username',
  'legal_name',
  'legal_name_verified',
  'updated_at',
  'phone_number',
  'phone_number_verified',
  'phone_number_shown',
  'address',
  'address_verified',
  'residential_address',
  'residential_address_verified',
] as const

export interface Service {
  /** The OIDC `client_id`. */
  id: string
  /** Shown on the consent screen and in the account's connected services. */
  name: string
  /** What it is called in other languages, where that is something else. */
  names: Names
  /** Where the service lives, which its other URLs default from. */
  url: string | undefined
  /** Where it publishes the keys it signs in with. Defaults to `<url>/auth/jwks`. */
  jwksUri: string
  redirectUris: string[]
  postLogoutRedirectUris: string[]
  /**
   * Scopes whose claims this service supplies, and the claims in each. The
   * service is asked for them — a `ClaimsReview` sent to its webhook — each
   * time a person has agreed to release them to another service.
   */
  claims: Record<string, string[]>
  /** The claims webhook. Defaults to `<url>/api/v1alpha1/claimsreviews`. */
  claimsEndpoint: string | undefined
  /**
   * Scopes it is no use without, as procedure is to nobody but a member: a
   * person who signs in to it shares them, or does not sign in. Said by
   * whoever enrols it, and never by the service as it asks.
   */
  requires: string[]
}

/** A bucket on S3, or on anything that speaks it. */
export interface S3Settings {
  bucket: string
  /** Where it is, for one that is not AWS's. */
  endpoint: string | undefined
  region: string
  accessKeyId: string
  secretAccessKey: string
  /** With temporary keys, as on Lambda or from a single sign-on shell. */
  sessionToken?: string
}

export interface Config {
  /** The monolith mount point, or `''` when running on its own. */
  mount: string
  /** The name people see, unless a tenant has one of its own: `FG_ID_NAME`, or the one in `brand/brand.json`. */
  brand: Name
  /** Postgres connection string. Absent, an embedded database is used. */
  databaseUrl: string | undefined
  /** Where the embedded database keeps its files. */
  dataDir: string
  /** The local port the embedded database is served on. */
  embeddedDatabasePort: number
  email: {
    /** `FG_ID_EMAIL_FROM`; otherwise each site sends from its own domain. */
    from: string | undefined
    smtpUrl: string | undefined
    /** Sends through Resend's API when there is no SMTP server. */
    resendApiKey: string | undefined
    /** The domain Resend may send from, which a site's address then uses. */
    resendDomain: string | undefined
    /** `FG_ID_MOCK_EMAIL=true`: the mock mailbox even on a public host. */
    forceMock: boolean
  }
  /**
   * `FG_ID_PASSKEY_RP_ID` and `FG_ID_PASSKEY_ORIGINS`, which only a
   * deployment for one tenant uses: every other site is its own domain.
   */
  passkeys: { rpId: string | undefined; origins: string[] }
  /**
   * `FG_ID_SECRET`, the one in use and the ones either side of it: what the
   * keys kept in the database are encrypted with. See `sealing.ts`.
   */
  secrets: Secrets
  /** `FG_SETUP_KEY`: what the first account on a new site is made with. See `organization.ts`. */
  setupKey: string | undefined
  /** `FG_OPERATOR_TOKEN`: what whoever runs the deployment has it do something with, once. See `operator.ts`. */
  operatorToken: string | undefined
  keys: {
    /**
     * Signing keys from the environment, which turns automatic rotation off.
     * Only for a deployment serving one tenant: they would be every tenant's.
     */
    jwks: { keys: JsonWebKeyWithKid[] } | undefined
    /** Cookie secrets from the environment, newest first; likewise one tenant's. */
    cookieSecrets: string[] | undefined
    rotationDays: number
  }
  /**
   * The organization's policy (`FG_POLICY_*`, shared by every service), or
   * undefined for the built-in rules; and the Rego package holding this
   * service's rules, as a path.
   */
  policy: { source: PolicySource | undefined }
  /** How long decisions are kept, and whether they also go to standard output. */
  policyLog: { retentionDays: number; stdout: boolean }
  /**
   * Where uploaded files are kept: a Vercel Blob store when there is one,
   * else a bucket on S3, else an embedded S3 in development.
   */
  storage: { blob: boolean; s3: S3Settings | undefined; embeddedPort: number }
}

export type JsonWebKeyWithKid = JsonWebKey & { kid: string; alg?: string; use?: string }

export class ConfigError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'ConfigError'
  }
}

export const env = (name: string): string | undefined => {
  const value = process.env[name]?.trim()
  return value ? value : undefined
}

const list = (value: string | undefined): string[] =>
  (value ?? '')
    .split(/[\s,]+/)
    .map((entry) => entry.trim())
    .filter(Boolean)

export const trimSlash = (value: string): string => value.replace(/\/+$/, '')

/**
 * Where a monolith mounted this app.
 *
 * `process.env.MONOLITH_MOUNTS` is written out in full because Next only
 * substitutes a literal member access, and a monolith passes this through its
 * `env` config.
 */
export const mountPath = (): string => {
  try {
    const mounts = JSON.parse(process.env.MONOLITH_MOUNTS ?? '{}') as Record<string, string>
    return mounts[PACKAGE_NAME] ?? ''
  } catch {
    return ''
  }
}

/**
 * The public URL, before any mount point.
 *
 * `FG_ID_URL` is what a white-label deployment sets. Without it, a Vercel
 * deployment uses its own domain and anything else is local development.
 */
export const publicUrl = (): string => {
  const configured = env('FG_ID_URL')
  if (configured) {
    let url: URL
    try {
      url = new URL(configured)
    } catch {
      throw new ConfigError(`FG_ID_URL must be an absolute URL, got ${JSON.stringify(configured)}`)
    }
    return trimSlash(`${url.origin}${url.pathname}`)
  }
  const production = env('VERCEL_PROJECT_PRODUCTION_URL')
  if (env('VERCEL_ENV') === 'production' && production) return `https://${production}`
  const deployment = env('VERCEL_URL')
  if (deployment) return `https://${deployment}`
  return `http://localhost:${env('PORT') ?? '3010'}`
}

/**
 * Whether Vercel made a hostname up for one deployment or one branch, as it
 * does for a preview, so that it goes away when they do. The project's
 * production domain stays, even when that is Vercel's too, and so does one
 * `FG_ID_URL` names. A staging site on a domain of its own is no preview.
 */
export const isPreviewHost = (hostname: string): boolean =>
  hostname !== env('VERCEL_PROJECT_PRODUCTION_URL') &&
  hostname !== URL.parse(env('FG_ID_URL') ?? '')?.hostname &&
  (hostname.endsWith('.vercel.app') || hostname === env('VERCEL_URL') || hostname === env('VERCEL_BRANCH_URL'))

export const isLocalHost = (hostname: string): boolean =>
  hostname === 'localhost' ||
  hostname.endsWith('.localhost') ||
  hostname === '127.0.0.1' ||
  hostname === '[::1]'

/**
 * Whether a host is one of this deployment's own, for a request that has its
 * tenant in the path: what is under it is where that tenant's other services
 * are taken to be, and one of them is told where people live, so it is not for
 * whoever asks to say. Vercel lets nothing through but what is the project's.
 */
export const isOwnHost = (host: string): boolean => {
  const { hostname } = new URL(`http://${host}`)
  return isLocalHost(hostname) || env('VERCEL_ENV') !== undefined || hostname === new URL(publicUrl()).hostname
}

/**
 * Scheme, host and port of the site a request came to. Which port, and whether
 * it was https, is only what whoever sent it says, and what a site is called is
 * signed and kept: so anywhere but on a computer it is being worked on, that is
 * https on the usual port, unless `FG_ID_URL` is somewhere else.
 */
export const originAt = (host: string, scheme: string): string => {
  const { hostname } = new URL(`http://${host}`)
  if (isLocalHost(hostname) || process.env.NODE_ENV === 'development') return `${scheme}://${host}`
  const known = new URL(publicUrl())
  return isLocalHost(known.hostname) ? `https://${hostname}` : `${known.protocol}//${hostname}${known.port ? `:${known.port}` : ''}`
}

/** `membership:membership,roles tickets:seat` -> { membership: [...], tickets: [...] } */
const parseClaims = (service: string, value: string | undefined): Record<string, string[]> => {
  const claims: Record<string, string[]> = {}
  for (const group of (value ?? '').split(/[\s;]+/).filter(Boolean)) {
    const [scope, names = scope] = group.split(':')
    if (!scope || !SCOPE_NAME.test(scope)) {
      throw new ConfigError(`FG_ID_SERVICE_${service}_CLAIMS has an invalid scope in ${JSON.stringify(group)}`)
    }
    if ((OWN_SCOPES as readonly string[]).includes(scope)) {
      throw new ConfigError(
        `FG_ID_SERVICE_${service}_CLAIMS claims the "${scope}" scope, which this service answers for itself`
      )
    }
    const claimNames = list(names)
    for (const claim of claimNames) {
      if ((OWN_CLAIMS as readonly string[]).includes(claim)) {
        throw new ConfigError(
          `FG_ID_SERVICE_${service}_CLAIMS supplies the "${claim}" claim, which this service issues itself`
        )
      }
    }
    claims[scope] = claimNames
  }
  return claims
}

const titleCase = (value: string): string =>
  value
    .toLowerCase()
    .split(/[_-]+/)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')

/**
 * Whether something is a URL a service can be asked at: a hostname alone, or
 * `localhost:3000`, which reads as a scheme, is not.
 */
export const isWebUrl = (value: string): boolean => {
  const url = URL.parse(value)
  return url !== null && (url.protocol === 'https:' || url.protocol === 'http:')
}

/** Refuse one that is not, naming whose it is, before it is anyone else's trouble. */
export const assertWebUrl = (what: string, value: string | undefined): void => {
  if (value !== undefined && !isWebUrl(value)) {
    throw new ConfigError(`${what} has to be a whole URL, like https://example.com, and is ${JSON.stringify(value)}`)
  }
}

/**
 * Services enrolled through the environment, one group of variables each:
 *
 * ```
 * FG_ID_SERVICE_MEMBERS_URL=https://members.example.com
 * ```
 *
 * A service is named by a variable ending in `_URL`, or `_REDIRECT_URIS` for
 * one without a site of its own. No other variable of a service may end in
 * either. Neither its keys nor any secret are here: it publishes the keys it
 * signs in with, and may change them, at its `_JWKS_URI`.
 */
export const parseServices = (
  source: Record<string, string | undefined> = process.env
): Service[] => {
  const names = new Set<string>()
  for (const key of Object.keys(source)) {
    const match = /^FG_ID_SERVICE_([A-Z0-9_]+?)_(URL|REDIRECT_URIS)$/.exec(key)
    if (match && source[key]?.trim()) names.add(match[1])
  }

  const services: Service[] = []
  for (const name of [...names].sort()) {
    const get = (field: string) => source[`FG_ID_SERVICE_${name}_${field}`]?.trim() || undefined
    const url = get('URL') ? trimSlash(get('URL')!) : undefined
    assertWebUrl(`FG_ID_SERVICE_${name}_URL`, url)
    assertWebUrl(`FG_ID_SERVICE_${name}_JWKS_URI`, get('JWKS_URI'))
    const redirectUris = list(get('REDIRECT_URIS'))
    if (redirectUris.length === 0) {
      if (!url) throw new ConfigError(`FG_ID_SERVICE_${name} needs a URL or REDIRECT_URIS`)
      redirectUris.push(`${url}/auth/callback`)
    }
    const postLogoutRedirectUris = list(get('LOGOUT_URIS'))
    if (postLogoutRedirectUris.length === 0 && url) postLogoutRedirectUris.push(url)

    const claims = parseClaims(name, get('CLAIMS'))
    const claimsEndpoint =
      get('CLAIMS_ENDPOINT') ??
      (Object.keys(claims).length > 0 && url ? `${url}/api/v1alpha1/claimsreviews` : undefined)
    if (Object.keys(claims).length > 0 && !claimsEndpoint) {
      throw new ConfigError(`FG_ID_SERVICE_${name}_CLAIMS needs a URL or CLAIMS_ENDPOINT to ask`)
    }

    const requires = list(get('REQUIRES'))
    for (const scope of requires) {
      if (!SCOPE_NAME.test(scope)) {
        throw new ConfigError(`FG_ID_SERVICE_${name}_REQUIRES has an invalid scope in ${JSON.stringify(scope)}`)
      }
      if ((SHOWN_SCOPES as readonly string[]).includes(scope)) {
        throw new ConfigError(
          `FG_ID_SERVICE_${name}_REQUIRES has ${scope}, which nobody is asked about as they sign in: whether others see it is up to them. Leave it out`
        )
      }
    }

    const jwksUri = get('JWKS_URI') ?? (url ? `${url}/auth/jwks` : undefined)
    if (!jwksUri) {
      throw new ConfigError(`FG_ID_SERVICE_${name} needs a URL or JWKS_URI, for the keys it signs in with`)
    }
    if (get('METADATA')) {
      throw new ConfigError(
        `FG_ID_SERVICE_${name}_METADATA is no longer read: every service signs in the same way. Remove it`
      )
    }

    services.push({
      id: get('ID') ?? name.toLowerCase().replace(/_/g, '-'),
      ...parseName(get('NAME') ?? titleCase(name), `FG_ID_SERVICE_${name}_NAME`),
      url,
      jwksUri,
      redirectUris,
      postLogoutRedirectUris,
      claims,
      claimsEndpoint,
      requires,
    })
  }

  return validateServices(services)
}

/**
 * Refuse services that cannot be served together: two supplying one scope,
 * which would leave it unclear whom to ask, or two with one client ID.
 */
export const validateServices = (services: Service[]): Service[] => {
  const seen = new Map<string, number>()
  for (const scope of services.flatMap((service) => Object.keys(service.claims))) {
    seen.set(scope, (seen.get(scope) ?? 0) + 1)
  }
  for (const [scope, count] of seen) {
    if (count > 1) throw new ConfigError(`More than one service supplies the "${scope}" scope`)
  }
  const ids = services.map((service) => service.id)
  if (new Set(ids).size !== ids.length || ids.some((id) => RESERVED_IDS.includes(id))) {
    throw new ConfigError('Two services share a client ID, or one uses a reserved ID')
  }
  return services
}

/** The checks a scope a service supplies claims for has to pass, for a service enrolled any way. */
export const checkClaims = (service: string, claims: Record<string, string[]>): void => {
  for (const [scope, names] of Object.entries(claims)) {
    if (!SCOPE_NAME.test(scope)) throw new ConfigError(`${service} has an invalid scope "${scope}"`)
    if ((OWN_SCOPES as readonly string[]).includes(scope)) {
      throw new ConfigError(`${service} claims the "${scope}" scope, which this service answers for itself`)
    }
    for (const claim of names) {
      if ((OWN_CLAIMS as readonly string[]).includes(claim)) {
        throw new ConfigError(`${service} supplies the "${claim}" claim, which this service issues itself`)
      }
    }
  }
}

/**
 * The scopes a service supplies, and the claims in each. One enrolled before a
 * name was this service's own may still say that it supplies it: what is ours
 * is asked of nobody else, and goes out by our scopes alone.
 */
export const suppliedBy = ({ claims }: Pick<Service, 'claims'>): Record<string, string[]> => {
  const not = (ours: readonly string[]) => (name: string) => !ours.includes(name)
  return Object.fromEntries(
    Object.entries(claims)
      .filter(([scope]) => not(OWN_SCOPES)(scope))
      .map(([scope, names]) => [scope, names.filter(not(OWN_CLAIMS))])
  )
}

/** What an app mounted beside this one declares, to be signed in to it. */
interface IdClientDeclaration {
  clientId?: string
  /** Or each language's: `{ "en": "Members", "es": "Miembros" }`. */
  name?: string | Names
  claims?: string
  /** Scopes it is no use without, separated by spaces: see `Service`. */
  requires?: string
}

/** One app a monolith mounts, as `MONOLITH_APPS` describes it. */
export interface MountedApp {
  mount: string
  /** Whether its routes sit under a tenant segment, so a preview has the tenant after its mount. */
  tenant?: boolean
  fairgarden?: { idClient?: IdClientDeclaration }
}

export const PROCEDURE_PACKAGE = '@fairgarden/procedure'
export const DELIVERY_PACKAGE = '@fairgarden/delivery'

/**
 * The apps a monolith mounts beside this one: each one's mount, whether it
 * serves many tenants, and the `fairgarden` part of its package.json.
 * Written out in full for the same reason as `MONOLITH_MOUNTS`.
 */
export const mountedApps = (): Record<string, MountedApp> => {
  try {
    return JSON.parse(process.env.MONOLITH_APPS ?? '{}')
  } catch {
    return {}
  }
}

/** The variable prefix of a service: `members` -> `FG_ID_SERVICE_MEMBERS`. */
export const servicePrefix = (id: string): string => `FG_ID_SERVICE_${id.toUpperCase().replace(/-/g, '_')}`

/**
 * Defaults for `FG_ID_SERVICE_*`: every app mounted alongside that declares
 * itself a client of this service (`fairgarden.idClient`), at its mount on
 * this site — `appUrl` says where that is, which for an app with a tenant
 * segment is after its mount on a preview. So a monolith enrols its own apps,
 * and follows them to any domain, a preview's too, and to every tenant. The
 * environment still says otherwise variable by variable (see
 * `environmentOver`). It shares no secret with any of them.
 */
export const mountedServiceDefaults = (
  appUrl: (mount: string, tenantAware: boolean) => string,
  apps = mountedApps()
): Record<string, string> => {
  const defaults: Record<string, string> = {}
  for (const [pkg, { mount, tenant, fairgarden }] of Object.entries(apps)) {
    const client = fairgarden?.idClient
    if (!client || pkg === PACKAGE_NAME) continue
    const id = client.clientId ?? mount.replace(/^\//, '')
    if (!id) continue
    const prefix = servicePrefix(id)
    defaults[`${prefix}_URL`] = appUrl(mount, tenant === true)
    defaults[`${prefix}_ID`] = id
    if (client.name) {
      defaults[`${prefix}_NAME`] = typeof client.name === 'string' ? client.name : JSON.stringify(client.name)
    }
    if (client.claims) defaults[`${prefix}_CLAIMS`] = client.claims
    if (client.requires) defaults[`${prefix}_REQUIRES`] = client.requires
  }
  return defaults
}

/**
 * What a mounted app's variables may still say when the deployment serves
 * many tenants: anything but where it is, which only the request knows.
 */
const PER_DEPLOYMENT = /^_(NAME|CLAIMS|REQUIRES|METADATA)$/

/**
 * The environment over `defaults`, where it says anything. For a deployment
 * serving many tenants, only about the apps it mounts, and not where they
 * are: a service enrolled by the environment alone would be every tenant's,
 * which is what `pnpm clients add` is for instead.
 */
export const environmentOver = (
  defaults: Record<string, string>,
  { single }: { single: boolean },
  source: Record<string, string | undefined> = process.env
): Record<string, string | undefined> => {
  const merged: Record<string, string | undefined> = { ...defaults }
  const mounted = [...new Set(Object.keys(defaults).map((key) => key.replace(/_[A-Z]+$/, '')))]
  for (const [key, value] of Object.entries(source)) {
    if (!value?.trim()) continue
    if (!single) {
      const prefix = mounted.find((candidate) => key.startsWith(`${candidate}_`))
      if (!prefix || !PER_DEPLOYMENT.test(key.slice(prefix.length))) continue
    }
    merged[key] = value
  }
  return merged
}

/** What tokens may be signed with: FAPI 2.0's list, which leaves RS256 out. */
export const SIGNING_ALGORITHMS = ['ES256', 'PS256', 'EdDSA', 'Ed25519'] as const

/** The algorithm a key is for: what it says, or the one its type is used with. */
export const algorithmOf = (key: JsonWebKeyWithKid): string | undefined =>
  key.alg ??
  (key.kty === 'RSA'
    ? 'PS256'
    : key.kty === 'EC' && key.crv === 'P-256'
      ? 'ES256'
      : key.kty === 'OKP' && key.crv === 'Ed25519'
        ? 'EdDSA'
        : undefined)

/** `FG_ID_JWKS` as JSON, or as base64url JSON for environments that mangle it. */
const parseJwks = (value: string | undefined): Config['keys']['jwks'] => {
  if (!value) return undefined
  const text = /^[[{]/.test(value) ? value : Buffer.from(value, 'base64url').toString('utf8')
  let parsed: unknown
  try {
    parsed = JSON.parse(text)
  } catch {
    throw new ConfigError('FG_ID_JWKS must be a JWK Set, as JSON or base64url JSON')
  }
  const keys = (Array.isArray(parsed) ? parsed : (parsed as { keys?: unknown }).keys) as
    | JsonWebKeyWithKid[]
    | undefined
  if (!Array.isArray(keys) || keys.length === 0) {
    throw new ConfigError('FG_ID_JWKS has no keys')
  }
  for (const key of keys) {
    if (!key.kid || !key.d) {
      throw new ConfigError('Every key in FG_ID_JWKS needs a "kid" and its private part')
    }
  }
  // Older ones after it may be anything: they only verify what they signed.
  if (!(SIGNING_ALGORITHMS as readonly (string | undefined)[]).includes(algorithmOf(keys[0]))) {
    throw new ConfigError(
      `The first key in FG_ID_JWKS has to sign with one of ${SIGNING_ALGORITHMS.join(', ')}. Make one: pnpm keys rotate --env`
    )
  }
  return { keys }
}

const policySettings = (): Config['policy'] => {
  // What it named kept things from other services, and is no longer asked: going on without it would give them away.
  if (env('FG_ID_POLICY_PACKAGE')) {
    throw new ConfigError("FG_ID_POLICY_PACKAGE is no longer read. What a service is given is decided by the organization's documents: whichever policy there answers accounts.fairgarden.org/policies/sharing. Take the variable away once one does.")
  }
  try {
    return {
      source: policySourceFromEnv(),
    }
  } catch (error) {
    throw new ConfigError((error as Error).message)
  }
}

const s3Settings = (): S3Settings | undefined => {
  const bucket = env('FG_ID_S3_BUCKET')
  if (!bucket) return undefined
  // One pair or the other whole: a token belongs to the keys it came with.
  const own = env('FG_ID_S3_ACCESS_KEY_ID') ?? env('FG_ID_S3_SECRET_ACCESS_KEY')
  const accessKeyId = own ? env('FG_ID_S3_ACCESS_KEY_ID') : env('AWS_ACCESS_KEY_ID')
  const secretAccessKey = own ? env('FG_ID_S3_SECRET_ACCESS_KEY') : env('AWS_SECRET_ACCESS_KEY')
  const sessionToken = own ? undefined : env('AWS_SESSION_TOKEN')
  if (!accessKeyId || !secretAccessKey) {
    throw new ConfigError('FG_ID_S3_BUCKET needs FG_ID_S3_ACCESS_KEY_ID and FG_ID_S3_SECRET_ACCESS_KEY')
  }
  const endpoint = env('FG_ID_S3_ENDPOINT')
  return {
    bucket,
    endpoint: endpoint ? trimSlash(endpoint) : undefined,
    region: env('FG_ID_S3_REGION') ?? env('AWS_REGION') ?? 'us-east-1',
    accessKeyId,
    secretAccessKey,
    ...(sessionToken ? { sessionToken } : {}),
  }
}

let cached: Config | undefined

/**
 * What the whole deployment is told, whichever site a request is for. Where
 * a site is — its issuer, its passkey domain, the address its email comes
 * from — is the request's: see `site.ts`.
 */
export const getConfig = (): Config => {
  if (cached) return cached

  const smtpUrl = env('FG_ID_SMTP_URL')
  // Resend's Vercel integration sets these, as Neon's sets DATABASE_URL: the
  // key, and the domain it may send from.
  const resendApiKey = smtpUrl ? undefined : env('RESEND_API_KEY')

  const rotationDays = Number(env('FG_ID_KEY_ROTATION_DAYS') ?? 30)
  if (!Number.isFinite(rotationDays) || rotationDays <= 0) {
    throw new ConfigError('FG_ID_KEY_ROTATION_DAYS must be a positive number of days')
  }

  const named = env('FG_ID_NAME') ? parseName(env('FG_ID_NAME'), 'FG_ID_NAME') : undefined

  cached = {
    mount: mountPath(),
    // Asked each time, as `brand/` is there to be changed in development.
    get brand() {
      return named ?? deploymentBrand().name ?? { name: 'FairGarden', names: {} }
    },
    databaseUrl: env('FG_ID_DATABASE_URL') ?? env('DATABASE_URL') ?? env('POSTGRES_URL'),
    // Only for the embedded development database; not traced into a build.
    dataDir: path.resolve(/* turbopackIgnore: true */ env('FG_ID_DATA_DIR') ?? path.join('.data', 'id')),
    embeddedDatabasePort: Number(env('FG_ID_EMBEDDED_DATABASE_PORT') ?? 54310),
    email: {
      from: env('FG_ID_EMAIL_FROM'),
      smtpUrl,
      resendApiKey,
      resendDomain: resendApiKey ? env('RESEND_EMAIL_DOMAIN') : undefined,
      forceMock: env('FG_ID_MOCK_EMAIL') === 'true',
    },
    passkeys: {
      rpId: env('FG_ID_PASSKEY_RP_ID'),
      origins: list(env('FG_ID_PASSKEY_ORIGINS')),
    },
    secrets: secretsOf('FG_ID_SECRET'),
    setupKey: env('FG_SETUP_KEY'),
    operatorToken: env('FG_OPERATOR_TOKEN'),
    keys: {
      jwks: parseJwks(env('FG_ID_JWKS')),
      cookieSecrets: env('FG_ID_COOKIE_SECRETS') ? list(env('FG_ID_COOKIE_SECRETS')) : undefined,
      rotationDays,
    },
    policy: policySettings(),
    policyLog: {
      retentionDays: Number(env('FG_ID_POLICY_LOG_RETENTION_DAYS') ?? 400),
      stdout: env('FG_ID_POLICY_LOG_STDOUT') === 'true',
    },
    storage: {
      // A store connected on Vercel sets one or the other.
      blob: Boolean(env('BLOB_READ_WRITE_TOKEN') ?? env('BLOB_STORE_ID')),
      s3: s3Settings(),
      embeddedPort: Number(env('FG_ID_EMBEDDED_S3_PORT') ?? 54311),
    },
  }
  return cached
}
