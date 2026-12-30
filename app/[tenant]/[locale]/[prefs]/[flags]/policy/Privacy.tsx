'use client'

import type { ReactNode } from 'react'
import { Link as TextLink } from '@fairgarden/design/actions/link'
import { SpecList, SpecListItem } from '@fairgarden/design/data/spec-list'
import { Skeleton } from '@fairgarden/design/feedback/skeleton'
import type { Policy } from '@fairgarden/id/lib/api/schemas'
import { Link, useLocale } from '@fairgarden/id/lib/link'
import { Section } from '@fairgarden/id/lib/ui/Page'
import { Locale as LocaleDetails } from '@fairgarden/id/app/_locales'
import { Locale } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/_locales'
import { formattingLocale } from '@fairgarden/localization/locale'
import { LocalePolicy } from './_locales'
import styles from './policy.module.css'

export type Privacy = NonNullable<Policy['spec']['privacy']>

/** What is kept about somebody, each with what it is for. It is the same on every site: see `accounts`, `usernames`, `verifications`, `nameTags`, `passkeys`, `sessions`, `contactUses` and `policyDecisions` in lib/server/schema.ts. */
const KEPT: ReadonlyArray<[what: ReactNode, why: ReactNode]> = [
  [<Locale.ScopeEmail key="what" />, <LocalePolicy.KeptEmail key="why" />],
  [<Locale.ScopeProfile key="what" />, <LocalePolicy.KeptProfile key="why" />],
  [<LocaleDetails.DetailUsername key="what" />, <LocalePolicy.KeptUsername key="why" />],
  [<Locale.ScopePhone key="what" />, <LocalePolicy.KeptIfGiven key="why" />],
  [<Locale.ScopeAddress key="what" />, <LocalePolicy.KeptIfGiven key="why" />],
  [<Locale.ScopeResidentialAddress key="what" />, <LocalePolicy.KeptIfGiven key="why" />],
  [<LocalePolicy.Checked key="what" />, <LocalePolicy.KeptChecks key="why" />],
  [<Locale.NameTags key="what" />, <LocalePolicy.KeptNameTags key="why" />],
  [<Locale.Passkeys key="what" />, <LocalePolicy.KeptPasskeys key="why" />],
  [<LocalePolicy.SignIns key="what" />, <LocalePolicy.KeptSignIns key="why" />],
  [<LocalePolicy.WrittenTo key="what" />, <LocalePolicy.KeptWrittenTo key="why" />],
  [<Locale.Decisions key="what" />, <LocalePolicy.KeptDecisions key="why" />],
  [<LocalePolicy.Cookies key="what" />, <LocalePolicy.KeptCookies key="why" />],
]

/** How long things are kept where nobody says otherwise: see lib/server/lifetimes.ts. Only for the room each takes until it is known. */
const USUAL = { signedInDays: 14, sharedDays: 365, decisionsDays: 400 }

/** So many days, as the page's language says it. */
const useDays = () => {
  const locale = useLocale()
  return (days: number) => new Intl.NumberFormat(formattingLocale(locale), { style: 'unit', unit: 'day', unitDisplay: 'long' }).format(days)
}

/**
 * What everybody is owed on what is kept about them: what it is, who gets it,
 * for how long, and what they can do about it. It is the same on every site
 * but for a few words, so nothing moves as those come; `Services`, which are
 * each site's own, are under all of it.
 */
export function PrivacySections({ privacy }: { privacy: Privacy | undefined }) {
  const days = useDays()
  const { signedInDays, sharedDays, decisionsDays } = privacy ?? USUAL
  // The words themselves, covered: on a phone they may take a line of their own.
  const known = (words: ReactNode) => (privacy ? words : <Skeleton>{words}</Skeleton>)
  const waits = privacy ? undefined : styles.waits
  return (
    <>
      <Section title={<LocalePolicy.Kept />}>
        <dl className={styles.kept}>
          {KEPT.map(([what, why], index) => (
            <div key={index} className={styles.keeps}>
              <dt>
                <strong>{what}</strong>
              </dt>
              <dd>{why}</dd>
            </div>
          ))}
        </dl>
      </Section>

      <Section title={<LocalePolicy.Shared />}>
        <p>
          <LocalePolicy.SharedNote />
        </p>
        <p>
          <LocalePolicy.SharedHosts />
        </p>
      </Section>

      <Section title={<LocalePolicy.HowLong />}>
        <SpecList>
          <SpecListItem label={<Locale.YourDetails />}>
            <LocalePolicy.HowLongAccount />
          </SpecListItem>
          <SpecListItem className={waits} label={<LocalePolicy.SignIns />}>{known(days(signedInDays))}</SpecListItem>
          <SpecListItem className={waits} label={<Locale.WhatYouShare />}>{known(<LocalePolicy.HowLongShared time={days(sharedDays)} />)}</SpecListItem>
          <SpecListItem className={waits} label={<Locale.Decisions />}>{known(days(decisionsDays))}</SpecListItem>
        </SpecList>
      </Section>

      <Section title={<LocalePolicy.Choices />}>
        <ul className={styles.choices}>
          <li>
            <TextLink render={<Link href="/account" />}>
              <LocalePolicy.ChoiceDetails />
            </TextLink>
          </li>
          <li>
            <TextLink render={<Link href="/account/sharing" />}>
              <LocalePolicy.ChoiceSharing />
            </TextLink>
          </li>
          <li>
            <TextLink render={<Link href="/account/decisions" />}>
              <LocalePolicy.ChoiceDecisions />
            </TextLink>
          </li>
          <li className={waits}>{privacy ? <LocalePolicy.ChoiceRemove keeper={privacy.keeper} /> : <Skeleton width="80%" />}</li>
        </ul>
      </Section>
    </>
  )
}

/** The services an account signs somebody in to here, which of them keep details of their own, and the one told where to reach them. */
export function Services({ services }: { services: Privacy['services'] }) {
  if (services.length === 0) return null
  return (
    <Section title={<LocalePolicy.ServicesHere />}>
      <ul className={styles.choices}>
        {services.map(({ name, displayName, url }) => (
          <li key={name}>{url ? <TextLink href={url}>{displayName}</TextLink> : displayName}</li>
        ))}
      </ul>
      {services
        .filter(({ keepsDetails }) => keepsDetails)
        .map(({ name, displayName }) => (
          <p key={name}>
            <LocalePolicy.ServiceKeeps service={displayName} />
          </p>
        ))}
      {services
        .filter(({ delivers }) => delivers)
        .map(({ name, displayName }) => (
          <p key={name}>
            <LocalePolicy.ServiceDelivers service={displayName} />
          </p>
        ))}
    </Section>
  )
}
