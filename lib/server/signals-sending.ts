import { setTimeout as wait } from 'node:timers/promises'
import { and, eq, getTableColumns, gt, inArray, lte, notExists, or, sql } from 'drizzle-orm'
import { alias } from 'drizzle-orm/pg-core'
import { sendEvent, type ClaimValue, type SecurityEvent } from '@fairgarden/policy/signals'
import { accountClaims, findAccount } from './accounts.ts'
import { env, type Service } from './config.ts'
import { db } from './db.ts'
import { logError, withoutValues } from './log.ts'
import { asOneRequest, hasSomethingToTell } from './passing.ts'
import { decidedFor, decideRelease } from './policy.ts'
import { currentSigningKey, siteProvider } from './provider.ts'
import { membersServiceOf } from './organization.ts'
import { holdersNow, tellOfToday } from './positions.ts'
import { signals } from './schema.ts'
import { claimsByScope, isOurs, OWN_CLAIMS } from './scopes.ts'
import { ADDRESSES, allowedTo, GIVEN_UP_DAYS, KEEPER, NEVER_TOLD, POSITIONS } from './signals.ts'
import { isPreview, type Site } from './site.ts'

/**
 * Telling the services of a site what `signals.ts` has written down for them,
 * each at `/api/v1alpha1/securityevents` under the URL it is enrolled with. The
 * contract is `@fairgarden/policy`'s: see its `signals.ts`.
 *
 * It is done once whoever brought it about has their answer, so nobody waits
 * for a service that is slow, and nothing they did fails with one that is down.
 * What was not taken is tried again as anybody comes by, less and less often.
 *
 * An event says what is true as it is sent, and not what was when it was
 * written: what a claim is, and whether that service may know it, by what the
 * person said and by the organization's documents, are read after the moment
 * that the event is dated by. A sign-in at the same time is dated in the same
 * way, so whichever of the two comes last, the service ends with what is true.
 *
 * Each service has a line of its own, so one that is down holds up no other.
 * What they read and write takes turns, so that all of them together do not
 * hold up whoever opens a page meanwhile.
 */

type Row = typeof signals.$inferSelect

/** While one is being sent nobody else sends it: far longer than a service is waited for. */
const LEASE_S = 90
/** Sent to one service at once, and read together before that. */
const MOST_AT_ONCE = 10
/** Tried again right away, once, in case it was only a moment; then after this, and twice as long each time. */
const RIGHT_AWAY_S = 2
const FIRST_WAIT_S = 30
const LONGEST_WAIT_S = 60 * 60
const waitAfter = (attempts: number) => (attempts === 1 ? RIGHT_AWAY_S : Math.min(FIRST_WAIT_S * 2 ** (attempts - 2), LONGEST_WAIT_S))

// Kept on globalThis, as the database is: each kind of route has a copy of
// this module, and together they are to take no more than one would.
const LANES = Symbol.for('@fairgarden/id/signals-lanes')
interface Lanes {
  /** Fewer than the connections there are: see `db.ts`. */
  lanes: Promise<void>[]
  last: number
}

/** Read or write something for this once one of them is free. Nothing that is part of it may ask for one. */
const inLane = async <T>(act: () => Promise<T>): Promise<T> => {
  const shared = ((globalThis as { [LANES]?: Lanes })[LANES] ??= { lanes: [Promise.resolve(), Promise.resolve()], last: 0 })
  const { lanes } = shared
  const mine = (shared.last += 1) % lanes.length
  const done = lanes[mine].then(act)
  lanes[mine] = done.then(
    () => undefined,
    () => undefined
  )
  return done
}

const now = sql`clock_timestamp()`
const inSeconds = (seconds: number) => sql`clock_timestamp() + ${seconds} * interval '1 second'`

/** This very row, as it was sent: another has its place once more was written to it. */
const asSent = ({ tenant, accountId, clientId, kind, sid, jti }: Row) =>
  and(eq(signals.tenant, tenant), eq(signals.accountId, accountId), eq(signals.clientId, clientId), eq(signals.kind, kind), eq(signals.sid, sid), eq(signals.jti, jti))

