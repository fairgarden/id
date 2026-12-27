import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { parseArgs } from 'node:util'
import { and, asc, desc, eq, gte, like } from 'drizzle-orm'
import { toEntry } from '@fairgarden/policy/drizzle'
import { saveLogo } from './brand.ts'
import { openConnection, type Connection } from './db.ts'
// Relative, as Node resolves no alias.
// eslint-disable-next-line no-relative-import-paths/no-relative-import-paths
import { parseName } from '../names.ts'
import { countUnreadableKeys, describeKeys, generateSigningKey, replaceKeys, resealKeys } from './keys.ts'
import { withoutValues } from './log.ts'
import { resealUsernameKeys } from './username-digests.ts'
import { resealVerifications } from './verifications.ts'
import { declaredMigrations, migrate, readMigrations, rollback, status } from '@fairgarden/distribution/migrations'
import { getConfig, type JsonWebKeyWithKid } from './config.ts'
import { listClients, removeClient, saveClient } from './clients.ts'
import { isOpenedUnproven, setupKeysOf, standingOf } from './organization.ts'
import { KEY_USES, policyDecisions, tenants, type KeyUse } from './schema.ts'
import { forgetTenants, saveTenant } from './site.ts'
import { describeStorage } from './storage.ts'

/**
 * `pnpm db:*` and `pnpm keys`, run by Node itself (it strips the types), so
 * everything this imports keeps to syntax Node can strip.
 */

const ROOT = path.resolve(import.meta.dirname, '..', '..')
// Where they are, and the journal table and lock they run under: package.json says.
const MIGRATIONS = declaredMigrations(ROOT)!

// The same files Next reads, highest precedence first; the environment wins.
const loadEnv = () => {
  const mode = process.env.NODE_ENV ?? 'development'
  for (const file of [`.env.${mode}.local`, '.env.local', `.env.${mode}`, '.env']) {
    try {
      process.loadEnvFile(path.join(ROOT, file))
    } catch {
      // not there
    }
  }
}

const withConnection = async <T>(fn: (connection: Connection) => Promise<T>): Promise<T> => {
  const connection = await openConnection({ autoMigrate: false })
  console.error(`Using the ${connection.describe}`)
  try {
    return await fn(connection)
  } finally {
    await connection.close()
  }
}

const USAGE = `Usage:
  pnpm db:status                     what has run, and what is pending
  pnpm db:migrate                    apply pending migrations
  pnpm db:rollback [--steps N]       roll back the latest N migrations (default 1)
  pnpm db:rollback --to TAG          roll back everything after TAG (0 for all)
  pnpm db:generate --name NAME       write the next migration from lib/server/schema.ts

  Every command below works on one tenant: --tenant HOST, which defaults to
  FG_TENANT for a deployment serving one.

  pnpm tenants list                  the tenants a deployment for many serves
  pnpm tenants add HOST [--name N]   serve a tenant, under a name of its own; one with a name for
                                     each language is '{"en": "Acme", "es": "Acme Mundial"}',
                                     here and for a service
  pnpm tenants key HOST              what the first account on a new site is made with
  pnpm tenants remove HOST           stop serving it; its rows stay
  pnpm tenants logo HOST FILE [--dark FILE] [--service ID]
                                     show a logo of its own, SVG or PNG, on the whole site, or for
                                     one service by its client ID (id for this one); --dark is for
                                     dark pages
  pnpm tenants logo HOST --remove [--service ID]
                                     show the deployment's again

  pnpm clients list                  services enrolled for a tenant
  pnpm clients add ID --url URL [--name N] [--redirect-uri U...] [--logout-uri U...]
        [--claims 'scope:claim,claim ...'] [--claims-endpoint U] [--jwks-uri U]
                                     enrol a service, which signs in with the keys it publishes at
                                     --jwks-uri, by default URL/auth/jwks
  pnpm clients remove ID

  pnpm keys list                     what is in the database: token signing keys (sig), cookie secrets
                                     (cookie) and the keys the account's own pages sign in with (client)
  pnpm keys rotate [--use sig|cookie|client ...] [--all-tenants]
                                     replace them all, or those, before their time: the next ones are
                                     published for a day, then used
  pnpm keys rotate --retire          after a leak: do away with them now, and what they signed with
                                     them, which for cookies signs everyone out. Either needs only the
                                     database: the running service makes the new ones
  pnpm keys reseal                   encrypt again, with the FG_ID_SECRET in use, every tenant's keys
                                     that the one before it encrypted, so that one can be let go.
                                     Happens by itself as the service runs; needs both secrets
  pnpm keys generate                 print a JWK Set for FG_ID_JWKS
  pnpm keys rotate --env             print the next FG_ID_JWKS, from the current one

  pnpm policy:log [--subject SUB] [--decision NAME] [--since 24h] [--limit N]
                                     decisions, as OPA decision log JSON lines
`

