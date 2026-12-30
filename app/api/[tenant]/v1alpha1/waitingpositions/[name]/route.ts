import { serve } from '@fairgarden/id/lib/server/api'
import { deleteWaitingPosition } from '@fairgarden/id/lib/server/api-position-keeping'

export const DELETE = serve(deleteWaitingPosition)
