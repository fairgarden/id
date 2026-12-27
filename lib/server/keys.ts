import { createHash, generateKeyPairSync, randomBytes } from 'node:crypto'
import { and, desc, eq, inArray, lt, notInArray, or, sql } from 'drizzle-orm'
import { algorithmOf, ConfigError, getConfig, type JsonWebKeyWithKid } from './config.ts'
import type { Database, Executor } from './db.ts'
import { logError } from './log.ts'
import { KEY_USES, oldKeys, sealedKeys as keys, type KeyUse } from './schema.ts'
import { seal, secretId, unseal, type SealingSecrets } from './sealing.ts'

/**
 * Signing keys for tokens, secrets for cookies and the keys the account's own
 * pages sign in with, and their rotation.
 *
 * By default all live in the database and rotate on their own: a new key is
 * created every `FG_ID_KEY_ROTATION_DAYS` (30), published for a day before it
 * signs anything so services that cache the JWKS pick it up first, and kept
 * for two more rotations after it stops signing so tokens it issued still
 * verify. Nothing has to be redeployed. Each is encrypted there, with a key
 * made from `FG_ID_SECRET`: see `sealing.ts`.
 *
 * `FG_ID_JWKS` and `FG_ID_COOKIE_SECRETS` take over from the database for a
 * deployment that wants its keys in its secret store. Then the first key or
 * secret signs, every one of them verifies, and `pnpm keys rotate --env`
 * prints the next value to set.
 *
 * Each tenant has keys of its own, made the first time its site is asked for
 * them and published as its own JWKS, so one site's tokens never verify on
 * another. The environment's keys
 * are only for a deployment serving one tenant: they would be every tenant's.
 */

export interface KeySet {
  /** Private JWKs, the one that signs first. */
  jwks: { keys: JsonWebKeyWithKid[] }
  /** Cookie secrets, the one that signs first. */
  cookieKeys: string[]
  /** Private JWKs the account's pages sign in with, as any service has: the one that signs first. */
  clientKeys: JsonWebKeyWithKid[]
  /** Changes whenever any list does. */
  version: string
}

interface KeyRow {
  kid: string
  /** A private JWK as JSON, or a cookie secret. */
  text: string
  /** Somebody asked for the next one before its time. */
  due: boolean
  createdAt: Date
}

/** How many keys to keep: the one signing, the one after it, and one before. */
const KEEP = 3
const DAY = 24 * 60 * 60 * 1000
const LOCK = 7_031_000_002

const timestamp = (date = new Date()): string =>
  date.toISOString().slice(0, 10).replace(/-/g, '')

/** An ES256 key, which FAPI 2.0 allows and every OIDC client can verify. */
export const generateSigningKey = (): JsonWebKeyWithKid => {
  const { privateKey } = generateKeyPairSync('ec', { namedCurve: 'P-256' })
  const jwk = privateKey.export({ format: 'jwk' }) as JsonWebKey
  return {
    ...jwk,
    kid: `${timestamp()}-${randomBytes(4).toString('hex')}`,
    alg: 'ES256',
    use: 'sig',
  }
}

export const generateCookieSecret = (): string => randomBytes(32).toString('base64url')

/** Keys without `use` or `alg` would rank below ones with them; say what they are. */
const normalize = (key: JsonWebKeyWithKid): JsonWebKeyWithKid => {
  const alg = algorithmOf(key)
  return { ...key, use: key.use ?? 'sig', ...(alg ? { alg } : {}) }
}

/**
 * What the keys in the database are sealed with. Only the embedded database
 * does without: it is in the same place as whatever would open it.
 */
export const sealingSecrets = (): SealingSecrets => {
  const { secrets, databaseUrl } = getConfig()
  const { current, ...others } = secrets
  if (current !== undefined) return { current, ...others }
  if (databaseUrl) {
    throw new ConfigError(
      'Set FG_ID_SECRET to a long random value: the keys this service keeps in its database are encrypted with it. `pnpm dist env setup` makes one'
    )
  }
  return { current: 'local development only', retired: [], upcoming: [] }
}

/** A key as it is kept: sealed with the secret in use. */
const sealedKey = async (tenant: string, use: KeyUse, text: string) => {
  const secrets = sealingSecrets()
  return { sealed: await seal(secrets, use, tenant, text), sealedWith: secretId(secrets.current) }
}

/**
 * Seal again the keys the secret before this one sealed, whichever tenants
 * they are of: a few at a time, as it goes along with every site's keys being
 * looked at, and a month is a long time. A tenant nobody visits in that month
 * has its own done too, when any other is. Returns how many were.
 *
 * The keys themselves stay as they are, so nothing that was signed with them
 * notices.
 */
