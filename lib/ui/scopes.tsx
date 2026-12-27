import type { ReactNode } from 'react'
import { Locale } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/_locales'

/**
 * This service's own scopes in the page's language. One another service
 * supplies has the title the API gives it, as nobody here could have
 * translated it.
 */
const OWN: Record<string, { title: ReactNode; description: ReactNode | ((client: string) => ReactNode) }> = {
  openid: { title: <Locale.ScopeOpenid />, description: <Locale.ScopeOpenid.Description /> },
  email: { title: <Locale.ScopeEmail />, description: <Locale.ScopeEmail.Description /> },
  email_shown: { title: <Locale.ScopeEmailShown />, description: (client) => <Locale.ScopeEmailShown.Description client={client} /> },
  profile: { title: <Locale.ScopeProfile />, description: <Locale.ScopeProfile.Description /> },
  legal_name: { title: <Locale.ScopeLegalName />, description: <Locale.ScopeLegalName.Description /> },
  phone: { title: <Locale.ScopePhone />, description: <Locale.ScopePhone.Description /> },
  phone_shown: { title: <Locale.ScopePhoneShown />, description: (client) => <Locale.ScopePhoneShown.Description client={client} /> },
  address: { title: <Locale.ScopeAddress />, description: <Locale.ScopeAddress.Description /> },
  residential_address: {
    title: <Locale.ScopeResidentialAddress />,
    description: <Locale.ScopeResidentialAddress.Description />,
  },
  offline_access: { title: <Locale.ScopeOfflineAccess />, description: <Locale.ScopeOfflineAccess.Description /> },
}

export const scopeTitle = ({ name, title }: { name: string; title: string }): ReactNode => OWN[name]?.title ?? title

/** `client` is the service that asks: some let the people who use it see something. */
export const scopeDescription = ({ name, description }: { name: string; description: string }, client: string): ReactNode => {
  const own = OWN[name]?.description
  return typeof own === 'function' ? own(client) : (own ?? description)
}
