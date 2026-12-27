import { serve } from '@fairgarden/id/lib/server/api'
import { createNameTagChip } from '@fairgarden/id/lib/server/api-name-tags'

export const POST = serve(createNameTagChip)
