import * as z from 'zod'
import { API_GROUP, API_VERSION, GROUP_VERSION } from '@fairgarden/id/lib/api/group'
import { ClaimsReview, registry, Status } from '@fairgarden/id/lib/api/schemas'
import { sessionRoutes } from './api-account.ts'
import { brandRoutes } from './api-brand.ts'
import { contactRoutes } from './api-contacts.ts'
import { detailRoutes } from './api-details.ts'
import { errorResponse, json } from './api-http.ts'
import { interactionRoutes } from './api-interactions.ts'
import { invitationRoutes } from './api-invitations.ts'
import { nameTagRoutes } from './api-name-tags.ts'
import { operatorRoutes } from './api-operator.ts'
import { policyRoutes } from './api-policy.ts'
import { positionKeepingRoutes } from './api-position-keeping.ts'
import { positionRoutes } from './api-positions.ts'
import type { Route } from './api-route.ts'
import { siteOf, type Params } from './api-serve.ts'
import { usernameRoutes } from './api-usernames.ts'
import type { Site } from './site.ts'

/**
 * The REST API, served Kubernetes style by route files under
 * `app/api/[tenant]/` — every site has its own, and the tenant goes after
 * `/api` (see `@fairgarden/indicators`), so the public paths are these:
 *
 * - `/api` and `/api/v1alpha1` for discovery
 * - `/api/v1alpha1/<resource>[/<name>[/<subresource>]]` for objects
 * - `/api/openapi/v3` for the OpenAPI document
 *
 * Each route file exports `serve(<route>)` for its methods; the routes
 * themselves, and what the OpenAPI document says about them, are in
 * `api-interactions.ts`, `api-account.ts`, `api-details.ts`,
 * `api-name-tags.ts`, `api-policy.ts`, `api-brand.ts`, `api-contacts.ts`,
 * `api-positions.ts`, `api-position-keeping.ts` and `api-operator.ts`.
 */

export { serve } from './api-serve.ts'

export const ROUTES: Route[] = [
  ...interactionRoutes,
  ...sessionRoutes,
  ...detailRoutes,
  ...nameTagRoutes,
  ...policyRoutes,
  ...brandRoutes,
  ...operatorRoutes,
  ...invitationRoutes,
  ...usernameRoutes,
  ...contactRoutes,
  ...positionRoutes,
  ...positionKeepingRoutes,
]

/** The kind each resource and subresource is about, for discovery. */
const KINDS: Record<string, string> = {
  interactions: 'Interaction',
  'interactions/identification': 'Identification',
  'interactions/emailchallenge': 'EmailChallenge',
  'interactions/passkeychallenge': 'PasskeyChallenge',
  'interactions/login': 'Login',
  'interactions/account': 'Account',
  'interactions/passkeys': 'Passkey',
  'interactions/consent': 'Consent',
  sessions: 'Session',
  accounts: 'Account',
  'accounts/emailchallenge': 'EmailChallenge',
  'accounts/emailproof': 'EmailProof',
  passkeys: 'Passkey',
  passkeychallenges: 'PasskeyChallenge',
  grants: 'Grant',
  mockmessages: 'MockMessage',
  policydecisions: 'PolicyDecision',
  policies: 'Policy',
  'policies/bundle': 'Policy',
  brands: 'Brand',
  keyrotations: 'KeyRotation',
  invitations: 'Invitation',
  contactreviews: 'ContactReview',
  contactuses: 'ContactUse',
  detailrequests: 'DetailRequest',
  detailevents: 'DetailEvent',
  detailaccess: 'DetailAccess',
  detailreviews: 'DetailReview',
  'detailreviews/decision': 'DetailDecision',
  'detailreviews/lock': 'DetailLock',
  detaillocks: 'DetailLock',
  detailrecords: 'DetailRecord',
  detailcorrections: 'DetailCorrection',
  nametagsearches: 'NameTagSearch',
  nametagbatches: 'NameTagBatch',
  'nametagbatches/chip': 'NameTagChip',
  nametagtrays: 'NameTagTray',
  nametags: 'NameTag',
  positions: 'Position',
  heldpositions: 'HeldPosition',
  positionsearches: 'PositionSearch',
  positionholders: 'PositionHolder',
  'positionholders/ending': 'PositionEnding',
  waitingpositions: 'WaitingPosition',
  positionassignments: 'PositionAssignment',
  electionresults: 'ElectionResult',
  positionreviews: 'PositionReview',
  foundingpositions: 'FoundingPositions',
}

