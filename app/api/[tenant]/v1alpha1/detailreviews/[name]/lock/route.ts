import { serve } from '@fairgarden/id/lib/server/api'
import { createDetailLock } from '@fairgarden/id/lib/server/api-details'

export const POST = serve(createDetailLock)
