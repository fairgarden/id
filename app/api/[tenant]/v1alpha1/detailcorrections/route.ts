import { serve } from '@fairgarden/id/lib/server/api'
import { createDetailCorrection } from '@fairgarden/id/lib/server/api-details'

export const POST = serve(createDetailCorrection)
