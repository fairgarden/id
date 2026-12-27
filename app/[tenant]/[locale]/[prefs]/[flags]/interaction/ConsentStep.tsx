'use client'

import { Fragment, useEffect, useRef, useState } from 'react'
import { Button } from '@fairgarden/design/actions/button'
import { Link as TextLink } from '@fairgarden/design/actions/link'
import { Tag } from '@fairgarden/design/feedback/tag'
import { Checkbox } from '@fairgarden/design/forms/checkbox'
import { CheckboxGroup } from '@fairgarden/design/forms/checkbox-group'
import type { Account, Interaction, ScopeRequest } from '@fairgarden/id/lib/api/schemas'
import { ApiFailure, useApi, useMessageOf } from '@fairgarden/id/lib/client/api'
import { plainDigits } from '@fairgarden/id/lib/client/digits'
import { useNameCheck } from '@fairgarden/id/lib/client/preferred-name'
import { nameFrom } from '@fairgarden/id/lib/display-name'
import { useText } from '@fairgarden/localization/locale'
import { pronounsOf } from '@fairgarden/id/lib/gender'
import { languageOf } from '@fairgarden/id/lib/languages'
import { Link } from '@fairgarden/id/lib/link'
import { Failure } from '@fairgarden/id/lib/ui/Failure'
import { Note, Page, Stack } from '@fairgarden/id/lib/ui/Page'
import { scopeDescription, scopeTitle } from '@fairgarden/id/lib/ui/scopes'
import { NameQuestion } from '@fairgarden/id/lib/ui/NameQuestion'
import { VerifySection } from '@fairgarden/id/lib/ui/VerifySection'
import { Locale } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/_locales'
import { LocaleInteraction } from './_locales'
import { KeptField, type Typing } from './KeptField'
import type { GoOn } from './page'
import { PreferredName } from './PreferredName'
import styles from './consent.module.css'

/**
 * What a service may see. Nothing sensitive, and nothing kept by another
 * service, is ticked for the person: they choose it, or it is not shared. What
 * the service is no use without says that it is always shared: they agree to
 * that by going on, or cancel.
 *
 * Somebody whose profile would share their legal name can give another there,
 * for their account to keep. What they typed there counts, saved first or not.
 *
 * With `consent.showing` they are not on their way in: they set out to have
 * the service show others something, and this is all it asks.
 */
