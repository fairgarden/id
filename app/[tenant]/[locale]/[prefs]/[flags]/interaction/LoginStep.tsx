'use client'

import { useEffect, useState, type ReactNode } from 'react'
import { Alert } from '@fairgarden/design/feedback/alert'
import { Button } from '@fairgarden/design/actions/button'
import { Field, FieldDescription, FieldError, FieldLabel } from '@fairgarden/design/forms/field'
import { Form, FormActions } from '@fairgarden/design/forms/form'
import { Input } from '@fairgarden/design/forms/input'
import type { EmailChallenge, Identification, Interaction } from '@fairgarden/id/lib/api/schemas'
import { ApiFailure, useApi, useMessageOf } from '@fairgarden/id/lib/client/api'
import { rememberPicked } from '@fairgarden/id/lib/client/language'
import { cancelPasskeyRequest, passkeyWasHere, wasCancelled } from '@fairgarden/id/lib/client/passkeys'
import { useLocale, useSetLocale } from '@fairgarden/id/lib/link'
import { LanguageSelect } from '@fairgarden/id/lib/ui/LanguageSelect'
import { Failure } from '@fairgarden/id/lib/ui/Failure'
import { Note, Page, Stack } from '@fairgarden/id/lib/ui/Page'
import { useText } from '@fairgarden/localization/locale'
import { Locale } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/_locales'
import { LocaleInteraction } from './_locales'
import type { GoOn } from './page'
import { cameTooLate, usePasskeySignIn } from './usePasskeySignIn'

/**
 * Who is signing in: an email address, which says what comes next. An account
 * with a passkey is asked for it, one without is sent a code, and an address
 * with no account gets one there and then.
 *
 * Someone with a passkey on this device need not type anything: the browser
 * offers it in the email field, and there is a button, which comes first in a
 * browser one was used in before. A new person has none yet, so elsewhere the
 * email field does.
 *
 * On a site nobody has opened yet, the first account takes the key that opens
 * it. Until that one has set the organization up, only it can sign in.
 */
