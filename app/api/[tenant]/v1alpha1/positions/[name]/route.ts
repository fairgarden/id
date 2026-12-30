import { serve } from '@fairgarden/id/lib/server/api'
import { readOnePosition } from '@fairgarden/id/lib/server/api-position-keeping'

export const GET = serve(readOnePosition)
