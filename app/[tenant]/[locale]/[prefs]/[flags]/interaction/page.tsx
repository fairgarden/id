'use client'

import { Suspense, useCallback, useEffect, useState } from 'react'
import { usePathname, useSearchParams } from 'next/navigation'
import { Alert } from '@fairgarden/design/feedback/alert'
import type { Account, Interaction } from '@fairgarden/id/lib/api/schemas'
import { ApiFailure, useApi, useMessageOf } from '@fairgarden/id/lib/client/api'
import { pickedIn } from '@fairgarden/id/lib/client/language'
import { usePasskeySupport } from '@fairgarden/id/lib/client/passkeys'
import { genderOf } from '@fairgarden/id/lib/gender'
import type { LanguageTag } from '@fairgarden/id/lib/languages'
import { useChosenLocale } from '@fairgarden/id/lib/link'
import { Page } from '@fairgarden/id/lib/ui/Page'
import { Locale } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/_locales'
import { LocaleInteraction } from './_locales'
import { CodeStep } from './CodeStep'
import { ConsentStep } from './ConsentStep'
import { LanguageStep } from './LanguageStep'
import { LoginStep } from './LoginStep'
import { PasskeyStep } from './PasskeyStep'
import { ProfileStep } from './ProfileStep'

/**
 * Which sign-in the address is of. From the address rather than the route,
 * which is the same for all of them: so the page is made while building, its
 * title and all, and there is no waiting for either (see `rewrites` in
 * next.config.ts).
 */
const useUid = (): string => /\/interaction\/([^/]+)\/?$/.exec(usePathname() ?? '')?.[1] ?? ''

/**
 * A sign-in, from the service asking to the service getting its answer.
 *
 * Everything here is the `Interaction` resource and its subresources: the
 * page shows whichever step its phase calls for, and follows
 * `status.returnTo` back to oidc-provider once there is nothing left to ask.
 *
 * Before any of it, a browser that was never told which language to use is
 * asked. A new account then needs only an address: it gets a passkey, a name
 * and a gender to address them by, and the address is proven when they get to
 * the email, sent once they are done.
 */