/** `--tenant`, or the one tenant `FG_TENANT` names; read once the env files are loaded. */
const tenantOf = (given: string | undefined): string => {
  const tenant = (given ?? process.env.FG_TENANT)?.trim().toLowerCase()
  if (!tenant) throw new Error('Which tenant? Pass --tenant HOST, or set FG_TENANT.')
  return tenant
}

const TENANT = { tenant: { type: 'string' } } as const

const commands: Record<string, (args: string[]) => Promise<void>> = {
  async 'db status'() {
    await withConnection(async ({ pool }) => {
      const rows = await status(pool, MIGRATIONS.directory, MIGRATIONS)
      for (const row of rows) {
        const when = row.appliedAt ? row.appliedAt.toISOString() : ''
        const down = row.reversible ? '' : ' (no down migration)'
        console.log(`${row.state.padEnd(8)} ${row.tag}${down} ${when}`.trimEnd())
      }
    })
  },

  async 'db migrate'() {
    await withConnection(async ({ pool }) => {
      const applied = await migrate(pool, MIGRATIONS.directory, MIGRATIONS)
      console.log(applied.length ? `Applied ${applied.join(', ')}` : 'Already up to date')
    })
  },

  async 'db rollback'(args) {
    const { values } = parseArgs({
      args,
      options: { steps: { type: 'string' }, to: { type: 'string' } },
    })
    await withConnection(async ({ pool }) => {
      const rolledBack = await rollback(pool, MIGRATIONS.directory, MIGRATIONS, {
        steps: values.steps ? Number(values.steps) : undefined,
        to: values.to,
      })
      console.log(rolledBack.length ? `Rolled back ${rolledBack.join(', ')}` : 'Nothing to roll back')
    })
  },

  async 'db generate'(args) {
    const result = spawnSync('drizzle-kit', ['generate', ...args], {
      cwd: ROOT,
      stdio: 'inherit',
      shell: process.platform === 'win32',
    })
    if (result.status !== 0) process.exit(result.status ?? 1)

    // drizzle-kit only writes the way forward; leave a place for the way back.
    for (const { tag, down } of readMigrations(MIGRATIONS.directory)) {
      const file = path.join(MIGRATIONS.directory, `${tag}.down.sql`)
      if (down || existsSync(file)) continue
      writeFileSync(
        file,
        `-- Undoes ${tag}.sql. drizzle-kit does not write these; until the\n` +
          `-- statements below are filled in, this migration cannot be rolled back.\n` +
          `-- Separate statements with a line reading: --> statement-breakpoint\n`
      )
      console.log(`Write the rollback for ${tag} in drizzle/${tag}.down.sql`)
    }
  },

  async 'keys list'(args) {
    const { values } = parseArgs({ args, options: TENANT })
    const tenant = tenantOf(values.tenant)
    if (getConfig().keys.jwks) console.log('FG_ID_JWKS is set, so a deployment for one tenant signs with it instead.')
    await withConnection(async ({ database }) => {
      for (const key of await describeKeys(database, tenant)) {
        const role = key.signing ? 'signing' : 'verify'
        const next = key.due ? '  to be replaced' : ''
        console.log(`${key.use.padEnd(6)} ${role.padEnd(7)} ${key.kid} ${key.createdAt.toISOString()}${next}`)
      }
    })
  },

  async 'keys rotate'(args) {
    const { values } = parseArgs({
      args,
      options: {
        retire: { type: 'boolean' },
        env: { type: 'boolean' },
        use: { type: 'string', multiple: true },
        'all-tenants': { type: 'boolean' },
        ...TENANT,
      },
    })
    if (values.env) {
      // The new key signs; the two before it keep verifying what they signed.
      const current = getConfig().keys.jwks?.keys ?? []
      const next: JsonWebKeyWithKid[] = [generateSigningKey(), ...current.slice(0, 2)]
      console.log(JSON.stringify({ keys: next }))
      console.error('Set FG_ID_JWKS to the line above and redeploy.')
      return
    }
    const all = values['all-tenants'] === true
    if (all && values.tenant) throw new Error('Pass --tenant HOST or --all-tenants, not both.')
    const unknown = values.use?.find((use) => !(KEY_USES as readonly string[]).includes(use))
    if (unknown !== undefined) throw new Error(`--use takes ${KEY_USES.join(', ')}, not ${unknown}.`)
    const uses = (values.use as KeyUse[] | undefined) ?? KEY_USES
    const tenant = all ? undefined : tenantOf(values.tenant)
    const retire = values.retire === true
    await withConnection(async ({ database }) => {
      const replaced = await replaceKeys(database, { tenant, uses, retire })
      if (replaced.length === 0) {
        // Said as a failure: after a leak, a hostname mistyped must not pass for done.
        throw new Error(`${tenant ?? 'No tenant'} has ${tenant ? 'no ' : 'any '}${uses.join(', ')} keys in this database. Nothing was changed.`)
      }
      for (const site of [...new Set(replaced.map((key) => key.tenant))].sort()) {
        const own = replaced.filter((key) => key.tenant === site)
        console.log(`${site}  ${uses.filter((use) => own.some((key) => key.use === use)).join(', ')}`)
        if (retire) for (const key of own) console.log(`  gone: ${key.use.padEnd(6)} ${key.kid}`)
      }
      console.log(
        retire
          ? 'The running service makes new ones, and uses them, within a minute of each site’s next visit. Signing in can fail until it has.' +
              (uses.includes('cookie') ? ' Everyone there signs in again.' : '')
          : 'The running service makes the next ones within a minute of each site’s next visit, and uses them from a day later. Nobody is signed out.'
      )
      if (getConfig().keys.jwks || getConfig().keys.cookieSecrets) {
        console.log('FG_ID_JWKS or FG_ID_COOKIE_SECRETS is set here too, which this does not change: see pnpm keys rotate --env.')
      }
    })
  },

  async 'keys reseal'() {
    await withConnection(async ({ database }) => {
      let done = 0
      for (const reseal of [resealKeys, resealVerifications, resealUsernameKeys]) {
        for (let batch = await reseal(database); batch > 0; batch = await reseal(database)) done += batch
      }
      console.log(done ? `Sealed ${done} again.` : 'Nothing is sealed with the secret before.')
      const unreadable = await countUnreadableKeys(database)
      if (unreadable) console.log(`${unreadable} are sealed with a secret that is not set here, and cannot be read.`)
    })
  },

  async 'keys generate'() {
    console.log(JSON.stringify({ keys: [generateSigningKey()] }))
  },
}

