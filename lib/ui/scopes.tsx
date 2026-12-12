import type { ReactNode } from 'react'
import { Locale } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/_locales'

/**
 * This service's own scopes in the page's language. One another service
 * supplies has the title the API gives it, as nobody here could have
 * translated it.
 */
const OWN: Record<string, { title: ReactNode; description: ReactNode }> = {
  openid: { title: <Locale.ScopeOpenid />, description: <Locale.ScopeOpenid.Description /> },
  email: { title: <Locale.ScopeEmail />, description: <Locale.ScopeEmail.Description /> },
  profile: { title: <Locale.ScopeProfile />, description: <Locale.ScopeProfile.Description /> },
  phone: { title: <Locale.ScopePhone />, description: <Locale.ScopePhone.Description /> },
  address: { title: <Locale.ScopeAddress />, description: <Locale.ScopeAddress.Description /> },
  residential_address: {
    title: <Locale.ScopeResidentialAddress />,
    description: <Locale.ScopeResidentialAddress.Description />,
  },
  offline_access: { title: <Locale.ScopeOfflineAccess />, description: <Locale.ScopeOfflineAccess.Description /> },
}

export const scopeTitle = ({ name, title }: { name: string; title: string }): ReactNode => OWN[name]?.title ?? title

export const scopeDescription = ({ name, description }: { name: string; description: string }): ReactNode =>
  OWN[name]?.description ?? description
