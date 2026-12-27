import { serve } from '@fairgarden/id/lib/server/api'
import { createAccountUsername } from '@fairgarden/id/lib/server/api-account'

export const POST = serve(createAccountUsername)
