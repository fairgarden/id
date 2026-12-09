import type { NextApiRequest, NextApiResponse } from 'next'
import { handleOidc } from '@fairgarden/id/lib/server/oidc'

// oidc-provider parses bodies itself, and answers every request it is given.
export const config = { api: { bodyParser: false, externalResolver: true } }

// Under the tenant, as every API route here is: `/oidc/auth` on a tenant's
// domain is `/api/host~acme.org/oidc/auth` by the time it reaches this.
export default function handler(req: NextApiRequest, res: NextApiResponse) {
  const path = req.query.path
  return handleOidc(req, res, Array.isArray(path) ? path : path ? [path] : [], req.query.tenant)
}
