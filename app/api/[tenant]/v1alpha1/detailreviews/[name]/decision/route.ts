import { serve } from '@fairgarden/id/lib/server/api'
import { createDetailDecision } from '@fairgarden/id/lib/server/api-details'

export const POST = serve(createDetailDecision)
