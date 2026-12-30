import type { ReactNode } from 'react'
import { redirect } from 'next/navigation'
import { Button } from '@fairgarden/design/actions/button'
import { Link as TextLink } from '@fairgarden/design/actions/link'
import { Alert } from '@fairgarden/design/feedback/alert'
import type from '@fairgarden/design/utils/type.module.css'
import type { Position } from '@fairgarden/id/lib/api/schemas'
import { dayAs, isToCome } from '@fairgarden/id/lib/day'
import { Link } from '@fairgarden/id/lib/link'
import { returnPageOf } from '@fairgarden/id/lib/pages'
import { readOnePosition } from '@fairgarden/id/lib/server/api-position-keeping'
import { addressOf, askForPage, signInFirst } from '@fairgarden/id/lib/server/for-page'
import { Page, Stack } from '@fairgarden/id/lib/ui/Page'
import { Locale } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/_locales'
import { LocalePositions as LocalePosition } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/positions/[position]/_locales'
import { SendForm } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/positions/SendForm'
import { Trail } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/positions/[position]/Trail'
import { Without } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/positions/Without'
import { personIn } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/positions/words'
import styles from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/positions/positions.module.css'

// It is for whoever asks, and there without JavaScript.
export const dynamic = 'force-dynamic'

/** The question before somebody holds a position no more, never begins to, or before it waits for an address no longer: nothing happens until it is answered. */
export default async function EndPage({ params }: { params: Promise<{ tenant: string; locale: string; position: string; held: string }> }) {
  const { tenant, locale, position: named, held: id } = await params
  const name = decodeURIComponent(named)
  const at = `/positions/${encodeURIComponent(name)}`
  const { code, body: position } = await askForPage<Position>(readOnePosition, { tenant, locale, name })
  if (code === 401) return signInFirst(tenant, returnPageOf(at) ?? '/positions')
  if (!position) return <Without code={code} tenant={tenant} />
  const { spec, status } = position
  const [held, waiting] = [status.holders.find((one) => one.name === id && one.mayEnd), status.waiting.find((one) => one.name === id && one.mayEnd)]
  const back = (words: ReactNode) => (
    <p>
      <TextLink render={<Link href={at} />}>{words}</TextLink>
    </p>
  )
  const trail = <Trail position={{ title: spec.title, href: at }} current={<LocalePosition.EndTrail />} />
  if (waiting) {
    return (
      <Page trail={trail} title={<LocalePosition.StopTitle email={waiting.email} position={spec.title} />} lede={<LocalePosition.StopLede />}>
        <SendForm plain to={`${at}/end`} hidden={{ waiting: id }}>
          <Button type="submit" variant="solid">
            <LocalePosition.StopNow />
          </Button>
        </SendForm>
        {back(<LocalePosition.StopKeep />)}
      </Page>
    )
  }
  // Over by now, or not theirs to end: its own page says how it is.
  if (!held) return redirect(await addressOf(tenant, locale, at))
  const person = await personIn(held.person)
  const own = held.own ? (
    <Alert status="warning" statusLabel={<Locale.StatusWarning />}>
      <LocalePosition.EndOwn />
    </Alert>
  ) : null
  if (held.from && isToCome(held.from)) {
    return (
      <Page trail={trail} title={<LocalePosition.WithdrawTitle person={person} position={spec.title} />} lede={<LocalePosition.WithdrawLede from={dayAs(held.from)} />}>
        {own}
        <SendForm plain to={`${at}/end`} hidden={{ held: id, how: 'TermOver', from: held.from }}>
          <Button type="submit" variant="solid">
            <LocalePosition.StopNow />
          </Button>
        </SendForm>
        {back(<LocalePosition.StopKeep />)}
      </Page>
    )
  }
  return (
    <Page trail={trail} title={<LocalePosition.EndTitle person={person} position={spec.title} />} lede={<LocalePosition.EndLede />}>
      {own}
      <SendForm plain to={`${at}/end`} hidden={{ held: id }}>
        <Stack>
          <h2 className={type.typeSubhead}>
            <LocalePosition.EndHow />
          </h2>
          <div className={styles.choices}>
            <Button type="submit" name="how" value="TermOver">
              <LocalePosition.EndTermOver />
            </Button>
            <Button type="submit" name="how" value="Resigned">
              <LocalePosition.EndResigned />
            </Button>
            <Button type="submit" name="how" value="Removed">
              <LocalePosition.EndRemoved />
            </Button>
          </div>
        </Stack>
      </SendForm>
      {back(<LocalePosition.Keep />)}
    </Page>
  )
}