export function ConsentStep({
  interaction,
  path,
  onDecided,
  onChanged,
  goOn,
}: {
  interaction: Interaction
  path: (sub?: string) => string
  onDecided: (interaction: Interaction) => void
  onChanged: (account: Account) => void
  goOn: GoOn
}) {
  const call = useApi()
  const messageOf = useMessageOf()
  const scopes = interaction.status.consent?.scopes ?? []
  const [chosen, setChosen] = useState<string[]>(() =>
    scopes
      // As they answered last time; otherwise nothing sensitive.
      .filter(
        (scope) =>
          scope.required ||
          scope.previously === 'granted' ||
          (scope.previously === null && scope.available && !scope.sensitive)
      )
      .map((scope) => scope.name)
  )
  const [busy, setBusy] = useState<'allow' | 'cancel' | Kept>()
  const [error, setError] = useState<string>()
  const [typed, setTyped] = useState({ preferredName: '', phoneNumber: '' })
  const [wrong, setWrong] = useState<{ field: Kept; message: string }>()
  const [kept, setKept] = useState<Kept>()
  const numberBox = useRef<HTMLElement>(null)
  const missing = { preferredName: useText(LocaleInteraction.PreferredNameMissing), phoneNumber: useText(LocaleInteraction.PhoneNumberWrong) }
  const use = useText(LocaleInteraction.UseName)
  const allowing = useText(LocaleInteraction.Allow)
  const check = useNameCheck()
  const { client } = interaction.spec
  const account = interaction.status.account
  const showing = interaction.status.consent?.showing === true

  // The button they pressed is gone: to the box it was for. A name says itself what came of it.
  useEffect(() => {
    if (kept === 'phoneNumber') numberBox.current?.focus()
  }, [kept])

  const given = { preferredName: nameFrom(typed.preferredName), phoneNumber: plainDigits(typed.phoneNumber).trim() || null }

  /** What is wrong with the name they typed, or whether to ask about it: then nothing is sent, and nothing of theirs shown in its place. */
  const stopsAtName = (action: string): boolean => {
    const { legalName = null, preferredName: before } = account ?? {}
    const fault = check.faultOf(typed.preferredName, { legalName, kept: before })
    if (!fault) return check.asksOf(typed.preferredName, { kept: before, action })
    check.forget()
    setWrong({ field: 'preferredName', message: fault })
    return true
  }

  /** Keep what they typed, and say whether it was. By the account this page is about, whoever has signed in here since. */
  const keep = async (field: Kept): Promise<boolean> => {
    try {
      onChanged(
        await call<Account>(`accounts/${account?.name}`, {
          method: 'PATCH',
          merge: true,
          body: { spec: { [field]: given[field] } },
        })
      )
      setTyped((before) => ({ ...before, [field]: '' }))
      return true
    } catch (failure) {
      // Which numbers it takes, the API says in English alone.
      const refused = field === 'phoneNumber' && failure instanceof ApiFailure && failure.code === 422
      setWrong({ field, message: refused ? missing.phoneNumber : messageOf(failure) })
      setBusy(undefined)
      return false
    }
  }

  /** A field under a box, for what the account does not have yet. */
  const typing = (field: Kept): Typing => ({
    typed: typed[field],
    onType: (value) => {
      setTyped((before) => ({ ...before, [field]: value }))
      // About what was there before; and a form with something wrong in it sends nothing.
      setWrong(undefined)
      if (field === 'preferredName') check.forget()
    },
    onKeep: async () => {
      setWrong(undefined)
      if (!given[field]) return setWrong({ field, message: missing[field] })
      if (field === 'preferredName' && stopsAtName(use)) return
      setBusy(field)
      if (!(await keep(field))) return
      setBusy(undefined)
      setKept(field)
    },
    error: wrong?.field === field ? wrong : undefined,
    question: field === 'preferredName' && check.asked?.action === use ? <NameQuestion asked={check.asked} /> : undefined,
    saving: busy === field,
    disabled: busy !== undefined,
  })

  const decide = async (allow: boolean) => {
    setError(undefined)
    setWrong(undefined)
    // They mean to show a number, and there is none.
    const none = scopes.some(({ name, available }) => name === 'phone_shown' && available && chosen.includes(name)) && !account?.phoneNumber && !given.phoneNumber
    if (allow && none) return setWrong({ field: 'phoneNumber', message: missing.phoneNumber })
    if (allow && stopsAtName(allowing)) return
    setBusy(allow ? 'allow' : 'cancel')
    // Typed, and not yet kept: or it would be their legal name that is shared after all.
    for (const field of ['preferredName', 'phoneNumber'] as const) {
      if (allow && given[field] && !(await keep(field))) return
    }
    try {
      onDecided(
        allow
          ? await call<Interaction>(path('consent'), {
              method: 'POST',
              body: { spec: { scopes: chosen } },
            })
          : await call<Interaction>(path(), { method: 'DELETE' })
      )
    } catch (failure) {
      if (await goOn(failure)) return
      setError(messageOf(failure))
      setBusy(undefined)
    }
  }

  const sharing = useText(LocaleInteraction.ConsentTitle, { client: client.name })
  const shown = useText(LocaleInteraction.ShowTitle, { client: client.name })

  return (
    <Page
      title={showing ? <LocaleInteraction.ShowTitle client={client.name} /> : <LocaleInteraction.ConsentTitle client={client.name} />}
      lede={showing ? <LocaleInteraction.ShowLede client={client.name} /> : <LocaleInteraction.ConsentLede client={client.name} />}
    >
      {error ? (
        <Failure title={<LocaleInteraction.ConsentFailed />}>{error}</Failure>
      ) : null}
      <CheckboxGroup className={styles.list} aria-label={showing ? shown : sharing} value={chosen} onValueChange={setChosen}>
        {scopes.map((scope) => (
          <Fragment key={scope.name}>
            <Checkbox
              ref={scope.name === 'phone_shown' ? numberBox : undefined}
              value={scope.name}
              disabled={scope.required || !scope.available || busy !== undefined}
              description={<ScopeDetails scope={scope} client={client} account={account} />}
            >
              {scope.source ? scope.title : scopeTitle(scope)}
            </Checkbox>
            {isProfile(scope) && scope.available && account ? (
              <PreferredName
                interaction={interaction}
                account={account}
                {...typing('preferredName')}
              />
            ) : null}
            {scope.name === 'phone_shown' && scope.available && account && !account.phoneNumber ? (
              <KeptField
                {...typing('phoneNumber')}
                name="phoneNumber"
                type="tel"
                dir="ltr"
                autoComplete="tel"
                label={<Locale.PhoneNumber />}
                description={
                  <>
                    <Locale.PhoneNumberNote /> <LocaleInteraction.PhoneNumberKept />
                  </>
                }
                action={<LocaleInteraction.AddNumber />}
              />
            ) : null}
            {scope.name === 'email_shown' && scope.available && account && !account.emailVerified ? (
              // What is left to do is said with the box, so here is the way to do it.
              <div className={styles.under}>
                <VerifySection said account={account.name} address={account.email} onChanged={onChanged} />
              </div>
            ) : null}
          </Fragment>
        ))}
      </CheckboxGroup>
      {check.asked?.action === allowing ? <NameQuestion asked={check.asked} /> : null}
      <Stack row>
        <Button
          variant="solid"
          size="lg"
          onClick={() => decide(true)}
          disabled={busy !== undefined}
          aria-busy={busy === 'allow' || undefined}
        >
          {busy === 'allow' ? <Locale.Saving /> : showing ? <LocaleInteraction.SaveChoices /> : <LocaleInteraction.Allow />}
        </Button>
        <Button size="lg" onClick={() => decide(false)} disabled={busy !== undefined}>
          <Locale.Cancel />
        </Button>
      </Stack>
      <Note>
        <LocaleInteraction.ConsentPolicy client={client.name} />{' '}
        <TextLink render={<Link href="/policy" />}>
          <LocaleInteraction.ReadThePolicy />
        </TextLink>
      </Note>
      {account ? (
        <Note>
          <LocaleInteraction.SignedInAs email={account.email} gender={account.gender ?? 'other'} />
        </Note>
      ) : null}
    </Page>
  )
}

