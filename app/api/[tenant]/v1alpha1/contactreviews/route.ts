import { serve } from '@fairgarden/id/lib/server/api'
import { createContactReview } from '@fairgarden/id/lib/server/api-contacts'

export const POST = serve(createContactReview)
