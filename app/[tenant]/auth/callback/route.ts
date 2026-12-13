import { finishAccountSignIn } from '@fairgarden/id/lib/server/account-client'
import { atSite } from '@fairgarden/id/lib/server/site'

/** Where the provider sends someone back to, signed in to the account. */
export const GET = atSite(finishAccountSignIn)
