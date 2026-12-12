import { serve } from '@fairgarden/id/lib/server/api'
import { createAccountEmailProof } from '@fairgarden/id/lib/server/api-account'

export const POST = serve(createAccountEmailProof)
