import { serve } from '@fairgarden/id/lib/server/api'
import { createNameTagLock, listDetailLocks } from '@fairgarden/id/lib/server/api-details'

export const GET = serve(listDetailLocks)
export const POST = serve(createNameTagLock)