const ended = alias(signals, 'ended')
/** That every session of somebody is over goes to a service before anything else about them: what follows may be of whoever has the account now. */
const inItsTurn = async () =>
  or(
    eq(signals.kind, 'sessions-ended'),
    notExists(
      (await db())
        .select({ one: sql`1` })
        .from(ended)
        .where(and(eq(ended.tenant, signals.tenant), eq(ended.accountId, signals.accountId), eq(ended.clientId, signals.clientId), eq(ended.kind, 'sessions-ended')))
    )
  )

/** Which services there is something for by now, or in a moment. */
const waitingFor = async (tenant: string): Promise<string[]> => {
  const rows = await (await db()).selectDistinct({ clientId: signals.clientId }).from(signals).where(and(eq(signals.tenant, tenant), lte(signals.nextAt, inSeconds(RIGHT_AWAY_S))))
  return rows.map(({ clientId }) => clientId)
}

/**
 * Take on what is to be sent to a service now, if nobody has: that something is
 * over before what else changed. What is taken for the first time is dated. That
 * every session is over is from when it was written, as nobody signs in while
 * it is; and the rest is from now, but no later than a minute after it was
 * written, which was committed by then.
 */
const take = async (tenant: string, service: string): Promise<Row[]> => {
  const database = await db()
  const { accountId, clientId, kind, sid } = signals
  const due = database.$with('due').as(
    database
      .select({ accountId, clientId, kind, sid })
      .from(signals)
      .where(and(eq(signals.tenant, tenant), eq(clientId, service), lte(signals.nextAt, now), gt(signals.expiresAt, now), await inItsTurn()))
      .orderBy(eq(kind, 'claims-changed'), signals.nextAt)
      .limit(MOST_AT_ONCE)
      .for('update', { skipLocked: true })
  )
  return database
    .with(due)
    .update(signals)
    .set({
      happenedAt: sql`coalesce(${signals.happenedAt}, case ${kind} when 'sessions-ended' then ${signals.changedAt} else least(${now}, ${signals.changedAt} + interval '1 minute') end)`,
      attempts: sql`${signals.attempts} + 1`,
      nextAt: inSeconds(LEASE_S),
    })
    .from(due)
    .where(and(eq(signals.tenant, tenant), eq(accountId, due.accountId), eq(clientId, due.clientId), eq(kind, due.kind), eq(sid, due.sid)))
    .returning(getTableColumns(signals))
}

/** How long until there is something to send it: undefined where there is nothing at all. It is a moment at least, as what somebody is just writing to is not to be had yet. */
const secondsUntilNext = async (tenant: string, service: string): Promise<number | undefined> => {
  const [{ seconds }] = await (await db())
    .select({ seconds: sql<number | null>`extract(epoch from min(${signals.nextAt}) - ${now})::float8` })
    .from(signals)
    .where(and(eq(signals.tenant, tenant), eq(signals.clientId, service), gt(signals.expiresAt, now), await inItsTurn()))
  return seconds === null ? undefined : Math.max(0.2, seconds)
}

const giveUp = async (tenant: string, services: Service[]): Promise<void> => {
  const database = await db()
  const old = database.select({ ctid: sql`ctid` }).from(signals).where(and(eq(signals.tenant, tenant), lte(signals.expiresAt, now))).for('update', { skipLocked: true })
  const gone = await database.delete(signals).where(inArray(sql`ctid`, old)).returning({ clientId: signals.clientId })
  for (const [clientId, { length }] of Map.groupBy(gone, (row) => row.clientId)) {
    if (serviceOf(services, clientId)?.url) console.warn(`[id] ${clientId} took none of ${length} events in ${GIVEN_UP_DAYS} days, and is not told of them any more`)
  }
}

/** Which service a row is for: by its client ID, or as the one that keeps the membership, whichever that is. */
const serviceOf = (services: Service[], clientId: string): Service | undefined => (clientId === KEEPER ? membersServiceOf(services) : services.find(({ id }) => id === clientId))