export function LoginStep({
  interaction,
  path,
  canUsePasskeys,
  onSignedIn,
  goOn,
  onCodeSent,
  onSetUp,
  notice,
}: {
  interaction: Interaction
  path: (sub?: string) => string
  /** Whether this browser can. */
  canUsePasskeys: boolean
  /** With the address they had given, if they had. */
  onSignedIn: (interaction: Interaction, email?: string) => void
  goOn: GoOn
  /** A code was emailed there. */
  onCodeSent: (email: string) => Promise<void>
  /** There is an account with that address now, and they are signed in to it. */
  onSetUp: (email: string) => Promise<void>
  notice?: ReactNode
}) {
  const call = useApi()
  const messageOf = useMessageOf()
  const locale = useLocale()
  const setLocale = useSetLocale()
  const uid = interaction.metadata.name
  // To whoever has typed nothing yet. An account found to have one is asked for
  // it either way: it may have been added since this page was opened.
  const offered = canUsePasskeys && interaction.status.passkeySignIn
  const emailMissing = useText(LocaleInteraction.EmailMissing)
  const emailPlaceholder = useText(LocaleInteraction.EmailAddress.Placeholder)
  const keyMissing = useText(LocaleInteraction.SetupKeyMissing)
  const keyWrong = useText(LocaleInteraction.SetupKeyWrong)
  const refused = useText(LocaleInteraction.SetupRefused)
  // Whether somebody new can have an account, and what it takes.
  const { stage, setupKey } = interaction.status.site
  const anybody = stage === 'SetUp' || (stage === 'Unopened' && setupKey === 'NotAsked')
  const [busy, setBusy] = useState<'passkey' | 'email' | 'code'>()
  const [error, setError] = useState<string>()
  const [errors, setErrors] = useState<Record<string, string>>({})
  /** The address whose account has a passkey the browser has not given yet. */
  const [wanted, setWanted] = useState<string>()
  /** One was used in this browser before, so it is offered before anything is typed. */
  const [passkeyFirst, setPasskeyFirst] = useState(() => offered && passkeyWasHere())

  const passkeys = usePasskeySignIn({
    uid,
    path,
    onTaken: () => setBusy('passkey'),
    onSignedIn,
    onUnknown: () => setPasskeyFirst(false),
    onOfferFailed: async (failure) => {
      if (await goOn(failure)) return
      setError(messageOf(failure))
      setBusy(undefined)
    },
  })

  // Offered in the email field whenever there is one, which there is not while
  // they are asked for the passkey of the address they gave.
  useEffect(() => {
    void passkeys.offer()
    return passkeys.withdraw
    // Each time the field comes back.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wanted])
  useEffect(() => cancelPasskeyRequest, [])

  /** For the account of an address they gave, or for whichever they have. */
  const askForPasskey = async (email?: string) => {
    setError(undefined)
    setBusy('passkey')
    try {
      await passkeys.signIn(email)
    } catch (failure) {
      if (await goOn(failure, { email })) return
      if (!wasCancelled(failure)) setError(messageOf(failure))
      // Unless they moved on to the email, which cancelled this.
      setBusy((current) => (current === 'passkey' ? undefined : current))
      // Asking took the place of the offer in the email field.
      if (wasCancelled(failure) || cameTooLate(failure)) void passkeys.offer()
    }
  }

  const sendCode = async (email: string) => {
    setError(undefined)
    setBusy('code')
    passkeys.withdraw()
    cancelPasskeyRequest()
    try {
      await call<EmailChallenge>(path('emailchallenge'), { method: 'POST', body: { spec: { email } } })
      await onCodeSent(email)
    } catch (failure) {
      if (await goOn(failure, { email, sends: true })) return
      setError(messageOf(failure))
      setBusy(undefined)
    }
  }

  const identify = async (values: Record<string, unknown>) => {
    setError(undefined)
    setErrors({})
    const email = String(values.email ?? '').trim()
    if (!email) return setErrors({ email: emailMissing })
    const key = setupKey === 'Asked' ? String(values.setupKey ?? '').trim() : undefined
    // Asked again of whoever opened the site and has lost their way in: anybody else has none to give.
    if (key === '' && stage === 'Unopened') return setErrors({ setupKey: keyMissing })
    setBusy('email')
    try {
      const { status } = await call<Identification>(path('identification'), {
        method: 'POST',
        body: { spec: { email, ...(key ? { setupKey: key } : {}) } },
      })
      switch (status.next) {
        case 'SetUp':
          return await onSetUp(email)
        case 'EmailCode':
          return await onCodeSent(email)
        case 'Passkey':
          // A browser that cannot use one has nothing to ask for.
          if (!canUsePasskeys) return await sendCode(email)
          setWanted(email)
          return await askForPasskey(email)
      }
    } catch (failure) {
      if (await goOn(failure, { email, sends: true })) return
      if (failure instanceof ApiFailure && failure.field('spec.setupKey')) setErrors({ setupKey: keyWrong })
      else if (failure instanceof ApiFailure && failure.code === 403 && failure.field('spec.email')) setErrors({ email: refused })
      else if (failure instanceof ApiFailure && failure.field('spec.email')) setErrors({ email: messageOf(failure) })
      else setError(messageOf(failure))
      setBusy(undefined)
    }
  }

  const { client, issuer, loginHint } = interaction.spec

  const alert = error ? <Failure title={<LocaleInteraction.SignInFailed />}>{error}</Failure> : null

  const passkeyButton = (variant: 'solid' | 'outline') => (
    <Button
      variant={variant}
      size="lg"
      onClick={() => askForPasskey(wanted)}
      disabled={busy !== undefined}
      aria-busy={busy === 'passkey' || undefined}
    >
      {busy === 'passkey' ? <LocaleInteraction.Checking /> : <LocaleInteraction.UsePasskey />}
    </Button>
  )

  if (wanted) {
    return (
      <Page
        title={<LocaleInteraction.PasskeyWantedTitle />}
        lede={<LocaleInteraction.PasskeyWantedLede email={wanted} />}
      >
        {alert}
        <Stack row>
          {passkeyButton('solid')}
          <Button variant="text" size="lg" onClick={() => sendCode(wanted)} disabled={busy === 'code'}>
            {busy === 'code' ? <LocaleInteraction.Sending /> : <LocaleInteraction.EmailCode />}
          </Button>
        </Stack>
        <Stack row>
          <Button
            variant="text"
            onClick={() => {
              cancelPasskeyRequest()
              setWanted(undefined)
              setBusy(undefined)
              setError(undefined)
            }}
          >
            <LocaleInteraction.UseDifferentEmail />
          </Button>
        </Stack>
      </Page>
    )
  }

  return (
    <Page
      title={<LocaleInteraction.LoginTitle client={client.name} />}
      lede={anybody ? <LocaleInteraction.LoginLede issuer={issuer.name} /> : <LocaleInteraction.LoginLedeAccounts issuer={issuer.name} />}
    >
      {notice}
      {alert}
      {setupKey === 'Missing' ? (
        <Alert status="warning" statusLabel={<LocaleInteraction.StatusWarning />} title={<LocaleInteraction.SetupNoneTitle />}>
          <LocaleInteraction.SetupNone variable="FG_SETUP_KEY" />
        </Alert>
      ) : null}
      {stage === 'Opening' ? (
        <Note>
          <LocaleInteraction.SetupOpening />
        </Note>
      ) : null}
      {passkeyFirst ? <Stack>{passkeyButton('solid')}</Stack> : null}
      <Form errors={errors} onFormSubmit={identify} busy={busy === 'email'}>
        <Field name="email">
          <FieldLabel>
            <LocaleInteraction.EmailAddress />
          </FieldLabel>
          <Input
            type="email"
            // An address reads left to right in any language.
            dir="ltr"
            // What has the browser offer a passkey here: see `offer`.
            autoComplete={offered ? 'username webauthn' : 'username'}
            defaultValue={loginHint ?? ''}
            placeholder={emailPlaceholder}
            required
          />
          <FieldError />
        </Field>
        {setupKey === 'Asked' ? (
          <Field name="setupKey">
            <FieldLabel marker={stage === 'Unopened' ? undefined : <Locale.Optional />}>
              <LocaleInteraction.SetupKey />
            </FieldLabel>
            <Input dir="ltr" autoComplete="off" autoCapitalize="off" spellCheck={false} required={stage === 'Unopened'} />
            <FieldDescription>{stage === 'Unopened' ? <LocaleInteraction.SetupKeyNote /> : <LocaleInteraction.SetupKeyAgain />}</FieldDescription>
            <FieldError />
          </Field>
        ) : null}
        <FormActions>
          {offered && !passkeyFirst ? passkeyButton('outline') : null}
          <Button
            type="submit"
            size="lg"
            variant={passkeyFirst ? 'outline' : 'solid'}
            disabled={busy !== undefined}
            aria-busy={busy === 'email' || undefined}
          >
            {busy === 'email' ? <LocaleInteraction.Checking /> : <LocaleInteraction.Continue />}
          </Button>
        </FormActions>
      </Form>
      <Note>
        <LocaleInteraction.LoginNote client={client.name} />
      </Note>
      {/* For whoever picked one they cannot read. */}
      <LanguageSelect
        value={locale}
        disabled={busy !== undefined}
        onChange={(next) => {
          rememberPicked(uid, next)
          passkeys.withdraw()
          cancelPasskeyRequest()
          setLocale(next)
        }}
      />
    </Page>
  )
}
