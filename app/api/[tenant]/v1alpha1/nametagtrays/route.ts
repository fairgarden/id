import { serve } from '@fairgarden/id/lib/server/api'
import { listNameTagTrays } from '@fairgarden/id/lib/server/api-name-tags'

export const GET = serve(listNameTagTrays)
