import { serve } from '@fairgarden/id/lib/server/api'
import { listDetailEvents } from '@fairgarden/id/lib/server/api-details'

export const GET = serve(listDetailEvents)
