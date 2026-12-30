import { Fragment, type ReactNode } from 'react'
import type { Position } from '@fairgarden/id/lib/api/schemas'
import { dayAs, isToCome } from '@fairgarden/id/lib/day'
import { LocalePositions } from './_locales'

type Holder = Position['status']['holders'][number]

/** What a position is part of, by the name it has in the documents, or the one that everybody knows. */
export function BodyName({ body }: { body: Position['spec']['body'] }): ReactNode {
  if (!body) return <LocalePositions.Others />
  if (body.name) return <bdi>{body.name}</bdi>
  if (body.id === 'officers') return <LocalePositions.Officers />
  if (body.id === 'board') return <LocalePositions.Board />
  if (body.id === 'executive') return <LocalePositions.Executive />
  // A committee whose name the documents don't have: its own, with a capital.
  return <bdi>{body.id.replaceAll('-', ' ').replace(/^\p{L}/u, (letter) => letter.toUpperCase())}</bdi>
}

/** Somebody by name, or that they have none here. */
export const personIn = async (person: string | null): Promise<string> => person ?? (await LocalePositions.Somebody.text())

/** In one line: who, since when, and until when. */
export async function HeldLine({ held: { person, from, until } }: { held: Holder }) {
  const who = await personIn(person)
  if (from && isToCome(from)) return until ? <LocalePositions.HeldBeginsUntil person={who} from={dayAs(from)} until={dayAs(until)} /> : <LocalePositions.HeldBegins person={who} from={dayAs(from)} />
  if (from && until) return <LocalePositions.HeldFromUntil person={who} from={dayAs(from)} until={dayAs(until)} />
  if (from) return <LocalePositions.HeldFrom person={who} from={dayAs(from)} />
  if (until) return <LocalePositions.HeldUntil person={who} until={dayAs(until)} />
  return <LocalePositions.Held person={who} />
}

/** The same, under their name. */
export function HeldDays({ held: { from, until } }: { held: Pick<Holder, 'from' | 'until'> }) {
  if (from && isToCome(from)) return until ? <LocalePositions.BeginsUntil from={dayAs(from)} until={dayAs(until)} /> : <LocalePositions.Begins from={dayAs(from)} />
  if (from) return until ? <LocalePositions.FromUntil from={dayAs(from)} until={dayAs(until)} /> : <LocalePositions.From from={dayAs(from)} />
  return until ? <LocalePositions.Until until={dayAs(until)} /> : <LocalePositions.FromUnknown />
}

/** To whoever set the organization up: that they may change positions until somebody else begins who may, and who that is. Nothing for anybody else. */
export async function MayUntil({ status: { mayChangeUntil: until } }: Pick<Position, 'status'>) {
  return until && <LocalePositions.MayUntil on={dayAs(until.on)} person={await personIn(until.person)} />
}

/** To whoever kept all of this until the documents left it to others: which of these need somebody, and that giving them is all they can do. Nothing for anybody else. */
export async function OnlyGive({ positions, locale }: { positions: readonly Position[]; locale: string }) {
  // Each title once and by itself, whichever way that is read.
  const titles = [...new Set(positions.filter(({ status }) => status.mayOnlyGive).map(({ spec }) => `\u2068${spec.title}\u2069`))]
  return titles.length > 0 && <LocalePositions.OnlyGive positions={new Intl.ListFormat(locale, { type: 'disjunction' }).format(titles)} />
}

/** What there is to know of a position, one after the other: that somebody is elected to it, that the documents have it no more, for how long, and how many at once. None of it of one that nothing is said of. */
export const factsOf = ({ elected, noLongerInDocuments, termYears, seats }: Position['spec']): ReactNode[] => [
  ...(elected ? [<LocalePositions.Elected key="elected" />] : []),
  ...(noLongerInDocuments ? [<LocalePositions.Gone key="gone" />] : []),
  ...(termYears === null ? [] : [<LocalePositions.Term key="term" years={termYears} />]),
  ...(seats === null ? [] : [<LocalePositions.Seats key="seats" seats={seats} />]),
]

/** Several facts on one line, with a dot between two. */
export const Facts = ({ facts }: { facts: readonly ReactNode[] }) =>
  facts.map((fact, at) => (
    <Fragment key={at}>
      {at > 0 ? ' · ' : null}
      {fact}
    </Fragment>
  ))
