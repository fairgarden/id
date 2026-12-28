import { GROUP_VERSION } from '@fairgarden/id/lib/api/group'
import * as api from '@fairgarden/id/lib/api/schemas'
import { displayNameOf } from '@fairgarden/id/lib/display-name'
import { findAccount, type Account, type StoredAddress } from './accounts.ts'
import { authorized } from './api-access.ts'
import { toApiLogo } from './api-brand.ts'
import { list } from './api-resources.ts'
import { defineRoute, type Route } from './api-route.ts'
import { serviceLogos } from './brand.ts'
import { clientNameIn } from './clients.ts'
import { THIS_SERVICE } from './config.ts'
import { contactUsesOf, isWrittenTo } from './contacts.ts'
import { db } from './db.ts'
import { ApiError } from './errors.ts'
import { isStillTheirs } from './passing.ts'
import { mayWrite, type HowItGoes } from './policy.ts'
import type { ContactDetail } from './schema.ts'
import { isOursById } from './scopes.ts'
import { signedByDelivery, WRITER_DAYS, WRITER_JWT_TYPE, writerOf } from './service-token.ts'

/**
 * Telling the service that delivers email and letters how to reach somebody,
 * for one thing at a time: what another service has for them, who is told
 * nothing of it. That is the one way anything of an account goes to a service
 * that the person did not agree to. It takes two signatures: of the service that
 * delivers, and of whichever has something for them. The organization's documents
 * say which services may, and the person sees which did.
 */

export const CONTACT_REVIEW_JWT_TYPE = 'fg-contact-review+jwt'

const WAYS: Record<api.ContactMethod, { how: HowItGoes; detail: ContactDetail }> = {
  Email: { how: 'email', detail: 'email' },
  Mail: { how: 'mail', detail: 'mailing_address' },
  CertifiedMail: { how: 'certified-mail', detail: 'mailing_address' },
  InPerson: { how: 'in-person', detail: 'residential_address' },
}
const DETAILS = { email: 'Email', mailing_address: 'MailingAddress', residential_address: 'ResidentialAddress' } as const satisfies Record<ContactDetail, api.ContactUse['spec']['detail']>

/** Where to write to somebody, where they said: and to no email address that may be somebody else's. */
const reachedAt = (account: Account, detail: ContactDetail): { email: string } | { address: Omit<StoredAddress, 'formatted'> } | undefined => {
  if (detail === 'email') return account.emailVerified ? { email: account.email } : undefined
  const kept = detail === 'mailing_address' ? account.address : account.residentialAddress
  if (!kept) return undefined
  const { formatted: _formatted, ...address } = kept
  return { address }
}

export const createContactReview = defineRoute({
  method: 'POST',
  path: 'contactreviews',
  verb: 'create',
  operationId: 'createContactReview',
  summary: 'Find out how to reach somebody, to deliver something to them',
  description:
    `For the service at \`FG_ID_DELIVERY_URL\`, and no other. Send a bearer JWT typed \`${CONTACT_REVIEW_JWT_TYPE}\`, signed with the key it signs in with: \`iss\` its client ID, \`aud\` this issuer, \`sub\` the account in \`spec.account\`, \`method\` that of the body, and a \`jti\`, within two minutes. ` +
    `\`spec.proof\` is what the service that writes to them signed itself, a JWT typed \`${WRITER_JWT_TYPE}\`: \`iss\` its URL, \`aud\` this issuer, \`sub\` the account, and a \`jti\`, for ${WRITER_DAYS} days at most. ` +
    'Nobody is asked whether it may. The organization’s documents say which services may have something sent to people, and each person sees which did, by which of their addresses and when last.',
  security: 'service',
  body: api.ContactReviewCreate,
  responses: {
    200: { description: 'What they go by, and what that one way of reaching them needs, where there is such a thing', schema: api.ContactReview },
    401: { description: 'Not signed by that service, or sent before', schema: api.Status },
    403: { description: 'The organization’s documents let nothing of that service’s be sent this way, no service signed that it writes to them, or the token says something else than the body', schema: api.Status },
    404: { description: 'There is no such account, where `details.kind` is `accounts`; otherwise there is no such site', schema: api.Status },
    409: { description: 'It passed to somebody else as this was asked: ask again', schema: api.Status },
    503: { description: 'The keys of the service that writes to them could not be read: ask again', schema: api.Status },
  },
  async handle(context, { spec }) {
    const { site, services } = context
    const { payload } = await signedByDelivery(context, {
      type: CONTACT_REVIEW_JWT_TYPE,
      prefix: 'contact',
      refusal: 'Only the service that delivers email and letters asks this, with a token signed by its own key.',
    })
    // The body says nothing the signed token does not.
    if (payload.sub !== spec.account || payload.method !== spec.method) throw new ApiError(403, 'Forbidden', 'This does not ask what its token says.')
    const from = await writerOf(site, services, spec)
    const database = await db()
    const account = await findAccount(database, site.tenant, spec.account)
    // In as many words, as a site that is not here is not found either, and that says nothing of anybody.
    if (!account) throw new ApiError(404, 'NotFound', 'There is no such account.', { kind: 'accounts', name: spec.account })
    const { how, detail } = WAYS[spec.method]
    // What this service writes to somebody about their account is no other service's.
    if (from !== THIS_SERVICE) {
      const { allowed, reason } = await mayWrite(site, { account: account.id, service: from, how, ours: isOursById(site, services, from) })
      if (!allowed) throw new ApiError(403, 'Forbidden', reason ?? 'Not allowed.')
    }
    const reached = reachedAt(account, detail)
    if (reached && from !== THIS_SERVICE && !(await isWrittenTo(database, account, from, detail))) {
      throw new ApiError(409, 'Conflict', 'This account became somebody else’s just now. Ask again.')
    }
    const body: api.ContactReview = {
      apiVersion: GROUP_VERSION,
      kind: 'ContactReview',
      spec: { account: spec.account, method: spec.method },
      status: { name: displayNameOf(account), ...reached },
    }
    return { status: 200, body }
  },
})

export const listContactUses = defineRoute({
  method: 'GET',
  path: 'contactuses',
  verb: 'list',
  operationId: 'listContactUses',
  summary: 'List which services had something sent to the signed-in person',
  description: 'By which of their addresses, and when last. What it was is for whoever sent it to say.',
  security: 'session',
  responses: { 200: { description: 'The last first', schema: api.ContactUseList } },
  async handle(context) {
    const { site, services, locale } = context
    const { account } = await authorized(context, 'list', 'contactuses', { owner: (me) => me.id })
    const [uses, logoOf] = await Promise.all([contactUsesOf(await db(), account), serviceLogos(site.tenant)])
    // The account may have passed on since it was asked whose it is, and this would be somebody else's.
    if (!(await isStillTheirs(await db(), site.tenant, account.id))) throw new ApiError(410, 'Gone', 'You were signed out. Sign in again.')
    const items = uses.map(({ service, detail, lastAt }): api.ContactUse => {
      const logo = logoOf(service)
      return {
        apiVersion: GROUP_VERSION,
        kind: 'ContactUse',
        metadata: { name: `${service}.${detail.replaceAll('_', '-')}` },
        spec: { service, detail: DETAILS[detail] },
        status: { displayName: clientNameIn({ site, services, locale }, service), logo: logo && toApiLogo(site, logo), lastTimestamp: lastAt.toISOString() },
      }
    })
    return { status: 200, body: list('ContactUseList', items) }
  },
})

export const contactRoutes: Route[] = [createContactReview, listContactUses]
