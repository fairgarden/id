'use client'

import {
  Menu,
  MenuGroup,
  MenuGroupLabel,
  MenuItem,
  MenuPopup,
  MenuSeparator,
  MenuTrigger,
} from '@fairgarden/design/overlays/menu'
import { Skeleton } from '@fairgarden/design/feedback/skeleton'
import { signInUrl, useSession } from '@fairgarden/id/lib/client/session'
import { Link } from '@fairgarden/id/lib/link'
import { Locale } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/_locales'
import styles from './account-menu.module.css'

/**
 * Who is signed in, and the way out, from every page of their account. The
 * button says the same whoever it is, so the bar is whole before that is known.
 */
export function AccountMenu() {
  const { session, error } = useSession()
  const { account, signOutUrl } = session?.status ?? {}
  return (
    <Menu>
      <MenuTrigger variant="outline" size="sm">
        <Locale.Account />
      </MenuTrigger>
      <MenuPopup>
        <MenuGroup>
          {/* Its room is kept until it is known, so the link under it is not somewhere else by the time it is pressed. */}
          {account || (!session && !error) ? (
            <MenuGroupLabel className={styles.who}>{account ? account.email : <Skeleton width="20ch" />}</MenuGroupLabel>
          ) : null}
          <MenuItem className={styles.link} render={<Link href="/account" />}>
            <Locale.YourDetails />
          </MenuItem>
          <MenuItem className={styles.link} render={<Link href="/account/passkeys" />}>
            <Locale.Passkeys />
          </MenuItem>
        </MenuGroup>
        {session ? (
          <>
            <MenuSeparator />
            <MenuItem className={styles.link} render={<a href={signOutUrl ?? signInUrl(session, '/')} />}>
              {signOutUrl ? <Locale.SignOut /> : <Locale.SignIn />}
            </MenuItem>
          </>
        ) : null}
      </MenuPopup>
    </Menu>
  )
}
