import { serve } from '@fairgarden/id/lib/server/api'
import { listNameTags } from '@fairgarden/id/lib/server/api-name-tags'

export const GET = serve(listNameTags)