/** What is so of somebody, all at one moment. */
interface AsItIs {
  claims: Readonly<Record<string, unknown>>
  /** What each service may know of them, as they said. */
  allowed: Map<string, Set<string>>
  /** The services that have yet to take that their sessions are over. */
  before: Set<string>
}

const readNow = async (tenant: string, accountId: string): Promise<AsItIs> =>
  (await db()).transaction(
    async (tx) => {
      const account = await findAccount(tx, tenant, accountId)
      const over = await tx
        .select({ clientId: signals.clientId })
        .from(signals)
        .where(and(eq(signals.tenant, tenant), eq(signals.accountId, accountId), eq(signals.kind, 'sessions-ended')))
      return { claims: account ? accountClaims(account) : {}, allowed: await allowedTo(tx, tenant, accountId), before: new Set(over.map(({ clientId }) => clientId)) }
    },
    { isolationLevel: 'repeatable read', accessMode: 'read only' }
  )

const own = new Set(Object.values(OWN_CLAIMS).flat())

/** What an event says of each claim it is about: nothing at all, where there is nothing that this service has to say of any. */
const said = (row: Row, { claims, allowed }: AsItIs, released: ReadonlySet<string>, scopes: Readonly<Record<string, readonly string[]>>): Record<string, ClaimValue> => {
  const agreed = allowed.get(row.clientId) ?? new Set()
  const has = (some: ReadonlySet<string>, claim: string) => [...some].some((scope) => scopes[scope]?.includes(claim))
  const values: Record<string, ClaimValue> = {}
  for (const claim of [...row.claims, ...row.scopes.flatMap((scope) => scopes[scope] ?? [])]) {
    const value = claims[claim] ?? null
    if (!has(agreed, claim)) values[claim] = null
    // Another service's to say, and what an address is now is for a sign-in: no event can have it.
    else if (has(released, claim) && own.has(claim) && (value === null || !ADDRESSES.includes(claim))) values[claim] = value as ClaimValue
  }
  // A change of what the documents keep from it is nothing to tell it of. What it may have from before they did, it is
  // told that it may not, once there is something else to tell.
  if (Object.keys(values).length > 0) {
    for (const claim of [...agreed].filter((scope) => !released.has(scope)).flatMap((scope) => scopes[scope] ?? [])) {
      if (!has(released, claim)) values[claim] = null
    }
  }
  return values
}

type Told = { event: SecurityEvent } | 'nothing' | 'later'

/** What to send for a row: once it is dated, so nothing in it is from before then. */
const eventFor = async (site: Site, service: Service, services: Service[], row: Row, read: (accountId: string) => Promise<AsItIs>): Promise<Told> => {
  const event = { sub: row.accountId, at: row.happenedAt!, jti: row.jti }
  if (row.kind === 'sessions-ended') return { event: { ...event, kind: row.kind } }
  if (row.kind === 'sign-in-ended') return { event: { ...event, kind: row.kind, sid: row.sid } }
  // How many is all there is room for, and it is told each time: the same number can be of others.
  if (row.clientId === KEEPER) {
    const holds = await holdersNow(await db(), site.tenant, { accounts: [row.accountId] })
    return { event: { ...event, kind: row.kind, claims: { [POSITIONS]: new Set(holds.map(({ position }) => position.id)).size } } }
  }
  const is = await read(row.accountId)
  if (is.before.has(row.clientId)) return 'later'
  const agreed = [...(is.allowed.get(row.clientId) ?? [])]
  // Where it cannot be decided this throws, and it is tried again.
  const released = agreed.length
    ? (await decideRelease(site, { user: { name: row.accountId }, client: { id: service.id, name: service.name, ours: isOurs(site, service) }, scopes: agreed, purpose: 'Release' })).scopes
    : []
  const { openid: _who, ...all } = claimsByScope(services)
  const scopes = Object.fromEntries(Object.entries(all).map(([scope, claims]) => [scope, claims.filter((claim) => claim !== NEVER_TOLD)]))
  const claims = said(row, is, new Set(released), scopes)
  return Object.keys(claims).length > 0 ? { event: { ...event, kind: row.kind, claims } } : 'nothing'
}

