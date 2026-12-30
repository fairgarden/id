import { GROUP_VERSION } from '@fairgarden/id/lib/api/group'
import * as api from '@fairgarden/id/lib/api/schemas'
import { findAccountByEmail, normalizeEmail } from './accounts.ts'
import { defineRoute, type Route } from './api-route.ts'
import { db } from './db.ts'
import { ApiError } from './errors.ts'
import { replaceKeys } from './keys.ts'
import { operate } from './operator.ts'
import { positionsHere, refuseUntilKnown, titleIn } from './position-titles.ts'
import { changing, give, holdersNow, holdersToCome, positionSiteOf, untilOf, withoutMeetings, type Position } from './positions.ts'
import { KEY_USES } from './schema.ts'
import type { Site } from './site.ts'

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

/** A position by the name that the documents have for it, and called as they call it. */
const asSaid = async (site: Site, named: Position): Promise<Position> => {
  const here = await positionsHere(site)
  refuseUntilKnown(here)
  const { said, called } = here
  const id = called(named)
  return { id, title: titleIn(said, { ...named, id }) }
}

export const createPositionAssignment = defineRoute({
  method: 'POST',
  path: 'positionassignments',
  verb: 'create',
  operationId: 'createPositionAssignment',
  summary: 'Have somebody hold a position',
  description:
    'For a site where nobody can say who holds which position any more. Whoever has proven the address has the position from today on, also one that somebody is elected to. ' +
    'With `meetings: false` the organization keeps its meetings in no service of the site any more, and elected positions are written down here again until the next result of one comes. ' +
    'Authorized by `FG_OPERATOR_TOKEN`, sent as a bearer token, each value of which works once.',
  security: 'operator',
  body: api.PositionAssignmentCreate,
  responses: {
    201: { description: 'Done', schema: api.PositionAssignment },
    401: { description: 'Not the token this deployment has', schema: api.Status },
    403: { description: 'A token that was used already', schema: api.Status },
    404: { description: 'Nobody has proven that address, and the token not used', schema: api.Status },
    409: { description: 'They hold it already, and the token not used', schema: api.Status },
    503: { description: 'What the organization’s documents say of its positions can’t be found out right now, and the token not used', schema: api.Status },
  },
  async handle({ request, site }, { spec: { email: written, position: named, until = null, meetings } }) {
    const { tenant } = site
    const position = named && (await asSaid(site, named))
    const what = [...(position ? [`give somebody on ${tenant} the position ${position.title}`] : []), ...(meetings === false ? [`have the elected positions on ${tenant} written down by hand`] : [])].join(', and ')
    const holders = await operate(request, what, async (tx) => {
      await changing(tx, tenant)
      if (meetings === false) await withoutMeetings(tx, tenant)
      if (!position) return []
      const account = await findAccountByEmail(tx, tenant, normalizeEmail(written) ?? '')
      if (!account?.emailVerified) throw new ApiError(404, 'NotFound', `Nobody on ${tenant} has proven that ${written} is their address.`)
      if ((await holdersToCome(tx, tenant, position.id)).some((held) => held.account === account.id)) throw new ApiError(409, 'Conflict', `They hold the position ${position.title} already.`)
      await give(tx, tenant, { account: account.id, position, from: null, until, by: null })
      return holdersNow(tx, tenant, { accounts: [account.id] })
    })
    const body: api.PositionAssignment = {
      apiVersion: GROUP_VERSION,
      kind: 'PositionAssignment',
      metadata: { creationTimestamp: new Date().toISOString() },
      status: { holders: holders.map((held) => ({ account: held.account, from: held.from, until: untilOf(held), position: held.position })), meetings: (await positionSiteOf(await db(), tenant)).meetingsSince !== null },
    }
    return { status: 201, body }
  },
})

export const operatorRoutes: Route[] = [createKeyRotation, createPositionAssignment]
