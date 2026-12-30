import { displayNameOf, nameFrom } from '@fairgarden/id/lib/display-name'
import { pronounsOf } from '@fairgarden/id/lib/gender'
import { languageOf } from '@fairgarden/id/lib/languages'
import type { Account } from './accounts.ts'
import { isLocalHost, SHOWN_SCOPES, suppliedBy, type Service } from './config.ts'
import type { Site } from './site.ts'
import { standingOf } from './usernames.ts'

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
    // Not `email` again: a service needs an address to write to from everybody, and that is no leave to show it.
    name: 'email_shown',
    title: 'Email address others can see',
    description: 'Other people who use the service will see it.',
    claims: ['email_shown'],
    sensitive: true,
    required: false,
  },
  {
    name: 'profile',
    title: 'Profile',
    description: 'Your name, your username if you have one, and how to address you: your language, gender and pronouns.',
    claims: ['name', 'nickname', 'preferred_username', 'locale', 'gender', 'pronouns', 'updated_at'],
    sensitive: false,
    required: false,
  },
  {
    // The one way it is told to anybody by somebody who prefers another.
    name: 'legal_name',
    title: 'Legal name',
    description: 'Your name as it is on your official documents.',
    claims: ['legal_name', 'legal_name_verified'],
    sensitive: true,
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
    name: 'phone_shown',
    title: 'Phone number others can see',
    description: 'Other people who use the service will see it.',
    claims: ['phone_number_shown'],
    sensitive: true,
    required: false,
  },
  {
    name: 'address',
    title: 'Mailing address',
    description: 'Where you receive post.',
    claims: ['address', 'address_verified'],
    sensitive: true,
    required: false,
  },
  {
    name: 'residential_address',
    title: 'Residential address',
    description: 'Where you live.',
    claims: ['residential_address', 'residential_address_verified'],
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

/** The scope of the service that keeps the membership, and its one claim: the positions somebody holds are said in it, which are kept here. */
export const MEMBERSHIP = 'membership'

/** What each scope lets a service know that this one keeps of somebody: beside who they are, and what another service says of them. */
export const OWN_CLAIMS: Readonly<Record<string, readonly string[]>> = Object.fromEntries(
  OWN.filter(({ name, claims }) => name !== 'openid' && claims.length > 0).map(({ name, claims }) => [name, claims])
)

/**
 * What lets a service show something of somebody to the other people who use
 * it. They are asked for these when they set out to show it, in a request that
 * asks for nothing else but who they are, and by no other: a service can list
 * them at every sign-in, to be told what still holds, and nobody is asked on
 * their way in. Not asked is not refused.
 */
const SHOWN: readonly string[] = SHOWN_SCOPES

export const isShowing = (scopes: readonly string[]): boolean =>
  scopes.some((scope) => SHOWN.includes(scope)) && scopes.every((scope) => scope === 'openid' || SHOWN.includes(scope))

/** Which of the scopes of a request somebody may be asked about in it. */
export const askedIn = (scopes: readonly string[]): string[] => scopes.filter((scope) => isShowing(scopes) || !SHOWN.includes(scope))

/** What a person is taken to share unless they say otherwise. Everything else, another service's included, is only ever their own yes. */
export const NOT_SENSITIVE: readonly string[] = OWN.filter(({ sensitive }) => !sensitive).map(({ name }) => name)

const titleCase = (value: string): string =>
  value
    .split(/[_.-]+/)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')

/** Every scope, this service's own and those the site's `services` supply. */
export const scopeCatalog = (services: Service[]): ScopeInfo[] => {
  const delegated = services.flatMap((service) =>
    Object.entries(suppliedBy(service)).map(
      ([name, claims]): ScopeInfo => ({
        name,
        // The positions somebody holds are kept here, and told with it.
        title: name === MEMBERSHIP ? 'Membership and positions' : titleCase(name),
        description: name === MEMBERSHIP ? `Your membership, which ${service.name} keeps, and the positions you hold.` : `Details ${service.name} keeps about you.`,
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
    case 'email_shown':
      return account.emailVerified ? [account.email] : []
    case 'legal_name':
      return [nameFrom(account.legalName)].filter((line) => line != null)
    case 'profile':
      return [displayNameOf(account), standingOf(account).username, languageOf(account.locale)?.name, account.gender, pronounsOf(account)].filter(
        (line) => line != null
      )
    case 'phone':
    case 'phone_shown':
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
