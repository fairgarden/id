import { serve } from '@fairgarden/id/lib/server/api'
import { listDetailLocks } from '@fairgarden/id/lib/server/api-details'

export const GET = serve(listDetailLocks)
