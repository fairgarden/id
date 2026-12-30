import { serve } from '@fairgarden/id/lib/server/api'
import { createPositionHolder } from '@fairgarden/id/lib/server/api-position-keeping'

export const POST = serve(createPositionHolder)
