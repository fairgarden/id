import { serve } from '@fairgarden/id/lib/server/api'
import { createDetailRequest, listDetailRequests } from '@fairgarden/id/lib/server/api-details'

export const GET = serve(listDetailRequests)
export const POST = serve(createDetailRequest)
