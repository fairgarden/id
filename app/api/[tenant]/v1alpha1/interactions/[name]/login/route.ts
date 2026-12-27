import { serve } from '@fairgarden/id/lib/server/api'
import { createInteractionLogin, deleteInteractionLogin } from '@fairgarden/id/lib/server/api-interactions'

export const POST = serve(createInteractionLogin)
export const DELETE = serve(deleteInteractionLogin)
