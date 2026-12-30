import { Button } from '@fairgarden/design/actions/button'
import { Link as TextLink } from '@fairgarden/design/actions/link'
import { IndexRow, IndexRowDek, IndexRowMeta, IndexRowTitle, IndexRowTitleLink } from '@fairgarden/design/content/index-rows'
import { Field, FieldLabel } from '@fairgarden/design/forms/field'
import { FormActions } from '@fairgarden/design/forms/form'
import { Input } from '@fairgarden/design/forms/input'
import type { Position, PositionList } from '@fairgarden/id/lib/api/schemas'
import { Link } from '@fairgarden/id/lib/link'
import { MOST_LETTERS, plainOf } from '@fairgarden/id/lib/server/position-names'
import { listPositions } from '@fairgarden/id/lib/server/api-position-keeping'
import { askForPage, serviceOf, signInFirst } from '@fairgarden/id/lib/server/for-page'
import { Note, Page, Section } from '@fairgarden/id/lib/ui/Page'
import { Rows } from '@fairgarden/id/lib/ui/Rows'
import { Locale } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/_locales'
import { LocalePositions } from './_locales'
import { SendForm } from './SendForm'
import { Without } from './Without'
import { BodyName, Facts, factsOf, HeldLine, MayUntil, OnlyGive } from './words'
import styles from './positions.module.css'

// It is for whoever asks, and there without JavaScript.
export const dynamic = 'force-dynamic'

/** Those of one body after the other, in the order the documents have them. */
const byBody = (items: readonly Position[]): Position[][] => {
  const groups = new Map<string | undefined, Position[]>()
  for (const item of items) {
    const id = item.spec.body?.id
    groups.set(id, [...(groups.get(id) ?? []), item])
  }
  // What belongs to none of them comes last.
  return [...groups].sort(([one], [other]) => Number(one === undefined) - Number(other === undefined)).map(([, group]) => group)
}

/** `isOneOfSeveral` is for one that another beside it is called the same as: then what it goes by tells which it is. */
function Row({ position, isOneOfSeveral }: { position: Position; isOneOfSeveral: boolean }) {
  const { metadata, spec, status } = position
  const facts = [...(isOneOfSeveral ? [<bdi key="name">{metadata.name}</bdi>] : []), ...factsOf(spec)]
  const at = `/positions/${encodeURIComponent(metadata.name!)}`
  // What there is to do about it, in a word or two: the title alone does not look like something to press.
  const isVacant = status.holders.length + status.waiting.length === 0
  const [words, href] =
    status.mayOnlyGive || (status.mayChange && isVacant)
      ? [<LocalePositions.RowGive key="give" />, `${at}#give`]
      : status.mayChange || status.holders.some(({ mayEnd }) => mayEnd)
        ? [<LocalePositions.RowChange key="change" />, at]
        : [<LocalePositions.RowSee key="see" />, at]
  const [title, button, meta] = [`of-${metadata.name}`, `open-${metadata.name}`, `is-${metadata.name}`]
  return (
    <IndexRow>
      <IndexRowTitle render={<h3 id={title} />}>
        <IndexRowTitleLink render={<Link href={at} />}>
          <bdi>{spec.title}</bdi>
        </IndexRowTitleLink>
      </IndexRowTitle>
      {facts.length > 0 ? (
        <IndexRowMeta id={meta}>
          <Facts facts={facts} />
        </IndexRowMeta>
      ) : null}
      <IndexRowDek render={<div className={styles.holders} />}>
        {status.holders.map((held) => (
          <span key={held.name}>
            <HeldLine held={held} />
          </span>
        ))}
        {status.holders.length === 0 ? <LocalePositions.Vacant /> : null}
        {status.waiting.length > 0 ? (
          <span>
            <LocalePositions.WaitingCount count={status.waiting.length} />
          </span>
        ) : null}
      </IndexRowDek>
      <div className={styles.under}>
        <Button size="sm" nativeButton={false} id={button} aria-labelledby={`${button} ${title}${isOneOfSeveral ? ` ${meta}` : ''}`} render={<Link href={href} />}>
          {words}
        </Button>
      </div>
    </IndexRow>
  )
}

/** Every position there is, and who holds it, for whoever writes that down. */
export default async function PositionsPage({ params }: { params: Promise<{ tenant: string; locale: string }> }) {
  const { tenant, locale } = await params
  const [{ code, body: all }, service] = [await askForPage<PositionList>(listPositions, { tenant, locale }), await serviceOf(tenant, locale, 'meetings')]
  const meetings = service?.url
  if (code === 401) return signInFirst(tenant, '/positions')
  if (!all) return <Without code={code} tenant={tenant} />
  const onlyGives = all.items.some(({ status }) => status.mayOnlyGive)
  const isByMeetings = all.items.some(({ status }) => status.changedIn === 'Meetings')
  const groups = byBody(all.items)
  // The same for each of them, most often: it is by the same position that somebody else may.
  const until = all.items.find(({ status }) => status.mayChangeUntil !== null)
  return (
    <Page title={<Locale.Positions />} lede={<LocalePositions.Lede />}>
      <div className={styles.notes}>
        {onlyGives ? (
          <p>
            <OnlyGive positions={all.items} locale={locale} />
          </p>
        ) : isByMeetings ? (
          <p>
            <LocalePositions.ByMeetings />{' '}
            {meetings ? (
              <TextLink href={meetings}>
                <LocalePositions.MeetingsLink />
              </TextLink>
            ) : null}
          </p>
        ) : (
          <p>
            <LocalePositions.ByHand />
            {meetings ? (
              <>
                {' '}
                <LocalePositions.ByHandUntil />
              </>
            ) : null}
          </p>
        )}
        {until ? (
          <p>
            <MayUntil status={until.status} />
          </p>
        ) : null}
        {all.items.some(({ spec }) => spec.inDocuments) ? null : (
          <Note>
            <LocalePositions.Usual />
          </Note>
        )}
      </div>
      {groups.map((group) => (
        <Section key={group[0].spec.body?.id ?? ''} title={<BodyName body={group[0].spec.body} />}>
          <Rows>
            {group.map((position) => (
              <Row key={position.metadata.name} position={position} isOneOfSeveral={group.some((other) => other !== position && plainOf(other.spec.title) === plainOf(position.spec.title))} />
            ))}
          </Rows>
        </Section>
      ))}
      {onlyGives ? null : (
        <Section title={<LocalePositions.Another />}>
          <p>
            <LocalePositions.AnotherNote />
          </p>
          <SendForm to="/positions/another/open">
            <Field name="title">
              <FieldLabel>
                <LocalePositions.AnotherName />
              </FieldLabel>
              <Input required maxLength={MOST_LETTERS} autoComplete="off" />
            </Field>
            <FormActions>
              <Button type="submit">
                <LocalePositions.AnotherOpen />
              </Button>
            </FormActions>
          </SendForm>
        </Section>
      )}
    </Page>
  )
}
