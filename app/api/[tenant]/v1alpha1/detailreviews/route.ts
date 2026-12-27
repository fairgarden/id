import { serve } from '@fairgarden/id/lib/server/api'
import { listDetailReviews } from '@fairgarden/id/lib/server/api-details'

export const GET = serve(listDetailReviews)