export const resealKeys = async (database: Executor, limit = 50): Promise<number> => {
  const secrets = sealingSecrets()
  if (secrets.retired.length === 0) return 0
  const rows = await database
    .select()
    .from(keys)
    .where(inArray(keys.sealedWith, secrets.retired.map(secretId)))
    .limit(limit)
  let done = 0
  for (const { tenant, kid, use, sealed } of rows) {
    const text = await unseal(secrets, use, tenant, sealed).catch(() => undefined)
    if (text === undefined) {
      // Changed by something other than this service. The rest still count.
      console.warn(`[id] the key ${kid} of ${tenant} could not be opened with the secret that sealed it`)
      continue
    }
    // Only over what was read: another instance may have got to it first.
    await database
      .update(keys)
      .set(await sealedKey(tenant, use, text))
      .where(and(eq(keys.tenant, tenant), eq(keys.kid, kid), eq(keys.sealed, sealed)))
    done += 1
  }
  return done
}

/** How many keys are sealed with none of this deployment's secrets, so can never be read by it. */
export const countUnreadableKeys = async (database: Executor): Promise<number> => {
  const { current, retired, upcoming } = sealingSecrets()
  return database.$count(keys, notInArray(keys.sealedWith, [current, ...retired, ...upcoming].map(secretId)))
}

let unreadable = false

/** A tenant's keys of one kind, newest first: those this deployment's secrets open. */
const listKeys = async (database: Executor, tenant: string, use: KeyUse): Promise<KeyRow[]> => {
  const secrets = sealingSecrets()
  const rows = await database
    .select({ kid: keys.kid, sealed: keys.sealed, due: keys.due, createdAt: keys.createdAt })
    .from(keys)
    .where(and(eq(keys.tenant, tenant), eq(keys.use, use)))
    .orderBy(desc(keys.createdAt), desc(keys.kid))
  const opened: KeyRow[] = []
  for (const { kid, sealed, due, createdAt } of rows) {
    const text = await unseal(secrets, use, tenant, sealed).catch(() => undefined)
    if (text !== undefined) {
      opened.push({ kid, text, due, createdAt })
    } else if (!unreadable) {
      unreadable = true
      console.warn(
        `[id] a key in the database cannot be opened, most likely sealed with an FG_ID_SECRET this deployment does not have, so is left out. With none it can read, it makes new ones, and everyone on ${tenant} signs in again`
      )
    }
  }
  return opened
}

const ageOf = (row: Pick<KeyRow, 'createdAt'>, now: number): number => now - row.createdAt.getTime()

/**
 * Put the key that signs first: the newest one that has been published long
 * enough, or, before any has, the oldest there is.
 */
const order = <Row extends Pick<KeyRow, 'createdAt'>>(rows: Row[], rotationDays: number, now: number): Row[] => {
  const prepublish = Math.min(DAY, (rotationDays * DAY) / 2)
  const active = rows.find((row) => ageOf(row, now) >= prepublish) ?? rows[rows.length - 1]
  return active ? [active, ...rows.filter((row) => row !== active)] : []
}

