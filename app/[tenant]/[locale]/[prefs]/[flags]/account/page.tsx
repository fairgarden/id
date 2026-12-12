'use client'

import { useEffect, useState } from 'react'
import { Alert } from '@fairgarden/design/feedback/alert'
import { Button } from '@fairgarden/design/actions/button'
import type {
  Account,
  GrantList,
  PasskeyList,
  PolicyDecisionList,
  Session,
} from '@fairgarden/id/lib/api/schemas'
import { useApi, useMessageOf } from '@fairgarden/id/lib/client/api'
import ThemeToggle from '@fairgarden/id/lib/theme'
import { Panel, Section, Stack } from '@fairgarden/id/lib/ui/Panel'
import { SignIn } from '@fairgarden/id/lib/ui/SignIn'
import { Locale } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/_locales'
import { LocaleAccount } from './_locales'
import { DecisionsSection } from './DecisionsSection'
import { PasskeysSection } from './PasskeysSection'
import { ProfileSection } from './ProfileSection'
import { ServicesSection } from './ServicesSection'

interface Loaded {
  session: Session
  account: Account
  passkeys: PasskeyList
  grants: GrantList
  decisions: PolicyDecisionList
}

// What was decided when each service was answered; the consent screen asks too, while it is shown.
const DECISIONS = 'policydecisions?fieldSelector=spec.decision=release,spec.input.purpose=Consent&limit=10'

/**
 * Everything a person can see and change here: their details, their
 * passkeys, and what each service they signed in to may see.
 */
export default function AccountPage() {
  const call = useApi()
  const messageOf = useMessageOf()
  const [session, setSession] = useState<Session>()
  const [loaded, setLoaded] = useState<Loaded>()
  const [error, setError] = useState<string>()

  useEffect(() => {
    let active = true
    ;(async () => {
      try {
        const current = await call<Session>('sessions/current')
        if (!current.status.authenticated) {
          if (active) setSession(current)
          return
        }
        const [account, passkeys, grants, decisions] = await Promise.all([
          call<Account>('accounts/me'),
          call<PasskeyList>('passkeys'),
          call<GrantList>('grants'),
          call<PolicyDecisionList>(DECISIONS),
        ])
        if (!active) return
        setSession(current)
        setLoaded({ session: current, account, passkeys, grants, decisions })
      } catch (failure) {
        if (active) setError(messageOf(failure))
      }
    })()
    return () => {
      active = false
    }
  }, [call, messageOf])

  if (error) {
    return (
      <Panel title={<LocaleAccount.YourAccount />}>
        <Alert status="danger" statusLabel={<Locale.StatusError />} title={<Locale.LoadFailed />}>
          {error}
        </Alert>
      </Panel>
    )
  }
  if (session && !session.status.authenticated) return <SignIn session={session} />
  if (!loaded) return <Panel title={<LocaleAccount.YourAccount />} />

  const { account, passkeys, grants, decisions } = loaded
  const name = account.spec.displayName ?? account.status.email

  return (
    <Panel wide eyebrow={loaded.session.status.issuer.name} title={name} lede={account.status.email}>
      <Section title={<LocaleAccount.YourDetails />}>
        <ProfileSection
          account={account}
          onSaved={(updated) => setLoaded({ ...loaded, account: updated })}
        />
      </Section>
      <Section title={<LocaleAccount.Passkeys />}>
        <PasskeysSection
          passkeys={passkeys.items}
          onChanged={async () => setLoaded({ ...loaded, passkeys: await call<PasskeyList>('passkeys') })}
        />
      </Section>
      <Section title={<LocaleAccount.ConnectedServices />}>
        <ServicesSection
          grants={grants.items}
          onChanged={async () => setLoaded({ ...loaded, grants: await call<GrantList>('grants') })}
        />
      </Section>
      <Section title={<LocaleAccount.Decisions />}>
        <DecisionsSection decisions={decisions.items} />
      </Section>
      <Section title={<LocaleAccount.Appearance />}>
        <ThemeToggle />
      </Section>
      {loaded.session.status.signOutUrl ? (
        <Stack row>
          <Button render={<a href={loaded.session.status.signOutUrl} />} nativeButton={false}>
            <Locale.SignOut />
          </Button>
        </Stack>
      ) : null}
    </Panel>
  )
}
