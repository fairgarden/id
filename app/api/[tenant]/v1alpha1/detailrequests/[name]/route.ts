import { serve } from '@fairgarden/id/lib/server/api'
import { deleteDetailRequest } from '@fairgarden/id/lib/server/api-details'

export const DELETE = serve(deleteDetailRequest)