/** This service's own, which has their name in it. */
const isProfile = (scope: ScopeRequest) => scope.name === 'profile' && !scope.source

/** What sharing a scope would share, in the page's language where it is ours to say. */
const previewOf = (scope: ScopeRequest, account: InteractionAccount, gender: string | undefined) => {
  if (scope.source || !account) return scope.preview
  // What may have changed since the page was asked for.
  if (['email', 'email_shown'].includes(scope.name)) return account.emailVerified ? [account.email] : []
  if (['phone', 'phone_shown'].includes(scope.name)) return account.phoneNumber ? [account.phoneNumber] : []
  return isProfile(scope)
    ? [account.displayName, account.username, languageOf(account.locale)?.name, gender, pronounsOf(account)].filter((line) => line != null)
    : scope.preview
}

type InteractionAccount = Interaction['status']['account']

/** Whether somebody checked what it would share, which the service is told with it. */
const isVerified = (scope: string, account: InteractionAccount): boolean =>
  (scope === 'legal_name' && account?.legalNameVerified) ||
  (scope === 'address' && account?.mailingAddressVerified) ||
  (scope === 'residential_address' && account?.residentialAddressVerified) ||
  false

/** What they can give their account from here. */
type Kept = 'preferredName' | 'phoneNumber'

function ScopeDetails({
  scope,
  client,
  account,
}: {
  scope: ScopeRequest
  client: Interaction['spec']['client']
  account: InteractionAccount
}) {
  const genders = {
    male: useText(Locale.GenderMale),
    female: useText(Locale.GenderFemale),
    other: useText(Locale.GenderOther),
  }
  const preview = previewOf(scope, account, account?.gender ? genders[account.gender] : undefined)
  const unverified = ['email', 'email_shown'].includes(scope.name) && !scope.source && account && !account.emailVerified
  return (
    <span className={styles.details}>
      <span>{scope.source ? scope.description : scopeDescription(scope, { client: client.name, usernames: Boolean(account?.username ?? account?.usernameHeld) })}</span>
      {unverified ? (
        <span className={styles.missing}>
          <LocaleInteraction.ScopeUnverified email={account.email} />
        </span>
      ) : preview && preview.length > 0 ? (
        <span className={styles.preview}>
          {preview.map((line, index) => (
            <span key={index}>{line}</span>
          ))}
        </span>
      ) : preview ? (
        <span className={styles.missing}>
          <LocaleInteraction.ScopeEmpty />
        </span>
      ) : null}
      {/* From the start, not once it is unticked: nothing moves under their hand. */}
      {client.ours && isProfile(scope) && scope.available && !scope.required && scope.previously === 'granted' ? (
        <span>
          <LocaleInteraction.ScopeNameStays />
        </span>
      ) : null}
      {scope.available ? null : <span className={styles.missing}>{scope.reason ?? <LocaleInteraction.ScopeUnexplained />}</span>}
      <span className={styles.tags}>
        {scope.required ? (
          <Tag>
            <LocaleInteraction.ScopeRequired />
          </Tag>
        ) : null}
        {!scope.source && isVerified(scope.name, account) ? (
          <Tag>
            <LocaleInteraction.ScopeVerified />
          </Tag>
        ) : null}
        {scope.sensitive ? (
          <Tag>
            <LocaleInteraction.ScopeSensitive />
          </Tag>
        ) : null}
        {scope.source ? (
          <Tag>
            <LocaleInteraction.ScopeSource source={scope.source} />
          </Tag>
        ) : null}
        {!scope.available ? (
          <Tag>
            <LocaleInteraction.ScopeUnavailable client={client.name} />
          </Tag>
        ) : null}
      </span>
    </span>
  )
}
