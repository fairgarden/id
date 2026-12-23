'use client'

import { useState } from 'react'
import { Alert } from '@fairgarden/design/feedback/alert'
import { Button } from '@fairgarden/design/actions/button'
import { Link as TextLink } from '@fairgarden/design/actions/link'
import { Tag } from '@fairgarden/design/feedback/tag'
import { Checkbox } from '@fairgarden/design/forms/checkbox'
import { CheckboxGroup } from '@fairgarden/design/forms/checkbox-group'
import type { Interaction, ScopeRequest } from '@fairgarden/id/lib/api/schemas'
import { useApi, useMessageOf } from '@fairgarden/id/lib/client/api'
import { useText } from '@fairgarden/localization/locale'
import { pronounsOf } from '@fairgarden/id/lib/gender'
import { languageOf } from '@fairgarden/id/lib/languages'
import { Link } from '@fairgarden/id/lib/link'
import { Note, Page, Stack } from '@fairgarden/id/lib/ui/Page'
import { scopeDescription, scopeTitle } from '@fairgarden/id/lib/ui/scopes'
import { Locale } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/_locales'
import { LocaleInteraction } from './_locales'
import styles from './consent.module.css'

/**
 * What a service may see. Nothing sensitive, and nothing kept by another
 * service, is ticked for the person: they choose it, or it is not shared. What
 * the service is no use without says that it is always shared: they agree to
 * that by going on, or cancel.
 */
export function ConsentStep({
  interaction,
  path,
  onDecided,
}: {
  interaction: Interaction
  path: (sub?: string) => string
  onDecided: (interaction: Interaction) => void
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
  const [busy, setBusy] = useState<'allow' | 'cancel'>()
  const [error, setError] = useState<string>()

  const decide = async (allow: boolean) => {
    setError(undefined)
    setBusy(allow ? 'allow' : 'cancel')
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
      setError(messageOf(failure))
      setBusy(undefined)
    }
  }

  const { client } = interaction.spec
  const account = interaction.status.account
  const choices = useText(LocaleInteraction.ConsentTitle, { client: client.name })

  return (
    <Page
      title={<LocaleInteraction.ConsentTitle client={client.name} />}
      lede={<LocaleInteraction.ConsentLede client={client.name} />}
    >
      {error ? (
        <Alert status="danger" statusLabel={<Locale.StatusError />} title={<LocaleInteraction.ConsentFailed />}>
          {error}
        </Alert>
      ) : null}
      <CheckboxGroup className={styles.list} aria-label={choices} value={chosen} onValueChange={setChosen}>
        {scopes.map((scope) => (
          <Checkbox
            key={scope.name}
            value={scope.name}
            disabled={scope.required || !scope.available || busy !== undefined}
            description={<ScopeDetails scope={scope} client={client.name} account={account} />}
          >
            {scope.source ? scope.title : scopeTitle(scope)}
          </Checkbox>
        ))}
      </CheckboxGroup>
      <Stack row>
        <Button
          variant="solid"
          size="lg"
          onClick={() => decide(true)}
          disabled={busy !== undefined}
          aria-busy={busy === 'allow' || undefined}
        >
          {busy === 'allow' ? <Locale.Saving /> : <LocaleInteraction.Allow />}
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

/** What sharing a scope would share, in the page's language where it is ours to say. */
const previewOf = (scope: ScopeRequest, account: InteractionAccount, gender: string | undefined) =>
  scope.name === 'profile' && !scope.source && account
    ? [account.displayName, languageOf(account.locale)?.name, gender, pronounsOf(account)].filter((line) => line != null)
    : scope.preview

type InteractionAccount = Interaction['status']['account']

function ScopeDetails({
  scope,
  client,
  account,
}: {
  scope: ScopeRequest
  client: string
  account: InteractionAccount
}) {
  const genders = {
    male: useText(Locale.GenderMale),
    female: useText(Locale.GenderFemale),
    other: useText(Locale.GenderOther),
  }
  const preview = previewOf(scope, account, account?.gender ? genders[account.gender] : undefined)
  const unverified = scope.name === 'email' && !scope.source && account && !account.emailVerified
  return (
    <span className={styles.details}>
      <span>{scope.source ? scope.description : scopeDescription(scope)}</span>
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
      {scope.available ? null : <span className={styles.missing}>{scope.reason ?? <LocaleInteraction.ScopeUnexplained />}</span>}
      <span className={styles.tags}>
        {scope.required ? (
          <Tag>
            <LocaleInteraction.ScopeRequired />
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
            <LocaleInteraction.ScopeUnavailable client={client} />
          </Tag>
        ) : null}
      </span>
    </span>
  )
}
