'use client'

import { useEffect } from 'react'
import { useSession } from '@fairgarden/id/lib/client/session'
import { useHref } from '@fairgarden/id/lib/link'
import { SignIn } from '@fairgarden/id/lib/ui/SignIn'

// Signing in always happens in an OIDC interaction; this page starts one for
// the account, or goes straight there when already signed in.
export default function Login() {
  const toHref = useHref()
  const authenticated = useSession().session?.status.authenticated
  useEffect(() => {
    if (authenticated) window.location.replace(toHref('/'))
  }, [authenticated, toHref])
  return <SignIn page="/" />
}