/**
 * Where procedure says which version of the organization's policy is in force.
 * Not one of `ROUTES`: it is `@fairgarden/policy`'s to answer, and the same at
 * every service. See `policy-deliveries.ts`.
 */
const POLICY_DELIVERIES = {
  group: 'policy.fairgarden.org',
  version: 'v1alpha1',
  kind: 'PolicyDelivery',
}

/** `interactions/{name}/login` -> `interactions/login` */
const resourceOf = (route: Route) => route.path.replace('/{name}', '')

/** A route handler that answers the same for every site this deployment serves, and 404 for any other. */
const forSite =
  (answer: (site: Site) => Response) =>
  async (request: Request, { params }: { params: Params }): Promise<Response> => {
    try {
      return answer(await siteOf(request, (await params) ?? {}))
    } catch (error) {
      return errorResponse(error)
    }
  }

/** `GET /api`: the versions served. */
export const apiVersions = forSite(() =>
  json(200, { apiVersion: 'v1', kind: 'APIVersions', versions: [API_VERSION] })
)

/** `GET /api/<version>`: the resources, and what can be done to each. */
export const apiResources = forSite(() => resourceList())

export const resourceList = () => {
  const verbs = new Map<string, Set<string>>()
  for (const route of ROUTES) {
    const name = resourceOf(route)
    if (!verbs.has(name)) verbs.set(name, new Set())
    verbs.get(name)!.add(route.verb)
  }
  return json(200, {
    apiVersion: 'v1',
    kind: 'APIResourceList',
    groupVersion: GROUP_VERSION,
    resources: [
      ...[...verbs].map(([name, resourceVerbs]) => ({
        name,
        singularName: name.includes('/') ? '' : (KINDS[name]?.toLowerCase() ?? ''),
        namespaced: false,
        group: API_GROUP,
        version: API_VERSION,
        kind: KINDS[name] ?? '',
        verbs: [...resourceVerbs],
      })),
      { name: 'policydeliveries', singularName: 'policydelivery', namespaced: false, ...POLICY_DELIVERIES, verbs: ['create'] },
    ],
  })
}

const ref = (schema: z.ZodType) => {
  const id = registry.get(schema)?.id
  return id ? { $ref: `#/components/schemas/${id}` } : z.toJSONSchema(schema)
}

const SECURITY: Record<Route['security'], Array<Record<string, string[]>>> = {
  session: [{ session: [] }],
  interaction: [{ interaction: [] }],
  operator: [{ operator: [] }],
  service: [{ serviceToken: [] }],
  none: [],
}

/** `GET /api/openapi/v3`: the OpenAPI 3.1 document. */
export const openApiDocument = forSite((site) => describeApi(site))

