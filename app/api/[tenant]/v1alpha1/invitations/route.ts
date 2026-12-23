import { serve } from '@fairgarden/id/lib/server/api'
import { createInvitation } from '@fairgarden/id/lib/server/api-invitations'

export const POST = serve(createInvitation)
