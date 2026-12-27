import { serve } from '@fairgarden/id/lib/server/api'
import { readDetailReview } from '@fairgarden/id/lib/server/api-details'

export const GET = serve(readDetailReview)
