import type { ScopeRequest } from '@fairgarden/id/lib/api/schemas'

/**
 * What another service says of somebody, taken apart into what the page has
 * words for and what it can only show as it is. It is that service's own data,
 * so nothing is taken to have the shape it should: each part is looked at by
 * itself, and one that is something else is shown by its plain name and value.
 * Nothing is left out, as the person has to see all that would be shared.
 */

/** What somebody is to the organization, as the service that keeps the membership says it. */
export const STANDINGS = ['active', 'probationary', 'lapsed', 'suspended', 'advisor', 'organizer'] as const
export type Standing = (typeof STANDINGS)[number]

export type Line =
  /** `since` where the two are said in one: of a membership that goes on, and of an advisor. */
  | { says: 'standing'; standing: Standing; since?: string }
  /** When they became a member: beside the other standings, which are since some other day. */
  | { says: 'joined'; since: string }
  /** What they hold and which committees they are on. */
  | { says: 'holds'; names: string[] }
  /** Whoever sets the organization up is told of as an officer. */
  | { says: 'officer' }
  /** What there are no words for: `value` is null for what is empty. */
  | { says: 'plain'; name: string; value: string | null }
  /** Why something is kept back, in the words of whoever keeps it back: null where they give none. */
  | { says: 'withheld'; reason: string | null }

/** As the service that keeps the membership calls them. */
const MEMBERSHIP = 'membership'
const OFFICERS = 'officers'

/** How far what is inside something else is taken apart. Past that it is shown as JSON. */
const DEEPEST = 4

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value)
const hasNothing = (value: unknown): boolean => value === null || value === undefined || value === '' || (typeof value === 'object' && Object.keys(value).length === 0)
const isStanding = (value: unknown): value is Standing => STANDINGS.some((standing) => standing === value)
const isNames = (value: unknown): value is string[] => Array.isArray(value) && value.every((name) => typeof name === 'string')

const MOMENT = /^(\d{4}-\d{2}-\d{2})(?:T(?:[01]\d|2[0-3]):\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2}))?$/
/** A day or a moment in ISO 8601, and one that there is: `Date` alone takes much else for one, and February 30 for March 2. */
const isMoment = (value: unknown): value is string => {
  const day = typeof value === 'string' ? MOMENT.exec(value)?.[1] : undefined
  if (day === undefined || Number.isNaN(Date.parse(value as string))) return false
  return new Date(day).toISOString().startsWith(day)
}

/**
 * The calendar day that something says, which is the same one wherever it is
 * read. The start of a day by UTC is one too: that is how a service keeps a day
 * it has no hour for. Undefined for a moment, which is on another day in
 * another time zone.
 */
export const calendarDay = (since: string): string | undefined => /^(\d{4}-\d{2}-\d{2})(?:T00:00(?::00(?:\.0+)?)?(?:Z|[+-]00:00))?$/.exec(since)?.[1]

const plain = (name: string, value: unknown, depth = 0): Line[] => {
  const line = (text: string | null): Line[] => [{ says: 'plain', name, value: text }]
  if (value === null || value === undefined || value === '') return line(null)
  if (typeof value !== 'object') return line(String(value))
  const inside = Object.entries(value)
  if (inside.length === 0) return line(null)
  if (Array.isArray(value)) return line(value.some((one) => typeof one === 'object' && one !== null) ? JSON.stringify(value) : value.map(String).join(', '))
  return depth < DEEPEST ? inside.flatMap(([key, one]) => plain(`${name}: ${key}`, one, depth + 1)) : line(JSON.stringify(value))
}

/** Each part by its own name, but for one that is empty as it is kept back: why is said after them all. */
const partsOf = (value: Record<string, unknown>, isKeptBack: (part: string) => boolean, name = (part: string) => part): Line[] =>
  Object.entries(value).flatMap(([part, one]) => (isKeptBack(part) && hasNothing(one) ? [] : plain(name(part), one)))

