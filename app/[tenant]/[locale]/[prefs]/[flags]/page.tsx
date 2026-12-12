'use client'

import {
  EmptyState,
  EmptyStateHeading,
  EmptyStateText,
  EmptyStateTrail,
} from '@fairgarden/design/content/empty-state'
import {
  IndexRow,
  IndexRowMeta,
  IndexRows,
  IndexRowsList,
  IndexRowTitle,
  IndexRowTitleLink,
} from '@fairgarden/design/content/index-rows'
import { Skeleton } from '@fairgarden/design/feedback/skeleton'
import type from '@fairgarden/design/utils/type.module.css'
import type { Account, Grant, GrantList, PasskeyList } from '@fairgarden/id/lib/api/schemas'
import type { Call } from '@fairgarden/id/lib/client/api'
import { useSession } from '@fairgarden/id/lib/client/session'
import { useLocale } from '@fairgarden/id/lib/link'
import { Loading } from '@fairgarden/id/lib/ui/Loading'
import { LogoPicture } from '@fairgarden/id/lib/ui/LogoPicture'
import { PasskeyAlert } from '@fairgarden/id/lib/ui/PasskeyAlert'
import { SignedIn } from '@fairgarden/id/lib/ui/SignedIn'
import { VerifySection } from '@fairgarden/id/lib/ui/VerifySection'
import { Locale } from './_locales'
import styles from './home.module.css'

type Client = Grant['status']['client']

const load = async (call: Call) => {
  const [account, passkeys, grants] = await Promise.all([
    call<Account>('accounts/me'),
    call<PasskeyList>('passkeys'),
    call<GrantList>('grants'),
  ])
  return { account, passkeys, grants }
}

type Loaded = Awaited<ReturnType<typeof load>>

/** `https://members.acme.org/` as it is said: `members.acme.org`. */
const place = (uri: string) => uri.replace(/^https?:\/\//, '').replace(/\/$/, '')

/** A service's logo, or the first letter of its name where it has none. */
function ServiceMark({ name, logo }: { name: string; logo: Client['logo'] }) {
  if (logo) return <LogoPicture logo={logo} className={styles.logo} />
  return (
    <span className={`${type.typeH2} ${styles.initial}`} aria-hidden="true">
      {[...name][0]}
    </span>
  )
}

function Services({ grants }: { grants: Grant[] }) {
  const locale = useLocale()
  // Each once, however often they agreed to share with it, and where it was last time.
  const services = [...new Map(grants.map(({ status }) => [status.client.id, status.client])).values()].sort((a, b) =>
    a.name.localeCompare(b.name, locale)
  )
  if (services.length === 0) {
    return (
      <EmptyState>
        <EmptyStateTrail />
        <EmptyStateHeading render={<h2 />}>
          <Locale.ServicesNone />
        </EmptyStateHeading>
        <EmptyStateText>
          <Locale.ServicesNoneNote />
        </EmptyStateText>
      </EmptyState>
    )
  }
  return (
    <IndexRows kind="related" render={<div />}>
      <IndexRowsList>
        {services.map(({ id, name, uri, logo }) => (
          <IndexRow key={id} thumb={<ServiceMark name={name} logo={logo} />}>
            <IndexRowTitle render={<h2 />}>
              {uri ? <IndexRowTitleLink href={uri}>{name}</IndexRowTitleLink> : name}
            </IndexRowTitle>
            {uri ? (
              <IndexRowMeta className={styles.place}>
                <bdi dir="ltr">{place(uri)}</bdi>
              </IndexRowMeta>
            ) : null}
          </IndexRow>
        ))}
      </IndexRowsList>
    </IndexRows>
  )
}

function ServicesSkeleton() {
  return (
    <Loading>
      <IndexRows kind="related" render={<div />}>
        <IndexRowsList>
          {['9ch', '12ch'].map((width) => (
            <IndexRow
              key={width}
              thumb={<Skeleton shape="round" width="var(--fgd-size-thumb)" height="var(--fgd-size-thumb)" />}
            >
              <IndexRowTitle render={<h2 />}>
                <Skeleton width={width} />
              </IndexRowTitle>
              <IndexRowMeta className={styles.place}>
                <Skeleton width="18ch" />
              </IndexRowMeta>
            </IndexRow>
          ))}
        </IndexRowsList>
      </IndexRows>
    </Loading>
  )
}

/** What an account is still missing, before anything else. */
function Notices({
  email,
  verified,
  passkeys,
  update,
}: {
  email: string
  verified: boolean
  passkeys: number
  update: (change: Partial<Loaded>) => void
}) {
  const { refresh } = useSession()
  return (
    <>
      {verified ? null : (
        <VerifySection
          address={email}
          onChanged={(account) => {
            update({ account })
            // The menu says the address too.
            void refresh()
          }}
        />
      )}
      {passkeys === 0 ? (
        <PasskeyAlert
          onAdded={(passkeys) => {
            update({ passkeys })
            // The next page goes by what the session says they have.
            void refresh()
          }}
        />
      ) : null}
    </>
  )
}

/**
 * Home: every service someone has signed in to, to go back to. What their
 * account is still missing comes first, since this is where signing in lands.
 */
export default function Home() {
  return (
    <SignedIn
      page="/"
      title={<Locale.YourServices />}
      lede={<Locale.YourServicesLede />}
      load={load}
      // The same parts in the same order as below, so what someone has begun
      // in one is still there when the rest arrives.
      loading={(account, update, changes) => (
        <>
          {account ? (
            <Notices
              email={changes.account?.status.email ?? account.email}
              verified={changes.account?.status.emailVerified ?? account.emailVerified}
              passkeys={changes.passkeys?.items.length ?? account.passkeys}
              update={update}
            />
          ) : null}
          <ServicesSkeleton />
        </>
      )}
    >
      {({ account, passkeys, grants }, update) => (
        <>
          <Notices
            email={account.status.email}
            verified={account.status.emailVerified}
            passkeys={passkeys.items.length}
            update={update}
          />
          <Services grants={grants.items} />
        </>
      )}
    </SignedIn>
  )
}
