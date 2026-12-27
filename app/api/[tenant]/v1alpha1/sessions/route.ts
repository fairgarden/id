import { serve } from '@fairgarden/id/lib/server/api'
import { deleteSessions } from '@fairgarden/id/lib/server/api-account'

export const DELETE = serve(deleteSessions)
