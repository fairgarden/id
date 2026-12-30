import { serve } from '@fairgarden/id/lib/server/api'
import { createFoundingPositions } from '@fairgarden/id/lib/server/api-positions'

export const POST = serve(createFoundingPositions)
