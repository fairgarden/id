'use client'

import type { ReactNode } from 'react'
import { Tag } from '@fairgarden/design/feedback/tag'
import type { Interaction, ScopeRequest } from '@fairgarden/id/lib/api/schemas'
import { genderOf, pronounsOf, type Gender } from '@fairgarden/id/lib/gender'
import { languageOf } from '@fairgarden/id/lib/languages'
import { scopeDescription } from '@fairgarden/id/lib/ui/scopes'
import { Locale } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/_locales'
import { LocaleInteraction } from './_locales'
import { SuppliedLines, Theirs } from './Supplied'
import styles from './consent.module.css'

type InteractionAccount = Interaction['status']['account']

/** This service's own, which has their name in it. */
export const isProfile = (scope: ScopeRequest) => scope.name === 'profile' && !scope.source

const isAnyOf = (scope: ScopeRequest, names: string[]) => !scope.source && names.includes(scope.name)

const GENDERS: Record<Gender, ReactNode> = {
  male: <Locale.GenderMale />,
  female: <Locale.GenderFemale />,
  other: <Locale.GenderOther />,
}

/** Something the account has, as it is kept there: in a direction of its own, whatever is beside it. */
const Data = ({ children, ...of }: { dir?: 'ltr'; children: ReactNode }) => (
  <bdi className={styles.data} {...of}>
    {children}
  </bdi>
)

/** What sharing one of this service's own scopes would share, a line for each thing. Null where that is nothing to show. */
const ownLines = (scope: ScopeRequest, account: InteractionAccount): ReactNode[] | null => {
  // What may have changed since the page was asked for is the account's as it is now.
  if (account && isAnyOf(scope, ['email', 'email_shown'])) return account.emailVerified ? [<Data key="email">{account.email}</Data>] : []
  if (isAnyOf(scope, ['phone', 'phone_shown'])) {
    const number = account ? account.phoneNumber : scope.preview?.[0]
    // Nothing in a number says that it is written from the left.
    return number ? [<Data key="phone" dir="ltr">{number}</Data>] : []
  }
  if (!account || !isProfile(scope)) return scope.preview && scope.preview.map((line, index) => <Data key={index}>{line}</Data>)
  const language = languageOf(account.locale)
  const gender = genderOf(account.gender)
  return [
    <Data key="name">{account.displayName}</Data>,
    account.username ? <Data key="username">{account.username}</Data> : null,
    language ? (
      <>
        <LocaleInteraction.LanguageIs /> <bdi lang={language.locale}>{language.name}</bdi>
      </>
    ) : null,
    gender ? (
      <>
        <LocaleInteraction.GenderIs /> {GENDERS[gender]}
      </>
    ) : null,
    <>
      <LocaleInteraction.PronounsAre /> <bdi lang="en">{pronounsOf(account)}</bdi>
    </>,
  ].filter((line) => line !== null)
}

function OwnLines({ scope, account }: { scope: ScopeRequest; account: InteractionAccount }) {
  if (isAnyOf(scope, ['email', 'email_shown']) && account && !account.emailVerified) {
    return (
      <span className={styles.missing}>
        <LocaleInteraction.ScopeUnverified email={account.email} />
      </span>
    )
  }
  const lines = ownLines(scope, account)
  if (!lines) return null
  if (lines.length === 0) {
    return (
      <span className={styles.missing}>
        <LocaleInteraction.ScopeEmpty />
      </span>
    )
  }
  return (
    <span className={styles.preview}>
      {lines.map((line, index) => (
        <span key={index}>{line}</span>
      ))}
    </span>
  )
}

/** Whether somebody checked what it would share, which the service is told with it. */
const isVerified = (scope: string, account: InteractionAccount): boolean =>
  (scope === 'legal_name' && account?.legalNameVerified) ||
  (scope === 'address' && account?.mailingAddressVerified) ||
  (scope === 'residential_address' && account?.residentialAddressVerified) ||
  false

/**
 * What is said of a scope under its name: what it is, all that it would share
 * of this person, and what is to be known before they select it. The API says
 * the same as plain text, in `preview`; here it is in the page's language.
 */
export function ScopeDetails({ scope, client, account }: { scope: ScopeRequest; client: Interaction['spec']['client']; account: InteractionAccount }) {
  return (
    <span className={styles.details}>
      <span>{scopeDescription(scope, { client: client.name, usernames: Boolean(account?.username ?? account?.usernameHeld) })}</span>
      {scope.source ? <SuppliedLines scope={scope} /> : <OwnLines scope={scope} account={account} />}
      {/* From the start, not once it is unticked: nothing moves under their hand. */}
      {client.ours && isProfile(scope) && scope.available && !scope.required && scope.previously === 'granted' ? (
        <span>
          <LocaleInteraction.ScopeNameStays />
        </span>
      ) : null}
      {scope.available ? null : <span className={styles.missing}>{scope.reason ? <Theirs>{scope.reason}</Theirs> : <LocaleInteraction.ScopeUnexplained />}</span>}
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
