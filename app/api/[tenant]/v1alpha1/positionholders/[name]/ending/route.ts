import { serve } from '@fairgarden/id/lib/server/api'
import { createPositionEnding } from '@fairgarden/id/lib/server/api-position-keeping'

export const POST = serve(createPositionEnding)
