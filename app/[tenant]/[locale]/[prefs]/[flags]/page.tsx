'use client'

import {
  IndexRow,
  IndexRowMeta,
  IndexRows,
  IndexRowsList,
  IndexRowTitle,
  IndexRowTitleLink,
} from '@fairgarden/design/content/index-rows'
import { Skeleton } from '@fairgarden/design/feedback/skeleton'
import type { Grant, GrantList, PasskeyList } from '@fairgarden/id/lib/api/schemas'
import type { Call } from '@fairgarden/id/lib/client/api'
import { useSession } from '@fairgarden/id/lib/client/session'
import { useLocale } from '@fairgarden/id/lib/link'
import { Loading } from '@fairgarden/id/lib/ui/Loading'
import { NoServices } from '@fairgarden/id/lib/ui/NoServices'
import { PasskeyAlert } from '@fairgarden/id/lib/ui/PasskeyAlert'
import { ServiceMark } from '@fairgarden/id/lib/ui/ServiceMark'
import { SignedIn } from '@fairgarden/id/lib/ui/SignedIn'
import { Locale } from './_locales'
import styles from './home.module.css'

const load = async (call: Call) => {
  const [passkeys, grants] = await Promise.all([call<PasskeyList>('passkeys'), call<GrantList>('grants')])
  return { passkeys, grants }
}

type Loaded = Awaited<ReturnType<typeof load>>

/** How many sign them in here: one for another domain is no help. */
const working = ({ items }: PasskeyList) => items.filter(({ status }) => status.worksHere).length

/** `https://members.acme.org/` as it is said: `members.acme.org`. */
const place = (uri: string) => uri.replace(/^https?:\/\//, '').replace(/\/$/, '')

function Services({ grants }: { grants: Grant[] }) {
  const locale = useLocale()
  // Each once, however often they agreed to share with it, and where it was last time.
  const services = [...new Map(grants.map(({ status }) => [status.client.id, status.client])).values()].sort((a, b) =>
    a.name.localeCompare(b.name, locale)
  )
  if (services.length === 0) return <NoServices />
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

/** What an account is still missing. That its address is not proven is said beside that. */
function Notices({ passkeys, update }: { passkeys: number; update: (change: Partial<Loaded>) => void }) {
  const { refresh } = useSession()
  if (passkeys > 0) return null
  return (
    <PasskeyAlert
      onAdded={(passkeys) => {
        update({ passkeys })
        // The next page goes by what the session says they have.
        void refresh()
      }}
    />
  )
}

/**
 * Home: every service someone has signed in to, to go back to. What their
 * account is still missing comes after them, once they are known, where it
 * moves nothing.
 */
export default function Home() {
  return (
    <SignedIn
      page="/"
      title={<Locale.YourServices />}
      lede={<Locale.YourServicesLede />}
      address={() => ({})}
      load={load}
      loading={() => <ServicesSkeleton />}
    >
      {({ passkeys, grants }, update) => (
        <>
          <Services grants={grants.items} />
          <Notices passkeys={working(passkeys)} update={update} />
        </>
      )}
    </SignedIn>
  )
}
