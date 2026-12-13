import { beginAccountSignIn } from '@fairgarden/id/lib/server/account-client'
import { atSite } from '@fairgarden/id/lib/server/site'

/** Sign in to the account here, and come back to `?page=`. */
export const GET = atSite(beginAccountSignIn)