function InteractionFlow() {
  const call = useApi()
  const messageOf = useMessageOf()
  const uid = useUid()
  const search = useSearchParams()
  const [interaction, setInteraction] = useState<Interaction>()
  const [failure, setFailure] = useState<unknown>()
  const [notice, setNotice] = useState<string>()
  const [resendAfter, setResendAfter] = useState<string>()
  const [justSetUp, setJustSetUp] = useState(false)
  const [changingEmail, setChangingEmail] = useState(false)
  const [passkeyAnswered, setPasskeyAnswered] = useState(false)
  const canUsePasskeys = usePasskeySupport()
  const chosenLocale = useChosenLocale()
  const [moving, setMoving] = useState(false)

  const path = useCallback((sub?: string) => `interactions/${uid}${sub ? `/${sub}` : ''}`, [uid])

  useEffect(() => {
    const token = search?.get('token')
    ;(async () => {
      if (token) {
        // Out of the address bar and history before anything else happens.
        window.history.replaceState(null, '', window.location.pathname)
        try {
          const signedIn = await call<Interaction>(path('login'), {
            method: 'POST',
            body: { spec: { method: 'EmailLink', token, locale: pickedIn(uid) } },
          })
          setInteraction(signedIn)
          return
        } catch (error) {
          if (error instanceof ApiFailure && error.code === 403) return setFailure(error)
          setNotice(messageOf(error))
        }
      }
      try {
        setInteraction(await call<Interaction>(path()))
      } catch (error) {
        setFailure(error)
      }
    })()
    // Once, for the sign-in in the address bar.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uid])

  const phase = interaction?.status.phase
  const account = interaction?.status.account
  // Offered after any sign-in without one, whatever the account has elsewhere.
  // Not on a preview: whoever wants one there can add it from their account.
  const passkeySettled =
    account?.signedInWith === 'Passkey' ||
    passkeyAnswered ||
    !canUsePasskeys ||
    interaction?.spec.issuer.preview === true
  const leaving =
    phase === 'Completed' ||
    phase === 'Aborted' ||
    (phase === 'Authenticated' && Boolean(account?.legalName) && passkeySettled)

  useEffect(() => {
    if (leaving && interaction?.status.returnTo) window.location.assign(interaction.status.returnTo)
  }, [leaving, interaction])

  if (failure) return <Failed failure={failure} />
  if (!interaction || chosenLocale === undefined) return <Page title={<LocaleInteraction.SigningIn />} />

  const client = interaction.spec.client.name
  const issuer = interaction.spec.issuer.name
  const update = (next: Interaction) => {
    setNotice(undefined)
    setInteraction(next)
  }
  const reload = async () => update(await call<Interaction>(path()))
  /** Their account says something else now: the rest of the sign-in, and what they have chosen in it, is as it was. */
  const changed = ({ spec: { legalName, preferredName, phoneNumber }, status }: Account) =>
    setInteraction((current) => {
      if (!current?.status.account) return current
      const account = { ...current.status.account, legalName, preferredName, phoneNumber, ...status }
      return { ...current, status: { ...current.status, account } }
    })

  /**
   * Signing in takes the language picked on the way to it. Someone in their
   * account already has no sign-in to take it, so it is kept there and then,
   * before any service is told which they prefer.
   */
  const keepLocale = async (locale: LanguageTag) => {
    if (!account) return
    await call(phase === 'Authenticated' ? path('account') : 'accounts/me', {
      method: 'PATCH',
      merge: true,
      body: { spec: { locale } },
    }).catch(() => undefined)
  }

  if (leaving) {
    return (
      <Page
        title={
          phase === 'Aborted' ? (
            <LocaleInteraction.Cancelled />
          ) : (
            <LocaleInteraction.SignedIn gender={genderOf(account?.gender) ?? 'other'} />
          )
        }
        lede={<LocaleInteraction.Returning client={client} />}
      />
    )
  }

  // Still there once they have chosen, until the page in that language is: the
  // next step must not begin on a page about to be left.
  if (chosenLocale === null || moving) {
    return (
      <LanguageStep
        uid={uid}
        title={issuer}
        onMove={() => setMoving(true)}
        onChosen={keepLocale}
      />
    )
  }

  const alert = notice ? (
    <Alert
      status="warning"
      statusLabel={<LocaleInteraction.StatusWarning />}
      title={<LocaleInteraction.LinkFailed />}
    >
      {notice}
    </Alert>
  ) : null

  switch (phase) {
    case 'LoginRequired': {
      const challenge = interaction.status.emailChallenge
      if (challenge && !changingEmail) {
        return (
          <CodeStep
            interaction={interaction}
            path={path}
            resendAfter={resendAfter}
            onSent={(challenge) => setResendAfter(challenge.status.resendAfterTimestamp)}
            onSignedIn={update}
            onChangeEmail={() => setChangingEmail(true)}
            notice={alert}
          />
        )
      }
      return (
        <LoginStep
          interaction={interaction}
          path={path}
          canUsePasskeys={canUsePasskeys}
          onSignedIn={update}
          onCodeSent={async (after) => {
            setResendAfter(after)
            setChangingEmail(false)
            await reload()
          }}
          onSetUp={async () => {
            setJustSetUp(true)
            await reload()
          }}
          notice={alert}
        />
      )
    }
    case 'Authenticated':
      // A way back in first: whatever else goes wrong, they have an account.
      if (!passkeySettled) {
        return (
          <PasskeyStep
            interaction={interaction}
            path={path}
            onDone={async () => {
              await reload()
              setPasskeyAnswered(true)
            }}
            onSkip={() => setPasskeyAnswered(true)}
            prompt={justSetUp}
          />
        )
      }
      return <ProfileStep interaction={interaction} path={path} onSaved={reload} />
    case 'ConsentRequired':
      return <ConsentStep interaction={interaction} path={path} onDecided={update} onChanged={changed} />
    default:
      return <Page title={<LocaleInteraction.SigningIn />} />
  }
}

function Failed({ failure }: { failure: unknown }) {
  const messageOf = useMessageOf()
  const code = failure instanceof ApiFailure ? failure.code : 0
  if (code === 403) {
    return (
      <Page
        title={<LocaleInteraction.OtherBrowser />}
        lede={<LocaleInteraction.OtherBrowserLede />}
      />
    )
  }
  if (code === 404 || code === 410) {
    return (
      <Page
        title={<LocaleInteraction.Ended />}
        lede={<LocaleInteraction.EndedLede />}
      />
    )
  }
  return (
    <Page title={<Locale.SomethingWentWrong />}>
      <Alert status="danger" statusLabel={<Locale.StatusError />} title={<Locale.LoadFailed />}>
        {messageOf(failure)}
      </Alert>
    </Page>
  )
}

export default function InteractionPage() {
  return (
    // Until the browser has read the address: what is the same whatever it says.
    <Suspense fallback={<Page title={<LocaleInteraction.SigningIn />} />}>
      <InteractionFlow />
    </Suspense>
  )
}
