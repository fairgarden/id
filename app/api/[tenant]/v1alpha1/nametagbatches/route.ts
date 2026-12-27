import { serve } from '@fairgarden/id/lib/server/api'
import { createNameTagBatch, listNameTagBatches } from '@fairgarden/id/lib/server/api-name-tags'

export const GET = serve(listNameTagBatches)
export const POST = serve(createNameTagBatch)
