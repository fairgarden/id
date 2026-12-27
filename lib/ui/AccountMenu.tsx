'use client'

import { useState } from 'react'
import { Link as TextLink } from '@fairgarden/design/actions/link'
import { Avatar, AvatarFallback } from '@fairgarden/design/feedback/avatar'
import { Skeleton } from '@fairgarden/design/feedback/skeleton'
import { Separator } from '@fairgarden/design/foundations/separator'
import { Popover, PopoverPopup, PopoverTrigger } from '@fairgarden/design/overlays/popover'
import { signInUrl, useSession } from '@fairgarden/id/lib/client/session'
import { Link } from '@fairgarden/id/lib/link'
import { Locale } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/_locales'
import { useText } from '@fairgarden/localization/locale'
import { PersonGlyph } from './PersonGlyph'
import { ThemeChoice } from './ThemeChoice'
import styles from './account-menu.module.css'

/**
 * Who is signed in, the way out, and how this browser shows the site, from
 * every page of their account. The button is the same whoever it is, so the
 * bar is whole before that is known. A Popover rather than a Menu: it holds
 * links and a choice, and a menu is for actions alone.
 */
export function AccountMenu() {
  const { session, error } = useSession()
  const { account, homeUrl, signOutUrl } = session?.status ?? {}
  const [open, setOpen] = useState(false)
  const label = useText(Locale.Account)
  // Following a link keeps the bar, and would keep this open over the next page.
  const close = () => setOpen(false)
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger variant="text" size="sm" className={styles.trigger} aria-label={label}>
        <Avatar size="sm" className={styles.avatar}>
          <AvatarFallback>
            <PersonGlyph />
          </AvatarFallback>
        </Avatar>
      </PopoverTrigger>
      <PopoverPopup align="end" aria-label={label}>
        <div className={styles.menu}>
          {/* Its room is kept until it is known, so the link under it is not somewhere else by the time it is pressed. */}
          {account || (!session && !error) ? (
            <p className={styles.who}>{account ? <bdi>{account.email}</bdi> : <Skeleton width="20ch" />}</p>
          ) : null}
          <ul className={styles.links}>
            {/* Its room is kept as well, as most sites have one. */}
            {homeUrl || (!session && !error) ? (
              <li>
                {homeUrl ? (
                  <TextLink kind="nav" list className={styles.link} href={homeUrl}>
                    <Locale.Home />
                  </TextLink>
                ) : (
                  <TextLink kind="nav" list className={styles.link} render={<span />}>
                    <Skeleton width="8ch" />
                  </TextLink>
                )}
              </li>
            ) : null}
            <li>
              <TextLink kind="nav" list className={styles.link} render={<Link href="/account" />} onClick={close}>
                <Locale.YourDetails />
              </TextLink>
            </li>
            <li>
              <TextLink kind="nav" list className={styles.link} render={<Link href="/account/passkeys" />} onClick={close}>
                <Locale.Passkeys />
              </TextLink>
            </li>
            {session ? (
              <li>
                <TextLink kind="nav" list className={styles.link} href={signOutUrl ?? signInUrl(session, '/')}>
                  {signOutUrl ? <Locale.SignOut /> : <Locale.SignIn />}
                </TextLink>
              </li>
            ) : null}
          </ul>
          <Separator />
          <ThemeChoice />
        </div>
      </PopoverPopup>
    </Popover>
  )
}
