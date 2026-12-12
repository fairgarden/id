import { serve } from '@fairgarden/id/lib/server/api'
import { createInteractionIdentification } from '@fairgarden/id/lib/server/api-interactions'

export const POST = serve(createInteractionIdentification)
