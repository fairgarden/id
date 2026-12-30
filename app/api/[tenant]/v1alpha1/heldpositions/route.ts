import { serve } from '@fairgarden/id/lib/server/api'
import { listHeldPositions } from '@fairgarden/id/lib/server/api-position-keeping'

export const GET = serve(listHeldPositions)