export const describeApi = (site: Pick<Site, 'name' | 'issuer'>) => {
  const brand = { name: site.name }
  const { issuer } = site
  const { schemas } = z.toJSONSchema(registry, {
    uri: (id) => `#/components/schemas/${id}`,
    unrepresentable: 'any',
  }) as { schemas: Record<string, Record<string, unknown>> }
  for (const schema of Object.values(schemas)) {
    delete schema.$schema
    delete schema.$id
  }

  const paths: Record<string, Record<string, unknown>> = {}
  for (const route of ROUTES) {
    const path = `/api/${API_VERSION}/${route.path}`
    paths[path] ??= {}
    paths[path][route.method.toLowerCase()] = {
      operationId: route.operationId,
      summary: route.summary,
      ...(route.description ? { description: route.description } : {}),
      tags: [resourceOf(route).split('/')[0]],
      ...(route.path.includes('{name}')
        ? { parameters: [{ name: 'name', in: 'path', required: true, schema: { type: 'string' } }] }
        : {}),
      ...(route.body
        ? {
            requestBody: {
              required: true,
              content: Object.fromEntries(
                (route.contentTypes ?? ['application/json']).map((type) => [
                  type,
                  { schema: ref(route.body!) },
                ])
              ),
            },
          }
        : {}),
      responses: {
        ...Object.fromEntries(
          Object.entries(route.responses).map(([code, response]) => [
            code,
            {
              description: response.description,
              ...(response.schema
                ? { content: { 'application/json': { schema: ref(response.schema) } } }
                : {}),
              ...(response.contentType
                ? { content: { [response.contentType]: { schema: { type: 'string', format: 'binary' } } } }
                : {}),
            },
          ])
        ),
        default: {
          description: 'An error',
          content: { 'application/json': { schema: ref(Status) } },
        },
      },
      security: SECURITY[route.security],
      'x-kubernetes-action': route.verb,
      'x-kubernetes-group-version-kind': {
        group: API_GROUP,
        version: API_VERSION,
        kind: KINDS[resourceOf(route)] ?? '',
      },
    }
  }

  const delivery = { 'application/json': { schema: { type: 'object', description: 'A `PolicyDelivery` of `policy.fairgarden.org/v1alpha1`' } } }
  paths[`/api/${API_VERSION}/policydeliveries`] = {
    post: {
      operationId: 'createPolicyDelivery',
      summary: 'Say which version of the organization’s policy is in force',
      description:
        'Called by procedure when something is adopted. This service fetches the policy from there, with the same token, and answers once it has kept it.',
      tags: ['policydeliveries'],
      requestBody: { required: true, content: delivery },
      responses: {
        200: { description: 'What this service has now, in `response`', content: delivery },
        default: { description: 'An error', content: { 'application/json': { schema: ref(Status) } } },
      },
      security: [{ policyDeliveryToken: [] }],
      'x-kubernetes-action': 'create',
      'x-kubernetes-group-version-kind': POLICY_DELIVERIES,
    },
  }

  return json(200, {
    openapi: '3.1.0',
    info: {
      title: `${brand.name} identity API`,
      version: API_VERSION,
      description:
        'Signing in, and what a person shares with each service. Resources follow Kubernetes API conventions; every error is a Status.',
    },
    servers: [{ url: issuer }],
    paths,
    webhooks: {
      claimsReview: {
        post: {
          summary: 'Supply claims this service does not keep',
          description:
            'Sent to a service enrolled with FG_ID_SERVICE_<NAME>_CLAIMS, at FG_ID_SERVICE_<NAME>_CLAIMS_ENDPOINT (default `<url>/api/v1alpha1/claimsreviews`), when a person releases one of its scopes to another service or is shown what they would release. Answer with the same object, with `response.uid` echoing `request.uid` and `response.claims` holding the claims. Verify the bearer token against this service’s JWKS: `typ` is `fg-claims-review+jwt`, `aud` is your client ID, and `jti` and `sub` match the request.',
          security: [{ claimsReviewToken: [] }],
          requestBody: {
            required: true,
            content: { 'application/json': { schema: ref(ClaimsReview) } },
          },
          responses: {
            200: {
              description: 'The claims',
              content: { 'application/json': { schema: ref(ClaimsReview) } },
            },
          },
        },
      },
    },
    components: {
      schemas,
      securitySchemes: {
        session: {
          type: 'apiKey',
          in: 'cookie',
          name: 'fg_id_session',
          description: 'Signed in to this service, in a browser.',
        },
        interaction: {
          type: 'apiKey',
          in: 'cookie',
          name: 'fg_id_interaction',
          description: 'The browser that started this sign-in.',
        },
        operator: {
          type: 'http',
          scheme: 'bearer',
          description: 'The deployment’s `FG_OPERATOR_TOKEN`: a random value set by whoever runs it, which works once.',
        },
        serviceToken: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: 'Signed by the service it is for, such as the one that keeps the membership, the one that delivers email and letters, or the one that keeps the meetings, with the key it signs in with, and checked against its keys: `typ` is what each operation says, such as `fg-invitation+jwt`, `iss` its client ID, `aud` this issuer, `sub` whom or what it is about, with a `jti`. It works once, within two minutes.',
        },
        policyDeliveryToken: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: 'Signed by procedure with the key it signs in to this service with, and checked against its `/auth/jwks`.',
        },
        claimsReviewToken: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: 'Signed by this service with its token signing key.',
        },
      },
    },
  })
}
