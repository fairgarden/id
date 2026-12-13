import { serve } from '@fairgarden/id/lib/server/api'
import { createKeyRotation } from '@fairgarden/id/lib/server/api-operator'

export const POST = serve(createKeyRotation)
