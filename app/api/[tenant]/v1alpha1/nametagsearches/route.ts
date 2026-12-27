import { serve } from '@fairgarden/id/lib/server/api'
import { createNameTagSearch } from '@fairgarden/id/lib/server/api-name-tags'

export const POST = serve(createNameTagSearch)
