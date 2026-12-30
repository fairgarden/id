import { serve } from '@fairgarden/id/lib/server/api'
import { createPositionReview } from '@fairgarden/id/lib/server/api-positions'

export const POST = serve(createPositionReview)