/** Said to take nothing, for each site and service: once, until it takes something, as one that has no place for events at all is tried for days. */
const silent = new Set<string>()

/** Send a service what was taken on for it, all of it at once. */
const send = async (site: Site, services: Service[], clientId: string, rows: Row[]): Promise<void> => {
  const database = await db()
  const service = serviceOf(services, clientId)
  const key = await currentSigningKey(site)
  const people = new Map<string, Promise<AsItIs>>()
  const read = (accountId: string) => {
    const reading = people.get(accountId) ?? readNow(site.tenant, accountId)
    people.set(accountId, reading)
    return reading
  }
  const which = `${site.tenant} ${clientId}`
  let refused: string | undefined
  await Promise.all(
    rows.map(async (row) => {
      try {
        // One that is not here any more, or that only ever was an app of somebody's, has nowhere to be told.
        const { result: told, keep } = await inLane(() => decidedFor(async () => (service?.url ? eventFor(site, service, services, row, read) : 'nothing')))
        if (told === 'later') {
          await inLane(async () => database.update(signals).set({ nextAt: now }).where(asSent(row)))
          return
        }
        if (told !== 'nothing') {
          await sendEvent({ issuer: site.issuer, key, to: service!.url! }, told.event)
          silent.delete(which)
        }
        await inLane(async () => {
          if (told !== 'nothing') await keep()
          await database.delete(signals).where(asSent(row))
        })
      } catch (error) {
        if (row.attempts > 1) refused = withoutValues(error).message
        await inLane(async () => database.update(signals).set({ nextAt: inSeconds(waitAfter(row.attempts)) }).where(asSent(row)))
      }
    })
  )
  if (refused !== undefined && !silent.has(which)) {
    silent.add(which)
    console.warn(`[id] ${clientId} has not taken what it is told of somebody yet: ${refused}`)
  }
}

/** A preview is not the site, and may share its database with it: what is done on one, the site tells of. */
const speaksForSite = (site: Site): boolean => !isPreview(site) && env('VERCEL_ENV') !== 'preview'

const tellService = async (site: Site, services: Service[], clientId: string): Promise<void> => {
  for (;;) {
    const rows = await inLane(() => take(site.tenant, clientId))
    // Each round is a request of its own, as whose an account is by then is what counts.
    if (rows.length > 0) await asOneRequest(() => send(site, services, clientId, rows))
    const next = await inLane(() => secondsUntilNext(site.tenant, clientId))
    if (next === undefined || next > RIGHT_AWAY_S) return
    await wait(next * 1000)
  }
}

/** Tell the services of a site what they have yet to be told, as far as it can be now. */
export const tellServices = async (site: Site): Promise<void> => {
  if (!speaksForSite(site)) return
  const { tenant } = site
  const { services } = await siteProvider(site)
  await giveUp(tenant, services)
  await inLane(async () => (await db()).transaction((tx) => tellOfToday(tx, tenant)))
  await Promise.all((await waitingFor(tenant)).map((clientId) => tellService(site, services, clientId)))
}

/** How often it is looked for what is left from before, for each tenant. */
const LOOK_AGAIN_MS = 15_000
const looked = new Map<string, number>()

/** Have the services told `later`, once the request that this is part of has its answer: of what it brought about, and now and then of what is left from others. */
export const tellAfter = (site: Site, later: (task: () => Promise<void>) => void): void => {
  const { tenant } = site
  if (!hasSomethingToTell() && Date.now() - (looked.get(tenant) ?? 0) < LOOK_AGAIN_MS) return
  looked.set(tenant, Date.now())
  later(() => tellServices(site).catch((error: unknown) => logError('[id] the services could not be told what changed', error)))
}
