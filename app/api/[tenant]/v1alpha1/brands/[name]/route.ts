import { serve } from '@fairgarden/id/lib/server/api'
import { readBrand } from '@fairgarden/id/lib/server/api-brand'

export const GET = serve(readBrand)
