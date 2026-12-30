import type { ReactNode } from 'react'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { Button } from '@fairgarden/design/actions/button'
import { Link as TextLink } from '@fairgarden/design/actions/link'
import { IndexRow, IndexRowDek, IndexRowTitle } from '@fairgarden/design/content/index-rows'
import { Badge } from '@fairgarden/design/feedback/badge'
import type { Position, PositionSearch } from '@fairgarden/id/lib/api/schemas'
import { dayAs, isToCome } from '@fairgarden/id/lib/day'
import { Link } from '@fairgarden/id/lib/link'
import { returnPageOf } from '@fairgarden/id/lib/pages'
import { createPositionSearch, readOnePosition } from '@fairgarden/id/lib/server/api-position-keeping'
import { addressOf, askForPage, serviceOf, signInFirst } from '@fairgarden/id/lib/server/for-page'
import { givingOf, toldOf } from '@fairgarden/id/lib/server/position-form'
import { MOST_LETTERS, nameOf } from '@fairgarden/id/lib/server/position-names'
import { Page, Section } from '@fairgarden/id/lib/ui/Page'
import { Rows } from '@fairgarden/id/lib/ui/Rows'
import { Locale } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/_locales'
import { LocalePositions } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/positions/_locales'
import { Without } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/positions/Without'
import { BodyName, Facts, factsOf, HeldDays, MayUntil, OnlyGive, personIn } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/positions/words'
import styles from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/positions/positions.module.css'
import { LocalePositions as LocalePosition } from './_locales'
import { Became } from './Became'
import { History } from './History'
import { Trail } from './Trail'
import { Give } from './Give'

// It is for whoever asks, and there without JavaScript.
export const dynamic = 'force-dynamic'

/** Whoever holds it, each with the way to end that, and the addresses it waits for. */
async function Holders({ position: { status }, at }: { position: Position; at: string }) {
  if (status.holders.length + status.waiting.length === 0) {
    return (
      <p>
        <LocalePositions.Vacant />
      </p>
    )
  }
  // Each is called what it says and whose it is, which is over it.
  const end = (id: string, words: ReactNode) => (
    <div className={styles.under}>
      <Button size="sm" nativeButton={false} id={`end-${id}`} aria-labelledby={`end-${id} of-${id}`} render={<Link href={`${at}/end/${encodeURIComponent(id)}`} />}>
        {words}
      </Button>
    </div>
  )
  const names = await Promise.all(status.holders.map(({ person }) => personIn(person)))
  return (
    <Rows>
      {status.holders.map((held, index) => (
        <IndexRow key={held.name}>
          <IndexRowTitle render={<h3 />}>
            <bdi id={`of-${held.name}`}>{names[index]}</bdi>
            {held.own ? (
              <>
                {' '}
                <Badge>
                  <LocalePosition.You />
                </Badge>
              </>
            ) : null}
          </IndexRowTitle>
          <IndexRowDek render={<div className={styles.holders} />}>
            <span>
              <HeldDays held={held} />
            </span>
            {held.meeting ? (
              <span>
                <LocalePosition.AtMeeting meeting={held.meeting.name} on={dayAs(held.meeting.heldOn)} />{' '}
                <TextLink href={held.meeting.url}>
                  <LocalePosition.Minutes />
                </TextLink>
              </span>
            ) : null}
            {held.decidedSince ? (
              <span>
                <LocalePosition.DecidedSince meeting={held.decidedSince.name} on={dayAs(held.decidedSince.heldOn)} />{' '}
                <TextLink href={held.decidedSince.url}>
                  <LocalePosition.Minutes />
                </TextLink>
              </span>
            ) : null}
          </IndexRowDek>
          {held.mayEnd ? end(held.name, held.from && isToCome(held.from) ? <LocalePosition.StopWaiting /> : <LocalePosition.End />) : null}
        </IndexRow>
      ))}
      {status.waiting.map(({ name, email, mayEnd }) => (
        <IndexRow key={name}>
          <IndexRowTitle render={<h3 />}>
            <bdi id={`of-${name}`} className={styles.address}>
              {email}
            </bdi>
          </IndexRowTitle>
          <IndexRowDek>
            <LocalePosition.Waits />
          </IndexRowDek>
          {mayEnd ? end(name, <LocalePosition.StopWaiting />) : null}
        </IndexRow>
      ))}
    </Rows>
  )
}

