import { Button } from '@fairgarden/design/actions/button'
import { IndexRow, IndexRowMeta, IndexRowTitle } from '@fairgarden/design/content/index-rows'
import { Field, FieldDescription, FieldError, FieldLabel } from '@fairgarden/design/forms/field'
import { Fieldset, FieldsetLegend } from '@fairgarden/design/forms/fieldset'
import { FormActions } from '@fairgarden/design/forms/form'
import { Input } from '@fairgarden/design/forms/input'
import { Radio } from '@fairgarden/design/forms/radio'
import { RadioGroup } from '@fairgarden/design/forms/radio-group'
import type from '@fairgarden/design/utils/type.module.css'
import type { Position, PositionSearch } from '@fairgarden/id/lib/api/schemas'
import { isToCome } from '@fairgarden/id/lib/day'
import { AS_WELL, type Giving, type Told } from '@fairgarden/id/lib/server/position-form'
import { Note, Section } from '@fairgarden/id/lib/ui/Page'
import { Rows } from '@fairgarden/id/lib/ui/Rows'
import { SendForm } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/positions/SendForm'
import { personIn } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/positions/words'
import styles from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/positions/positions.module.css'
import { LocalePositions as LocalePosition } from './_locales'

type Found = PositionSearch['status']

/** Whoever holds it, or is to, and is not to leave it already: in whose place somebody can be given it. */
const stayingIn = ({ status }: Position) => status.holders.filter(({ leaves }) => !leaves)
/** Whether nobody can have it as well, until one of those is over. */
const isFull = (position: Position) => position.spec.seats !== null && stayingIn(position).length >= position.spec.seats

/**
 * Whose place they take, or nobody's, where somebody holds it. Handing over is
 * what is chosen for an officer, where the documents don't say that there are
 * several; for any other position, that nobody's ends. With one answer there
 * is nothing to choose, and with several to follow it is for them to say.
 * Whoever may only give it ends nobody's.
 */
async function Place({ position, chosen }: { position: Position; chosen?: string }) {
  const { seats, body } = position.spec
  const places = await Promise.all(
    stayingIn(position).map(async ({ name, person, from }) => {
      const who = await personIn(person)
      return { name, who, words: from && isToCome(from) ? <LocalePosition.InPlaceToCome person={who} /> : <LocalePosition.InPlace person={who} /> }
    })
  )
  if (places.length === 0 || position.status.mayOnlyGive) return <input type="hidden" name="place" value={AS_WELL} />
  const [{ name, who, words }] = places
  const full = isFull(position)
  if (full && places.length === 1) {
    return (
      <p>
        {words}
        <input type="hidden" name="place" value={name} />
      </p>
    )
  }
  const isHandedOver = seats === null && body?.id === 'officers'
  const usual = !full && !isHandedOver ? AS_WELL : places.length === 1 ? name : undefined
  const isThere = chosen === AS_WELL ? !full : places.some((one) => one.name === chosen)
  return (
    <Fieldset>
      <FieldsetLegend id="place">
        <LocalePosition.Place />
      </FieldsetLegend>
      <RadioGroup name="place" aria-labelledby="place" required defaultValue={isThere ? chosen : usual}>
        {places.map((one) => (
          <Radio key={one.name} value={one.name}>
            {one.words}
          </Radio>
        ))}
        {full ? null : <Radio value={AS_WELL}>{places.length === 1 ? <LocalePosition.AsWell person={who} /> : <LocalePosition.AsWellAll />}</Radio>}
      </RadioGroup>
    </Fieldset>
  )
}

/**
 * The last of three steps: in whose place, and from when to when. A day that
 * was wrong as it was sent is marked, and is where they are. What is wrong is
 * said to be of it here, as the field says that only once a script runs.
 */
