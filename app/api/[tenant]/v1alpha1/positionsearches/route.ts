import { serve } from '@fairgarden/id/lib/server/api'
import { createPositionSearch } from '@fairgarden/id/lib/server/api-position-keeping'

export const POST = serve(createPositionSearch)