Object.assign(commands, {
  async 'policy log'(args: string[]) {
    const { values } = parseArgs({
      args,
      options: {
        subject: { type: 'string' },
        decision: { type: 'string' },
        since: { type: 'string' },
        limit: { type: 'string', default: '100' },
        ...TENANT,
      },
    })
    const tenant = tenantOf(values.tenant)
    await withConnection(async ({ database }) => {
      const conditions = [
        eq(policyDecisions.tenant, tenant),
        values.subject ? eq(policyDecisions.subject, values.subject) : undefined,
        values.decision ? like(policyDecisions.path, `%/${values.decision}`) : undefined,
        values.since ? gte(policyDecisions.decidedAt, since(values.since)) : undefined,
      ].filter((condition) => condition !== undefined)
      const rows = await database
        .select()
        .from(policyDecisions)
        .where(and(...conditions))
        .orderBy(desc(policyDecisions.decidedAt), desc(policyDecisions.id))
        .limit(Number(values.limit))
      // OPA's own decision log format, one per line, oldest first.
      for (const row of rows.reverse()) console.log(JSON.stringify(toEntry(row)))
    })
  },
})

/** Print what opens a new site, for whoever is to set its organization up. */
const sayKey = (tenant: string, why = 'Nobody has an account there yet. Whoever is to set it up makes the first one with this key') => {
  const single = process.env.FG_TENANT === tenant
  const [key] = setupKeysOf({ tenant, single })
  if (!key) return console.log(single ? 'It has no key to open it with: set FG_SETUP_KEY.' : 'Its key is made from FG_ID_SECRET, which is not set here.')
  console.log(`${why}:\n\n  ${key}\n`)
}

