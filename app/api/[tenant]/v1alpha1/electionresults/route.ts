import { serve } from '@fairgarden/id/lib/server/api'
import { createElectionResult } from '@fairgarden/id/lib/server/api-positions'

export const POST = serve(createElectionResult)
