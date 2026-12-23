import { pronounsOf } from '@fairgarden/id/lib/gender'
import { languageOf } from '@fairgarden/id/lib/languages'
import type { Account } from './accounts.ts'
import { isLocalHost, type Service } from './config.ts'
import type { Site } from './site.ts'

/**
 * What each scope releases, in the words a person is asked to agree to.
 *
 * A sensitive scope is never ticked for them on the consent screen: they
 * have to choose to share it, every time a new service asks. Scopes supplied
 * by another service are treated the same way, since the data is not ours to
 * hand out without being asked. The exception is what a service is no use
 * without, which is shown as always shared: see `isAlwaysShared`.
 */
export interface ScopeInfo {
  name: string
  title: string
  description: string
  claims: string[]
  sensitive: boolean
  /** Always granted; the service cannot work without it. */
  required: boolean
  /** The service that supplies the claims, for a delegated scope. */
  source: Service | undefined
}

const OWN: Array<Omit<ScopeInfo, 'source'>> = [
  {
    name: 'openid',
    title: 'Your account ID',
    description: 'Lets it recognise you when you come back.',
    // How they signed in: `pop` (and `mfa`) for a passkey, `otp` for email.
    claims: ['sub', 'amr', 'organizer'],
    sensitive: false,
    required: true,
  },
  {
    name: 'email',
    title: 'Email address',
    description: 'Your email address, once you have verified it.',
    claims: ['email', 'email_verified'],
    sensitive: false,
    required: false,
  },
  {
    name: 'profile',
    title: 'Profile',
    description: 'Your name, and how to address you: your language, gender and pronouns.',
    claims: ['name', 'locale', 'gender', 'pronouns', 'updated_at'],
    sensitive: false,
    required: false,
  },
  {
    name: 'phone',
    title: 'Phone number',
    description: 'Your phone number.',
    claims: ['phone_number', 'phone_number_verified'],
    sensitive: true,
    required: false,
  },
  {
    name: 'address',
    title: 'Mailing address',
    description: 'Where you receive post.',
    claims: ['address'],
    sensitive: true,
    required: false,
  },
  {
    name: 'residential_address',
    title: 'Residential address',
    description: 'Where you live.',
    claims: ['residential_address'],
    sensitive: true,
    required: false,
  },
  {
    name: 'offline_access',
    title: 'Stay connected',
    description: 'Keep access while you are not using it, until you remove it.',
    claims: [],
    sensitive: false,
    required: false,
  },
]

const titleCase = (value: string): string =>
  value
    .split(/[_.-]+/)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')

/** Every scope, this service's own and those the site's `services` supply. */
export const scopeCatalog = (services: Service[]): ScopeInfo[] => {
  const delegated = services.flatMap((service) =>
    Object.entries(service.claims).map(
      ([name, claims]): ScopeInfo => ({
        name,
        title: titleCase(name),
        description: `Details ${service.name} keeps about you.`,
        claims,
        sensitive: true,
        required: false,
        source: service,
      })
    )
  )
  return [...OWN.map((scope) => ({ ...scope, source: undefined })), ...delegated]
}

export const scopeInfo = (services: Service[], name: string): ScopeInfo =>
  scopeCatalog(services).find((scope) => scope.name === name) ?? {
    name,
    title: titleCase(name),
    description: 'Access the service asked for.',
    claims: [],
    sensitive: true,
    required: false,
    source: undefined,
  }

/**
 * Whether a service is given a scope without a choice of anything but not
 * signing in: the account ID, for every one of them, and whatever this one was
 * enrolled as requiring. What policy keeps from it, it is not given all the same.
 */
export const isAlwaysShared = (services: Service[], clientId: string, scope: string, available: ReadonlySet<string>): boolean =>
  scopeInfo(services, scope).required || (requiredBy(services, clientId).includes(scope) && available.has(scope))

/**
 * Whether the organization runs a service itself: it is on the site's own
 * domain, or one under it, as whatever a monolith mounts beside this is. What
 * a policy lets the organization's own services have can be more than anybody
 * else's: see `policy.ts`.
 */
export const isOurs = ({ tenant, base }: Pick<Site, 'tenant' | 'base'>, { url }: Pick<Service, 'url'>): boolean => {
  if (!url || !URL.canParse(url)) return false
  const { hostname, origin } = new URL(url)
  // Everything on one computer has the same host, whoever's it is.
  return origin === base || (!isLocalHost(hostname) && (hostname === tenant || hostname.endsWith(`.${tenant}`)))
}

/** The same of a client, by the name it signs in with. */
export const isOursById = (site: Pick<Site, 'tenant' | 'base'>, services: readonly Service[], id: string): boolean => services.some((service) => service.id === id && isOurs(site, service))

/** What a service was enrolled as requiring. */
export const requiredBy = (services: Service[], clientId: string): string[] => services.find(({ id }) => id === clientId)?.requires ?? []

/** oidc-provider's `claims` setting: which claims each scope releases. */
export const claimsByScope = (services: Service[]): Record<string, string[]> =>
  Object.fromEntries(
    scopeCatalog(services)
      .filter((scope) => scope.name !== 'offline_access')
      .map((scope) => [scope.name, scope.claims])
  )

/** What a person would be sharing, shown beside each scope on the consent screen. */
export const previewOwnScope = (scope: string, account: Account): string[] | undefined => {
  switch (scope) {
    case 'email':
      return account.emailVerified ? [account.email] : []
    case 'profile':
      return [account.name, languageOf(account.locale)?.name, account.gender, pronounsOf(account)].filter(
        (line) => line != null
      )
    case 'phone':
      return account.phoneNumber ? [account.phoneNumber] : []
    case 'address':
      return account.address?.formatted ? account.address.formatted.split('\n') : []
    case 'residential_address':
      return account.residentialAddress?.formatted
        ? account.residentialAddress.formatted.split('\n')
        : []
    default:
      return undefined
  }
}
