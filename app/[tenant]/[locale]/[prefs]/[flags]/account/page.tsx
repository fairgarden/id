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
import { ApiFailure, useApi, useMessageOf } from '@fairgarden/id/lib/client/api'
import { useFollowChosenLocale } from '@fairgarden/id/lib/client/language'
import { dropToken, keptToken } from '@fairgarden/id/lib/client/verification'
import ThemeToggle from '@fairgarden/id/lib/theme'
import { Panel, Section, Stack } from '@fairgarden/id/lib/ui/Panel'
import { SignIn } from '@fairgarden/id/lib/ui/SignIn'
import { Locale } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/_locales'
import { LocaleAccount } from './_locales'
import { DecisionsSection } from './DecisionsSection'
import { PasskeyAlert } from './PasskeyAlert'
import { PasskeysSection } from './PasskeysSection'
import { ProfileSection } from './ProfileSection'
import { ServicesSection } from './ServicesSection'
import { VerifySection } from './VerifySection'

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
  // Signing in comes back to this page's one address, whatever language was
  // picked on the way.
  useFollowChosenLocale('/account')

  useEffect(() => {
    let active = true
    ;(async () => {
      try {
        const current = await call<Session>('sessions/current')
        if (!current.status.authenticated) {
          if (active) setSession(current)
          return
        }
        // A verification link opened before signing in. If it is for another
        // account, or is too old, the page still says what is left to do; if
        // there was no answer, it is there to try again.
        const token = keptToken()
        if (token) {
          const answered = await call('accounts/me/emailproof', { method: 'POST', body: { spec: { token } } }).then(
            () => true,
            (failure: unknown) => failure instanceof ApiFailure && (failure.code === 403 || failure.code === 410)
          )
          if (answered) dropToken()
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
  const reloadPasskeys = async () => {
    const current = await call<PasskeyList>('passkeys')
    setLoaded((before) => before && { ...before, passkeys: current })
  }
  const name = account.spec.displayName ?? account.status.email

  return (
    <Panel wide eyebrow={loaded.session.status.issuer.name} title={name} lede={account.status.email}>
      {account.status.emailVerified ? null : (
        <VerifySection
          account={account}
          onChanged={(updated) => setLoaded((before) => before && { ...before, account: updated })}
        />
      )}
      {passkeys.items.length === 0 ? <PasskeyAlert onAdded={reloadPasskeys} /> : null}
      <Section title={<LocaleAccount.YourDetails />}>
        <ProfileSection
          account={account}
          onSaved={(updated) => setLoaded({ ...loaded, account: updated })}
        />
      </Section>
      <Section title={<LocaleAccount.Passkeys />}>
        <PasskeysSection
          passkeys={passkeys.items}
          onChanged={reloadPasskeys}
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