/** One position: who holds it, giving it to somebody, and everybody who ever held it. */
export default async function PositionPage({ params }: { params: Promise<{ tenant: string; locale: string; position: string }> }) {
  const { tenant, locale, position: named } = await params
  const name = decodeURIComponent(named)
  const at = `/positions/${encodeURIComponent(name)}`
  const cookies = (await headers()).get('cookie')
  const told = toldOf(cookies)
  const { code, body: position, reasons } = await askForPage<Position>(readOnePosition, { tenant, locale, name })
  if (code === 401 && !told) return signInFirst(tenant, returnPageOf(at) ?? '/positions')
  if (!position) {
    // No position there is has a longer name than somebody can give one.
    const isTooLong = code === 404 && name.length > MOST_LETTERS
    // There is more than one, and which of them is meant is chosen from them all.
    if (reasons?.includes('SeveralPositions')) {
      return (
        <Page title={<Locale.Positions />}>
          <Became told={told ?? { why: 'several' }} />
          <div>
            <Button nativeButton={false} render={<Link href="/positions" />}>
              <LocalePosition.AllPositions />
            </Button>
          </div>
        </Page>
      )
    }
    return (
      <Without code={code} tenant={tenant}>
        <Became told={told ?? (isTooLong ? { why: 'too-long' } : undefined)} />
      </Without>
    )
  }
  // What they typed is what another one is called: that has a page of its own.
  if (![name, nameOf(name)].includes(position.metadata.name!)) return redirect(await addressOf(tenant, locale, `/positions/${encodeURIComponent(position.metadata.name!)}`))
  const { spec, status } = position
  const facts = [...(spec.body ? [<BodyName key="body" body={spec.body} />] : []), ...factsOf(spec)]
  const isOver = status.changedIn === 'Meetings'
  const mayGive = status.mayChange || status.mayOnlyGive
  const giving = mayGive ? await givingOf(tenant, cookies) : undefined
  const found = giving && (await askForPage<PositionSearch>(createPositionSearch, { tenant, locale }, { spec: { name: giving.looked } }))
  const meetings = isOver ? (await serviceOf(tenant, locale, 'meetings'))?.url : undefined
  return (
    <Page
      trail={<Trail current={<bdi>{spec.title}</bdi>} />}
      title={<bdi>{spec.title}</bdi>}
      lede={facts.length > 0 ? <Facts facts={facts} /> : undefined}
    >
      <Became told={told ?? (found && !found.body ? { why: found.code === 503 ? 'unknown' : 'failed' } : undefined)} />
      <Section title={<LocalePosition.Holders />}>
        {status.mayOnlyGive ? (
          <p>
            <OnlyGive positions={[position]} locale={locale} />
          </p>
        ) : spec.noLongerInDocuments ? (
          <p>
            <LocalePosition.Gone /> {status.holders.some(({ mayEnd }) => mayEnd) ? <LocalePosition.GoneEnd /> : null}
          </p>
        ) : isOver ? (
          <p>
            <LocalePosition.ElectedElsewhere />{' '}
            {meetings ? (
              <TextLink href={meetings}>
                <LocalePositions.MeetingsLink />
              </TextLink>
            ) : null}
          </p>
        ) : status.mayChange ? null : (
          <p>
            <LocalePosition.NotYours />
          </p>
        )}
        {status.mayChangeUntil ? (
          <p>
            <MayUntil status={status} />
          </p>
        ) : null}
        <Holders position={position} at={at} />
      </Section>
      {mayGive ? <Give position={position} at={at} giving={giving} found={found?.body?.status} told={told} /> : null}
      <Section title={<LocalePosition.History />}>
        <History history={status.history ?? []} />
      </Section>
    </Page>
  )
}
