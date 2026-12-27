import { serve } from '@fairgarden/id/lib/server/api'
import { readNameTagBatch } from '@fairgarden/id/lib/server/api-name-tags'

export const GET = serve(readNameTagBatch)
