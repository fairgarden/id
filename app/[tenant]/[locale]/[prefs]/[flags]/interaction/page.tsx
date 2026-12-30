'use client'

import { Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { usePathname, useSearchParams } from 'next/navigation'
import { Button } from '@fairgarden/design/actions/button'
import { Alert } from '@fairgarden/design/feedback/alert'
import type { Account, Interaction } from '@fairgarden/id/lib/api/schemas'
import { ApiFailure, isUnsettled, LESS_PATIENCE, useApi, useMessageOf } from '@fairgarden/id/lib/client/api'
import { pickedIn } from '@fairgarden/id/lib/client/language'
import { forgetPasskeyHere, rememberPasskeyHere, usePasskeySupport } from '@fairgarden/id/lib/client/passkeys'
import { genderOf } from '@fairgarden/id/lib/gender'
import type { LanguageTag } from '@fairgarden/id/lib/languages'
import { useChosenLocale } from '@fairgarden/id/lib/link'
import { Failure } from '@fairgarden/id/lib/ui/Failure'
import { Waiting } from '@fairgarden/id/lib/ui/NoScripts'
import { Page, Stack } from '@fairgarden/id/lib/ui/Page'
import { Locale } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/_locales'
import { LocaleInteraction } from './_locales'
import { CodeStep } from './CodeStep'
import { ConsentStep } from './ConsentStep'
import { LanguageStep } from './LanguageStep'
import { LoginStep } from './LoginStep'
import { PasskeyStep } from './PasskeyStep'
import { ProfileStep } from './ProfileStep'
import { WhoseStep, useStartAgain } from './WhoseStep'

/**
 * Which sign-in the address is of. From the address rather than the route,
 * which is the same for all of them: so the page is made while building, its
 * title and all, and there is no waiting for either (see `rewrites` in
 * next.config.ts).
 */
const useUid = (): string => /\/interaction\/([^/]+)\/?$/.exec(usePathname() ?? '')?.[1] ?? ''

/** The same address, however it was typed: the API keeps it in small letters. */
const sameEmail = (a: string, b: string | undefined) => a.toLowerCase() === b?.trim().toLowerCase()

/**
 * What a refused step has the sign-in asked for again to know: it, the address
 * it was about, whether a code may be on its way there because of it, and
 * whether their name may be kept.
 */
export type GoOn = (failure: unknown, step?: { email?: string; sends?: boolean; names?: boolean }) => Promise<'sent' | 'on' | undefined>

/** Whose a sign-in is, where the page can't take it for theirs: the address they gave, if another; and whether to ask only where no page would tell them. */
interface Doubt {
  typed?: string
  unlessTold?: boolean
}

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
  const [justSetUp, setJustSetUp] = useState(false)
  const [changingEmail, setChangingEmail] = useState(false)
  const [passkeyAnswered, setPasskeyAnswered] = useState(false)
  const [doubt, setDoubt] = useState<Doubt>()
  const canUsePasskeys = usePasskeySupport()
  const chosenLocale = useChosenLocale()
  const [moving, setMoving] = useState(false)
  /** What the emailed link has, while nobody knows what became of it. */
  const token = useRef<string>(null)

  const path = useCallback((sub?: string) => `interactions/${uid}${sub ? `/${sub}` : ''}`, [uid])

  /** The sign-in as it is, and first the link that they came by, where they did. */
  const open = async () => {
    let unsettled: unknown
    if (token.current) {
      try {
        const signedIn = await call<Interaction>(path('login'), {
          method: 'POST',
          body: { spec: { method: 'EmailLink', token: token.current, locale: pickedIn(uid) } },
        })
        token.current = null
        return setInteraction(signedIn)
      } catch (error) {
        if (error instanceof ApiFailure && error.code === 403) return setFailure(error)
        if (isUnsettled(error)) unsettled = error
        else {
          token.current = null
          setNotice(messageOf(error))
        }
      }
    }
    try {
      const now = await call<Interaction>(path())
      // What the link did is in the sign-in, heard of or not. If that is nothing, it is there to try again.
      if (unsettled && now.status.phase === 'LoginRequired') return setFailure(unsettled)
      token.current = null
      // Signed in to by something else than this page: whoever opens it, or the link was sent to, may be another.
      // Most often it is the same person, who opened the link twice, so they are asked only if nothing would say whose it is.
      if (now.status.phase === 'Authenticated') setDoubt({ unlessTold: true })
      setInteraction(now)
    } catch (error) {
      setFailure(error)
    }
  }
  useEffect(() => {
    token.current = search?.get('token') ?? null
    // Out of the address bar and history before anything else happens.
    if (token.current) window.history.replaceState(null, '', window.location.pathname)
    void open()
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
  const settled = phase === 'Authenticated' && Boolean(account?.legalName) && passkeySettled
  const asksWhose = phase === 'Authenticated' && doubt !== undefined && (settled || !doubt.unlessTold)
  const leaving = phase === 'Completed' || phase === 'Aborted' || phase === 'Restarted' || (settled && !asksWhose)

  useEffect(() => {
    if (leaving && interaction?.status.returnTo) window.location.assign(interaction.status.returnTo)
  }, [leaving, interaction])

  if (failure) return <Failed failure={failure} here={interaction !== undefined} onAgain={() => (setFailure(undefined), void open())} />
  if (!interaction || chosenLocale === undefined) return <Waiting title={<LocaleInteraction.SigningIn />} />

  const client = interaction.spec.client.name
  const issuer = interaction.spec.issuer.name
  const update = (next: Interaction) => {
    // The passkey they added to a new account went with it, and is no way in to be put first.
    if (next.status.phase === 'Restarted' && account?.signedInWith === null && account.passkeys > 0) forgetPasskeyHere()
    setNotice(undefined)
    setInteraction(next)
  }
  /**
   * The same where somebody is signed in to it now, and `email` is the address
   * they gave here. If it is for another, or that was only found by looking
   * and they gave none, they are asked before anything goes on.
   */
  const take = (next: Interaction, email: string | undefined, found = true) => {
    const { account, phase } = next.status
    const known = email ? sameEmail(account?.email ?? '', email) : !found
    if (phase === 'Authenticated' && interaction.status.phase === 'LoginRequired') setDoubt(known ? undefined : { typed: email })
    update(next)
  }
  const reload = async (email?: string) => take(await call<Interaction>(path()), email)
  const again = async () => {
    const now = await call<Interaction>(path())
    update(now)
    return now
  }
  /** They went on from a page that says whose it is. */
  const told = () => setDoubt(undefined)
  /** Their account says something else now: the rest of the sign-in, and what they have chosen in it, is as it was. */
  const changed = ({ spec: { legalName, preferredName, phoneNumber, gender, pronouns, locale }, status }: Account) =>
    setInteraction((current) => {
      if (!current?.status.account) return current
      const account = { ...current.status.account, legalName, preferredName, phoneNumber, gender, pronouns, locale, ...status }
      return { ...current, status: { ...current.status, account } }
    })

  /**
   * Go on from where the sign-in is, after a step was refused or never
   * answered, and say whether there was anywhere to go on to. The step may be
   * done, and only its answer lost, or done in another tab: then the same
   * again is refused each time, and so is not what to tell anybody to try.
   */
  const goOn: GoOn = async (failure, { email, sends = false, names = false } = {}) => {
    if (!isUnsettled(failure) && !(failure instanceof ApiFailure && [404, 409, 410, 429].includes(failure.code))) return undefined
    let now: Interaction
    try {
      now = await call<Interaction>(path(), { patience: LESS_PATIENCE })
    } catch (error) {
      // Over, by now: there is nothing here to try again.
      if (!(error instanceof ApiFailure) || ![403, 404, 410].includes(error.code)) return undefined
      setFailure(error)
      return 'on'
    }
    const [before, challenge] = [interaction.status, now.status.emailChallenge]
    const sent = challenge && (challenge.expiresTimestamp !== before.emailChallenge?.expiresTimestamp || (sends && sameEmail(challenge.email, email)))
    const named = names && now.status.account?.legalName && !before.account?.legalName
    if (now.status.phase === before.phase && !sent && !named) return undefined
    // The device's own question comes with an account just made, as it does when the answer that says so arrives.
    if (now.status.phase === 'Authenticated' && before.phase === 'LoginRequired' && now.status.account?.signedInWith === null) setJustSetUp(true)
    if (now.status.account?.signedInWith === 'Passkey') rememberPasskeyHere()
    if (sent) setChangingEmail(false)
    if (named) told()
    take(now, email)
    return sent ? 'sent' : 'on'
  }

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

  // To the same question, asked anew.
  if (phase === 'Restarted') return <Waiting title={<LocaleInteraction.SigningIn />} />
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

  if (asksWhose && account) return <WhoseStep account={account} typed={doubt.typed} path={path} onStarted={update} goOn={goOn} onGoOn={told} />

  switch (phase) {
    case 'LoginRequired': {
      const challenge = interaction.status.emailChallenge
      if (challenge && !changingEmail) {
        return (
          <CodeStep
            interaction={interaction}
            path={path}
            onSent={({ spec, status }) =>
              setInteraction((current) => current && { ...current, status: { ...current.status, emailChallenge: { mockMailbox: challenge.mockMailbox, ...spec, ...status } } })
            }
            onSignedIn={(next) => take(next, challenge.email, false)}
            goOn={goOn}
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
          onSignedIn={(next, email) => take(next, email, false)}
          goOn={goOn}
          onCodeSent={async (email) => {
            await reload(email)
            setChangingEmail(false)
          }}
          onSetUp={async (email) => {
            setJustSetUp(true)
            await reload(email)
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
              // They have it, whatever else can be heard of now.
              await reload().catch(() => undefined)
              told()
              setPasskeyAnswered(true)
            }}
            onSkip={() => {
              told()
              setPasskeyAnswered(true)
            }}
            onStarted={update}
            goOn={goOn}
            prompt={justSetUp}
          />
        )
      }
      return (
        <ProfileStep
          interaction={interaction}
          path={path}
          onSaved={(account) => {
            told()
            changed(account)
          }}
          onStarted={update}
          goOn={goOn}
        />
      )
    case 'ConsentRequired':
      return <ConsentStep interaction={interaction} path={path} onDecided={update} onChanged={changed} onAsk={again} goOn={goOn} />
    default:
      return <Waiting title={<LocaleInteraction.SigningIn />} />
  }
}

function Failed({
  failure,
  here,
  onAgain,
}: {
  failure: unknown
  /** Whether it was this browser's, so that what it is not any more is over. */
  here: boolean
  onAgain: () => void
}) {
  const messageOf = useMessageOf()
  const code = failure instanceof ApiFailure ? failure.code : 0
  if (code === 403 && !here) {
    return (
      <Page
        title={<LocaleInteraction.OtherBrowser />}
        lede={<LocaleInteraction.OtherBrowserLede />}
      />
    )
  }
  if (code === 403 || code === 404 || code === 410) {
    return (
      <Page
        title={<Locale.SignInEnded />}
        lede={<Locale.SignInEndedLede />}
      />
    )
  }
  return (
    <Page title={<Locale.SomethingWentWrong />}>
      <Failure title={<Locale.LoadFailed />}>{messageOf(failure)}</Failure>
      <Stack row>
        <Button variant="solid" size="lg" onClick={onAgain}>
          <Locale.TryAgain />
        </Button>
      </Stack>
    </Page>
  )
}

export default function InteractionPage() {
  return (
    // Until the browser has read the address: what is the same whatever it says.
    <Suspense fallback={<Waiting title={<LocaleInteraction.SigningIn />} />}>
      <InteractionFlow />
    </Suspense>
  )
}
