import { serve } from '@fairgarden/id/lib/server/api'
import { patchNameTagTray } from '@fairgarden/id/lib/server/api-name-tags'

export const PATCH = serve(patchNameTagTray)