Object.assign(commands, {
  async 'tenants list'() {
    await withConnection(async ({ database }) => {
      for (const row of await database.select().from(tenants).orderBy(asc(tenants.tenant))) {
        console.log(`${row.tenant}${row.name ? `  ${row.name}` : ''}`)
      }
    })
  },

  async 'tenants add'(args: string[]) {
    const { values, positionals } = parseArgs({ args, allowPositionals: true, options: { name: { type: 'string' } } })
    const tenant = positionals[0]?.trim().toLowerCase()
    if (!tenant || !/^[a-z0-9.-]+$/.test(tenant)) throw new Error('Name the tenant by its hostname: pnpm tenants add acme.org')
    const name = values.name ? parseName(values.name, '--name') : undefined
    await withConnection(async ({ database }) => {
      await saveTenant(database, tenant, name)
      console.log(`Serving ${tenant}. Running instances notice within a minute.`)
      if ((await standingOf(database, tenant)).stage === 'Unopened') sayKey(tenant)
    })
  },

  async 'tenants key'(args: string[]) {
    const tenant = tenantOf(args[0])
    await withConnection(async ({ database }) => {
      const standing = await standingOf(database, tenant)
      const { stage } = standing
      if (stage === 'Unopened') sayKey(tenant)
      else if (await isOpenedUnproven(database, tenant, standing)) sayKey(tenant, 'It is open, and whoever opened it has not verified their address. If they cannot get back in, this key opens it again')
      else console.log(stage === 'SetUp' ? `${tenant} is set up: nothing takes a key any more.` : `${tenant} is open, and being set up: its key was used.`)
    })
  },

  async 'tenants logo'(args: string[]) {
    const { values, positionals } = parseArgs({
      args,
      allowPositionals: true,
      options: { dark: { type: 'string' }, service: { type: 'string' }, remove: { type: 'boolean' } },
    })
    const [host, file] = positionals
    const { service, dark, remove } = values
    if (process.env.FG_TENANT) {
      throw new Error(
        `A deployment for one tenant (FG_TENANT) shows the logo it is built with: put logo.svg in brand/${service ? `${service}/` : ''}, at the root of the repository it is deployed from.`
      )
    }
    if (!host || (!file && !remove)) {
      throw new Error('Name the tenant and its logo: pnpm tenants logo acme.org logo.svg')
    }
    const tenant = tenantOf(host)
    // pnpm runs this in the package, wherever it was typed.
    const read = (name: string) => readFileSync(path.resolve(process.env.INIT_CWD ?? process.cwd(), name))
    const given = file && !remove ? { light: read(file), ...(dark ? { dark: read(dark) } : {}) } : undefined
    await withConnection(async ({ database }) => {
      if (given) console.error(`Keeping it in ${describeStorage()}`)
      await saveLogo(database, tenant, service, given)
      const whose = service ? `${service} on ${tenant}` : tenant
      console.log(given ? `${whose} has a new logo.` : `${whose} shows the deployment's logo again.`)
      console.log('Pages here show it within a minute, and the other apps on the site within five.')
    })
  },

  async 'tenants remove'(args: string[]) {
    const tenant = tenantOf(args[0])
    await withConnection(async ({ database }) => {
      const removed = await database.delete(tenants).where(eq(tenants.tenant, tenant)).returning()
      forgetTenants()
      console.log(removed.length ? `No longer serving ${tenant}; its rows are kept.` : `${tenant} was not served.`)
    })
  },

  async 'clients list'(args: string[]) {
    const { values } = parseArgs({ args, options: TENANT })
    const tenant = tenantOf(values.tenant)
    await withConnection(async ({ database }) => {
      for (const { id, name, redirectUris, jwksUri } of await listClients(database, tenant)) {
        console.log(`${id.padEnd(16)} ${name}  ${redirectUris.join(' ')}  keys at ${jwksUri}`)
      }
    })
  },

  async 'clients add'(args: string[]) {
    const { values, positionals } = parseArgs({
      args,
      allowPositionals: true,
      options: {
        ...TENANT,
        url: { type: 'string' },
        name: { type: 'string' },
        'redirect-uri': { type: 'string', multiple: true },
        'logout-uri': { type: 'string', multiple: true },
        claims: { type: 'string' },
        'claims-endpoint': { type: 'string' },
        'jwks-uri': { type: 'string' },
      },
    })
    const tenant = tenantOf(values.tenant)
    const id = positionals[0]
    if (!id) throw new Error('Name the client: pnpm clients add events --url https://events.acme.org')
    const claims = Object.fromEntries(
      (values.claims ?? '')
        .split(/[\s;]+/)
        .filter(Boolean)
        .map((group) => {
          const [scope, names = scope] = group.split(':')
          return [scope, names.split(',').filter(Boolean)]
        })
    )
    await withConnection(async ({ database }) => {
      await saveClient(database, tenant, {
        id,
        ...(values.name ? parseName(values.name, '--name') : {}),
        url: values.url,
        redirectUris: values['redirect-uri'],
        postLogoutRedirectUris: values['logout-uri'],
        claims,
        claimsEndpoint: values['claims-endpoint'],
        jwksUri: values['jwks-uri'],
      })
      console.log(`Enrolled ${id} for ${tenant}.`)
    })
  },

  async 'clients remove'(args: string[]) {
    const { values, positionals } = parseArgs({ args, allowPositionals: true, options: TENANT })
    const tenant = tenantOf(values.tenant)
    await withConnection(async ({ database }) => {
      const removed = await removeClient(database, tenant, positionals[0] ?? '')
      console.log(removed ? `Removed ${positionals[0]} from ${tenant}.` : `${tenant} has no client ${positionals[0]}.`)
    })
  },
})

/** `24h`, `7d`, `30m`, or a date. */
const since = (value: string): Date => {
  const match = /^(\d+)([mhd])$/.exec(value)
  if (!match) return new Date(value)
  const unit = { m: 60_000, h: 3_600_000, d: 86_400_000 }[match[2] as 'm' | 'h' | 'd']
  return new Date(Date.now() - Number(match[1]) * unit)
}

const main = async () => {
  loadEnv()
  const [group, command, ...rest] = process.argv.slice(2)
  const run = commands[`${group} ${command}`]
  if (!run) {
    console.error(USAGE)
    process.exit(group ? 1 : 0)
  }
  await run(rest)
}

main().catch((error: unknown) => {
  // One about a query comes with what it was given, and a build's log keeps this.
  const shown = error instanceof Error && 'query' in error ? withoutValues(error) : error
  console.error(shown instanceof Error ? shown.message : shown)
  if (shown instanceof Error && shown.cause) console.error(shown.cause)
  process.exit(1)
})
