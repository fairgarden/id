import { serve } from '@fairgarden/id/lib/server/api'
import { listContactUses } from '@fairgarden/id/lib/server/api-contacts'

export const GET = serve(listContactUses)
