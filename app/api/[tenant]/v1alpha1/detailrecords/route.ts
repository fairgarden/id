import { serve } from '@fairgarden/id/lib/server/api'
import { createDetailRecord } from '@fairgarden/id/lib/server/api-details'

export const POST = serve(createDetailRecord)
