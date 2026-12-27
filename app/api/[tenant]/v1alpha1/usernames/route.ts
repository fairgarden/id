import { serve } from '@fairgarden/id/lib/server/api'
import { createUsername } from '@fairgarden/id/lib/server/api-usernames'

export const POST = serve(createUsername)
