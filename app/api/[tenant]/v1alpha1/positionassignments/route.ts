import { serve } from '@fairgarden/id/lib/server/api'
import { createPositionAssignment } from '@fairgarden/id/lib/server/api-operator'

export const POST = serve(createPositionAssignment)
