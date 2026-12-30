import { serve } from '@fairgarden/id/lib/server/api'
import { listPositions } from '@fairgarden/id/lib/server/api-position-keeping'

export const GET = serve(listPositions)
