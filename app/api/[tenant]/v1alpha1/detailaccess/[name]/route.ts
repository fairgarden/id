import { serve } from '@fairgarden/id/lib/server/api'
import { readDetailAccess } from '@fairgarden/id/lib/server/api-details'

export const GET = serve(readDetailAccess)
