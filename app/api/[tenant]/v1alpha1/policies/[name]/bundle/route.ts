import { serve } from '@fairgarden/id/lib/server/api'
import { readPolicyBundle } from '@fairgarden/id/lib/server/api-policy'

export const GET = serve(readPolicyBundle)
