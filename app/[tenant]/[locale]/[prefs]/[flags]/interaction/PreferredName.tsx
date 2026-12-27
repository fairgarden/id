'use client'

import { useEffect, useRef } from 'react'
import type from '@fairgarden/design/utils/type.module.css'
import type { Interaction } from '@fairgarden/id/lib/api/schemas'
import { showsLegalName } from '@fairgarden/id/lib/display-name'
import { Locale } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/_locales'
import { LocaleInteraction } from './_locales'
import { KeptField, type Typing } from './KeptField'
import styles from './consent.module.css'

/**
 * Under their profile: whether the name in it is their legal one, and, while
 * it is, a field for another to be known by, there and everywhere else.
 */
export function PreferredName({
  interaction,
  account,
  ...typing
}: Typing & { interaction: Interaction; account: NonNullable<Interaction['status']['account']> }) {
  // Locked, it is the name they go by that is: another is asked for, from their account.
  const locked = account.locks.some(({ detail }) => detail === 'PreferredName')
  const showsLegal = showsLegalName(account)
  const offered = showsLegal && !locked
  const said = useRef<HTMLParagraphElement>(null)
  const shown = useRef(account.displayName)
  // They go by another name now, and the button they pressed may be gone: to what is said of it.
  useEffect(() => {
    if (shown.current !== account.displayName) said.current?.focus()
    shown.current = account.displayName
  }, [account.displayName])

  // What becomes of it whichever name they go by, where the service has it or gets it; and with another to go by, wherever.
  const { legalName = 'Private' } = interaction.status.consent ?? {}
  const client = interaction.spec.client.name
  const goes =
    legalName === 'Required' ? <LocaleInteraction.LegalNameNeeded client={client} /> : legalName === 'Allowed' ? <LocaleInteraction.LegalNameAllowed client={client} /> : undefined
  if (!offered) {
    return (
      <p ref={said} tabIndex={-1} className={`${type.typeSmall} ${styles.under}`}>
        {locked && showsLegal ? <LocaleInteraction.LegalNameLocked /> : null} {goes ?? (locked && showsLegal ? null : legalName === 'Asked' ? <LocaleInteraction.LegalNameChoice /> : <LocaleInteraction.LegalNameKept />)}
      </p>
    )
  }
  return (
    <KeptField
      {...typing}
      name="preferredName"
      noted={said}
      note={
        account.legalName ? (
          <>
            {legalName === 'Required' ? null : <LocaleInteraction.LegalNameShown />} {goes}
          </>
        ) : undefined
      }
      label={<Locale.PreferredName />}
      autoComplete="nickname"
      description={
        <>
          <Locale.PreferredNameNote /> <LocaleInteraction.PreferredNameEverywhere />
        </>
      }
      action={<LocaleInteraction.UseName />}
    />
  )
}
