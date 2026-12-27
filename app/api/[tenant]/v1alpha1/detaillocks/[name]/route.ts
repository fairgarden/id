import { serve } from '@fairgarden/id/lib/server/api'
import { deleteDetailLock, readDetailLock } from '@fairgarden/id/lib/server/api-details'

export const GET = serve(readDetailLock)
export const DELETE = serve(deleteDetailLock)