async function Days({ position, at, giving, person, told }: { position: Position; at: string; giving: Giving; person: string; told?: Told }) {
  const { metadata, spec, status } = position
  const { looked, account, from, until, place } = giving
  const why = told && 'why' in told ? told.why : undefined
  const errors: Record<string, string> | undefined = why === 'until' ? { until: await LocalePosition.WhyUntil.text() } : why === 'before' ? { from: await LocalePosition.WhyBefore.text() } : undefined
  return (
    <>
      <p className={type.typeLead}>
        <LocalePosition.GiveTo person={person} position={spec.title} />
      </p>
      <SendForm to={`${at}/give`} hidden={{ looked, account, title: spec.inDocuments ? undefined : spec.title, version: metadata.resourceVersion }} errors={errors}>
        <Place position={position} chosen={place} />
        <Field name="from">
          <FieldLabel>
            <LocalePosition.FirstDay />
          </FieldLabel>
          <Input type="date" defaultValue={from} autoFocus={why === 'before'} aria-describedby={why === 'before' ? 'day-wrong' : undefined} />
          <FieldDescription>
            <LocalePosition.FirstDayNote />
            {stayingIn(position).length > 0 && !status.mayOnlyGive ? (
              <>
                {' '}
                <LocalePosition.FirstDayNotePlace />
              </>
            ) : null}
          </FieldDescription>
          <FieldError id={why === 'before' ? 'day-wrong' : undefined} />
        </Field>
        <Field name="until">
          <FieldLabel>
            <LocalePosition.TermEnds />
          </FieldLabel>
          <Input type="date" defaultValue={until} autoFocus={why === 'until'} aria-describedby={why === 'until' ? 'day-wrong' : undefined} />
          <FieldDescription>
            {spec.termYears === null ? null : (
              <>
                <LocalePosition.TermSaid years={spec.termYears} />{' '}
              </>
            )}
            <LocalePosition.TermEndsNote />
          </FieldDescription>
          <FieldError id={why === 'until' ? 'day-wrong' : undefined} />
        </Field>
        <FormActions>
          <Button type="submit" variant="solid">
            <LocalePosition.GiveNow />
          </Button>
        </FormActions>
      </SendForm>
      <SendForm plain to={`${at}/find`} hidden={{ looked }}>
        <Button type="submit" size="sm">
          <LocalePosition.FindAgain />
        </Button>
      </SendForm>
    </>
  )
}

/** The second: whom of those that were found. */
function People({ found, at, looked }: { found: Found; at: string; looked: string }) {
  if (found.people.length === 0) {
    return (
      <p>
        <LocalePosition.FoundNone />
      </p>
    )
  }
  return (
    <div className={styles.found}>
      <Note>
        <LocalePosition.Found count={found.people.length} />
      </Note>
      <Rows>
        {found.people.map(({ account, person, username }) => (
          <IndexRow key={account}>
            <IndexRowTitle render={<h3 />}>
              <bdi id={`of-${account}`}>{person}</bdi>
            </IndexRowTitle>
            {username ? (
              <IndexRowMeta>
                <bdi>{username}</bdi>
              </IndexRowMeta>
            ) : null}
            <div className={styles.under}>
              <SendForm plain to={`${at}/find`} hidden={{ looked, account }}>
                <Button type="submit" size="sm" id={`choose-${account}`} aria-labelledby={`choose-${account} of-${account}`}>
                  <LocalePosition.Choose />
                </Button>
              </SendForm>
            </div>
          </IndexRow>
        ))}
      </Rows>
      {found.more ? (
        <Note>
          <LocalePosition.FoundMore />
        </Note>
      ) : null}
    </div>
  )
}

/** Give a position to a member: looked for by name, chosen, and from when to when. Each step is this page again, a step further. */
export function Give({ position, at, giving, found, told }: { position: Position; at: string; giving?: Giving; /** Whom the name finds; nothing before there is one. */ found?: Found; /** What became of it, where it was sent before. */ told?: Told }) {
  const { holders } = position.status
  const { seats } = position.spec
  const chosen = giving && found?.people.find(({ account }) => account === giving.account)
  return (
    <Section id="give" title={holders.length > 0 ? <LocalePosition.GiveMore /> : <LocalePosition.Give />}>
      {chosen ? (
        <Days position={position} at={at} giving={giving} person={chosen.person} told={told} />
      ) : (
        <>
          {seats !== null && isFull(position) ? (
            <p>
              <LocalePosition.SeatsTaken seats={seats} />
            </p>
          ) : null}
          <SendForm to={`${at}/find`}>
            <Field name="looked">
              <FieldLabel>
                <LocalePosition.Member />
              </FieldLabel>
              <Input required defaultValue={giving?.looked} maxLength={200} autoComplete="off" />
              <FieldDescription>
                <LocalePosition.MemberNote />
              </FieldDescription>
            </Field>
            <FormActions>
              <Button type="submit" variant={giving ? 'outline' : 'solid'}>
                <LocalePosition.Find />
              </Button>
            </FormActions>
          </SendForm>
          {giving && found ? <People found={found} at={at} looked={giving.looked} /> : null}
        </>
      )}
    </Section>
  )
}