/** A tenant's keys of one kind, with the next one made when the newest is due, keeping only the last few. */
const rotate = async (database: Database, tenant: string, use: KeyUse, rotationDays: number): Promise<KeyRow[]> => {
  const now = Date.now()
  const due = (rows: KeyRow[]) => rows.length === 0 || rows[0].due || ageOf(rows[0], now) >= rotationDays * DAY

  const rows = await listKeys(database, tenant, use)
  if (!due(rows)) return rows

  return database.transaction(async (tx) => {
    // Every instance may notice at once; only one should create the tenant's key.
    await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${tenant}, ${LOCK}))`)
    const current = await listKeys(tx, tenant, use)
    if (!due(current)) return current

    const key = use === 'cookie' ? undefined : generateSigningKey()
    const kid = key?.kid ?? `${timestamp()}-${randomBytes(4).toString('hex')}`
    const text = key ? JSON.stringify(key) : generateCookieSecret()
    await tx.insert(keys).values({ tenant, kid, use, ...(await sealedKey(tenant, use, text)) })

    // The new key, then the one in use and those before it, newest first,
    // which what is still out there was signed with. Those published and yet
    // to be used come last: there are several when they are asked for more
    // than once in a day, and losing one costs nobody anything. One this
    // deployment cannot read is another's, which may be signing with it, so it
    // goes only once it is too old for that.
    const known = current.map((row) => row.kid)
    const [active] = order(current, rotationDays, now)
    const waiting = active ? current.indexOf(active) : 0
    const kept = [kid, ...known.slice(waiting), ...known.slice(0, waiting)].slice(0, KEEP)
    const past = known.filter((one) => !kept.includes(one))
    const tooOld = lt(keys.createdAt, sql`now() - ${(KEEP + 1) * rotationDays} * interval '1 day'`)
    await tx
      .delete(keys)
      .where(
        and(
          eq(keys.tenant, tenant),
          eq(keys.use, use),
          notInArray(keys.kid, kept),
          past.length ? or(inArray(keys.kid, past), tooOld) : tooOld
        )
      )
    return listKeys(tx, tenant, use)
  })
}

const hash = (value: string): string =>
  createHash('sha256').update(value).digest('base64url').slice(0, 12)

/** Whose keys: a tenant, and whether the environment's keys may be its. */
export interface KeyOwner {
  tenant: string
  /** The deployment serves this tenant alone, so `FG_ID_JWKS` and `FG_ID_COOKIE_SECRETS` apply. */
  single: boolean
}

let warned = false

/** The environment's keys, for a deployment serving one tenant only. */
const fromEnvironment = ({ single }: KeyOwner) => {
  const { keys: settings } = getConfig()
  if (single) return { jwks: settings.jwks, cookieSecrets: settings.cookieSecrets }
  if ((settings.jwks || settings.cookieSecrets) && !warned) {
    warned = true
    console.warn('[id] FG_ID_JWKS and FG_ID_COOKIE_SECRETS are ignored: this deployment serves many tenants, and each keeps its own keys')
  }
  return { jwks: undefined, cookieSecrets: undefined }
}

export const loadKeys = async (database: Database, owner: KeyOwner): Promise<KeySet> => {
  const { keys: settings } = getConfig()
  const { jwks, cookieSecrets } = fromEnvironment(owner)
  const { tenant } = owner
  const now = Date.now()

  // Before the next rotation of FG_ID_SECRET does away with what opens them.
  // Nobody is kept from signing in over it: these can still be read.
  await resealKeys(database).catch((error: unknown) => logError('[id] sealing keys again failed', error))

  const kept = async (use: KeyUse) =>
    order(await rotate(database, tenant, use, settings.rotationDays), settings.rotationDays, now)
  const jwksIn = (rows: KeyRow[]) => rows.map(({ text }) => JSON.parse(text) as JsonWebKeyWithKid)

  const signing = jwks ? jwks.keys.map(normalize) : jwksIn(await kept('sig'))
  const cookieRows = cookieSecrets ? undefined : await kept('cookie')
  const cookieKeys = cookieSecrets ?? cookieRows!.map(({ text }) => text)
  const clientKeys = jwksIn(await kept('client'))

  return {
    jwks: { keys: signing },
    cookieKeys,
    clientKeys,
    version: [
      ...signing.map((key) => key.kid),
      ...(cookieRows ? cookieRows.map((row) => row.kid) : cookieKeys.map(hash)),
      ...clientKeys.map((key) => key.kid),
    ].join(','),
  }
}

/**
 * Have keys replaced before their time: one tenant's, or every tenant's.
 *
 * As they would be anyway, the next one is made when the site is next visited,
 * published for a day and then used, and nobody notices. With `retire`, for
 * keys that may have leaked, they are gone there and then: nothing they signed
 * is good any more, and new ones are made and used at once.
 *
 * Makes none itself, so it needs no `FG_ID_SECRET`. Whoever runs it seldom has
 * the one in production, which on Vercel nobody can read back, and a key sealed
 * with another would be no use there. Returns what was asked for, or gone.
 */
export const replaceKeys = (
  database: Executor,
  { tenant, uses = KEY_USES, retire = false }: { tenant?: string; uses?: readonly KeyUse[]; retire?: boolean }
): Promise<Array<{ tenant: string; use: KeyUse; kid: string }>> =>
  database.transaction(async (tx) => {
    const which = and(inArray(keys.use, [...uses]), tenant === undefined ? undefined : eq(keys.tenant, tenant))
    const what = { tenant: keys.tenant, use: keys.use, kid: keys.kid }
    if (!retire) return tx.update(keys).set({ due: true }).where(which).returning(what)
    // And what the release before would sign with if it were rolled back to,
    // which is there for whoever has the database to read. A site not visited
    // since has no others, so they count. Goes with the table.
    const old = await tx
      .delete(oldKeys)
      .where(
        and(
          inArray(oldKeys.use, uses.filter((use) => use !== 'client')),
          tenant === undefined ? undefined : eq(oldKeys.tenant, tenant)
        )
      )
      .returning({ tenant: oldKeys.tenant, use: oldKeys.use, kid: oldKeys.kid })
    return [...(await tx.delete(keys).where(which).returning(what)), ...old]
  })

/** A tenant's keys, as far as can be said without opening them: so with no `FG_ID_SECRET`. */
export const describeKeys = async (
  database: Executor,
  tenant: string
): Promise<Array<{ kid: string; use: KeyUse; createdAt: Date; signing: boolean; due: boolean }>> => {
  const { rotationDays } = getConfig().keys
  const now = Date.now()
  const rows = await database
    .select({ kid: keys.kid, use: keys.use, due: keys.due, createdAt: keys.createdAt })
    .from(keys)
    .where(eq(keys.tenant, tenant))
    .orderBy(desc(keys.createdAt), desc(keys.kid))
  return KEY_USES.flatMap((use) => {
    const ofUse = rows.filter((row) => row.use === use)
    // Only the newest has one to come after it.
    const asked = ofUse[0]?.due === true
    return order(ofUse, rotationDays, now).map((row, index) => ({
      ...row,
      signing: index === 0,
      due: asked && row === ofUse[0],
    }))
  })
}