const membership = ({ status, since, roles, ...rest }: Record<string, unknown>, isKeptBack: (part: string) => boolean): Line[] => {
  const standing = isStanding(status) ? status : undefined
  const from = isMoment(since) ? since : undefined
  const isInOne = standing === 'active' || standing === 'advisor'
  /** Of what is said in another way than it should be. That it is nothing is nothing to say. */
  const asItIs = (name: string, value: unknown) => (value === null || value === undefined ? [] : plain(name, value))
  const lines: Line[] = standing ? [{ says: 'standing', standing, ...(isInOne && from ? { since: from } : {}) }] : asItIs('status', status)
  if (!from) lines.push(...asItIs('since', since))
  else if (!isInOne) lines.push({ says: 'joined', since: from })
  if (!isNames(roles)) lines.push(...asItIs('roles', roles))
  else {
    const isOfficer = standing === 'organizer' && roles.includes(OFFICERS)
    const names = isOfficer ? roles.filter((role) => role !== OFFICERS) : roles
    if (isOfficer) lines.push({ says: 'officer' })
    // Not that they hold nothing, where that is what isn't told.
    if (names.length > 0 || !(isOfficer || isKeptBack('roles'))) lines.push({ says: 'holds', names })
  }
  return [...lines, ...partsOf(rest, isKeptBack)]
}

/** All that would be shared of what another service supplies, and then what it keeps back. */
export const linesOf = ({ name, claims, supplied, withheld }: Pick<ScopeRequest, 'name' | 'claims' | 'supplied' | 'withheld'>): Line[] => {
  const said = Object.entries(supplied ?? {})
  // Of somebody it does not know, a service says nothing at all.
  const isUnknown = said.every(([, value]) => value === null || value === undefined)
  return [
    ...said.flatMap(([claim, value]) => {
      const isKeptBack = (part: string) => withheld.some((kept) => kept.claim === `${claim}.${part}`)
      if (hasNothing(value)) return isUnknown || withheld.some((kept) => kept.claim === claim || kept.claim.startsWith(`${claim}.`)) ? [] : plain(claim, value)
      if (!isRecord(value)) return plain(claim, value)
      if (claim === MEMBERSHIP) return membership(value, isKeptBack)
      // The only one of a scope that is called the same goes by the name over it.
      return partsOf(value, isKeptBack, claims.length > 1 || claim !== name ? (part) => `${claim}: ${part}` : undefined)
    }),
    ...withheld.flatMap(({ reason }): Line[] => (reason === null ? [] : [{ says: 'withheld', reason }])),
    // Once, however much of it there is.
    ...(withheld.some(({ reason }) => reason === null) ? [{ says: 'withheld', reason: null } as const] : []),
  ]
}

/** How much is shown at once: so many lines, and so many letters of what somebody else wrote in one. */
interface Room {
  lines: number
  letters: number
}
/** Beside what there is to select. */
export const FEW: Room = { lines: 8, letters: 300 }
/** Where they asked for all of it: far more than a service has to say of anybody, and no more than a page can take. */
export const MOST: Room = { lines: 200, letters: 2_000 }

const cut = (text: string, letters: number): string => (text.length > letters ? `${text.slice(0, letters).replace(/[\uD800-\uDBFF]$/, '').trimEnd()}…` : text)

/** What is between two names counts as well, or no number of empty ones would be too many. */
const BETWEEN = 2

const lengthOf = (line: Line): number =>
  line.says === 'withheld' ? (line.reason ?? '').length : line.says === 'plain' ? line.name.length + (line.value ?? '').length : line.says === 'holds' ? line.names.reduce((sum, name) => sum + name.length + BETWEEN, 0) : 0

/** The same line where there is room for all of it. */
const shortened = (line: Line, letters: number): Line => {
  if (lengthOf(line) <= letters) return line
  if (line.says === 'withheld') return { ...line, reason: line.reason && cut(line.reason, letters) }
  if (line.says === 'plain') {
    const name = cut(line.name, letters / 2)
    return { ...line, name, value: line.value && cut(line.value, letters - name.length) }
  }
  if (line.says !== 'holds') return line
  const names: string[] = []
  let left = letters
  for (const name of line.names) {
    if (left <= 0) return { ...line, names: [...names, '…'] }
    names.push(cut(name, left))
    left -= name.length + BETWEEN
  }
  return { ...line, names }
}

/** As much of it as there is room for: how many lines are left over, and whether anything is, of a line or of all of them. */
export const within = (lines: readonly Line[], room: Room): { lines: Line[]; more: number; isAll: boolean } => {
  const shown = lines.slice(0, room.lines).map((line) => shortened(line, room.letters))
  const more = lines.length - shown.length
  return { lines: shown, more, isAll: more === 0 && shown.every((line, index) => line === lines[index]) }
}
