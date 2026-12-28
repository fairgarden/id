'use client'

import { IndexRow, IndexRowMeta, IndexRows, IndexRowsList, IndexRowTitle } from '@fairgarden/design/content/index-rows'
import type { ContactUse } from '@fairgarden/id/lib/api/schemas'
import { localTime } from '@fairgarden/id/lib/client/time'
import { Note, Section } from '@fairgarden/id/lib/ui/Page'
import { ServiceMark } from '@fairgarden/id/lib/ui/ServiceMark'
import { LocaleAccount } from './_locales'

const WAYS = {
  Email: LocaleAccount.WrittenEmail,
  MailingAddress: LocaleAccount.WrittenMail,
  ResidentialAddress: LocaleAccount.WrittenInPerson,
} as const satisfies Record<ContactUse['spec']['detail'], unknown>

/** Each service that had something sent to this person, who was not asked whether it may: to which address, and when last. Nothing where none did. */
export function WrittenSection({ uses }: { uses: ContactUse[] }) {
  if (uses.length === 0) return null
  return (
    <Section title={<LocaleAccount.WrittenTo />}>
      <Note>
        <LocaleAccount.WrittenNote />
      </Note>
      <IndexRows kind="related" render={<div />}>
        <IndexRowsList>
          {uses.map(({ metadata, spec, status }) => {
            const When = WAYS[spec.detail]
            return (
              <IndexRow key={metadata.name} thumb={<ServiceMark name={status.displayName} logo={status.logo} />}>
                <IndexRowTitle render={<h3 />}>{status.displayName}</IndexRowTitle>
                <IndexRowMeta>
                  <When at={localTime(status.lastTimestamp)} />
                </IndexRowMeta>
              </IndexRow>
            )
          })}
        </IndexRowsList>
      </IndexRows>
    </Section>
  )
}
