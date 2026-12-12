import { serve } from '@fairgarden/id/lib/server/api'
import { createAccountEmailChallenge } from '@fairgarden/id/lib/server/api-account'

export const POST = serve(createAccountEmailChallenge)
