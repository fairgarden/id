import { GROUP_VERSION } from '@fairgarden/id/lib/api/group'
import * as api from '@fairgarden/id/lib/api/schemas'
import { defineRoute, type Route } from './api-route.ts'
import { ApiError } from './errors.ts'
import { replaceKeys } from './keys.ts'
import { operate } from './operator.ts'
import { KEY_USES } from './schema.ts'

/** What whoever runs the deployment asks of it: see `operator.ts` for how they are known. */

export const createKeyRotation = defineRoute({
  method: 'POST',
  path: 'keyrotations',
  verb: 'create',
  operationId: 'createKeyRotation',
  summary: 'Replace keys before their time',
  description:
    'This site’s, or every site’s. The next ones are made when a site is next visited, published for a day and then used, and nobody notices. ' +
    'With `spec.retire`, for keys that may have leaked, they are gone at once, with whatever they signed: where cookies are among them, everyone signs in again. ' +
    'Authorized by `FG_OPERATOR_TOKEN`, sent as a bearer token, each value of which works once.',
  security: 'operator',
  body: api.KeyRotationCreate,
  responses: {
    201: { description: 'Replaced', schema: api.KeyRotation },
    401: { description: 'Not the token this deployment has', schema: api.Status },
    403: { description: 'A token that was used already', schema: api.Status },
    404: { description: 'No such keys, and the token not used', schema: api.Status },
  },
  async handle({ request, site }, { spec }) {
    const uses = KEY_USES.filter((use) => !spec.uses || spec.uses.includes(use))
    const { retire, allTenants } = spec
    const whose = allTenants ? 'every site' : site.tenant
    const replaced = await operate(
      request,
      `${retire ? 'retire' : 'rotate'} the ${uses.join(', ')} keys of ${whose}`,
      async (tx) => {
        const keys = await replaceKeys(tx, { tenant: allTenants ? undefined : site.tenant, uses, retire })
        if (keys.length === 0) throw new ApiError(404, 'NotFound', `There are no ${uses.join(', ')} keys of ${whose} yet.`)
        return keys
      }
    )
    const body: api.KeyRotation = {
      apiVersion: GROUP_VERSION,
      kind: 'KeyRotation',
      metadata: { creationTimestamp: new Date().toISOString() },
      spec: { uses, retire, allTenants },
      status: { replaced: replaced.map(({ tenant, use, kid }) => ({ tenant, use, name: kid })) },
    }
    return { status: 201, body }
  },
})

export const operatorRoutes: Route[] = [createKeyRotation]
