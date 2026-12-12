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
import { describeKeys, generateSigningKey, rotateNow } from './keys.ts'
import { declaredMigrations, migrate, readMigrations, rollback, status } from '@fairgarden/distribution/migrations'
import { getConfig, type JsonWebKeyWithKid } from './config.ts'
import { listClients, removeClient, rotateClientSecret, saveClient, generateClientSecret } from './clients.ts'
import { policyDecisions, tenants } from './schema.ts'
import { forgetTenants } from './site.ts'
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
  pnpm tenants remove HOST           stop serving it; its rows stay
  pnpm tenants logo HOST FILE [--dark FILE] [--service ID]
                                     show a logo of its own, SVG or PNG, on the whole site, or for
                                     one service by its client ID (id for this one); --dark is for
                                     dark pages
  pnpm tenants logo HOST --remove [--service ID]
                                     show the deployment's again

  pnpm clients list                  services enrolled for a tenant
  pnpm clients add ID --url URL [--name N] [--redirect-uri U...] [--logout-uri U...]
        [--claims 'scope:claim,claim ...'] [--claims-endpoint U] [--metadata JSON] [--public]
                                     enrol a service, printing its new secret
  pnpm clients secret ID             a new secret; the one before keeps working until the next
  pnpm clients remove ID

  pnpm keys list                     signing keys and cookie secrets in the database
  pnpm keys rotate [--retire]        sign with a new key now; --retire drops the old ones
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
        console.log(`${key.use.padEnd(6)} ${role.padEnd(7)} ${key.kid} ${key.createdAt.toISOString()}`)
      }
    })
  },

  async 'keys rotate'(args) {
    const { values } = parseArgs({
      args,
      options: { retire: { type: 'boolean' }, env: { type: 'boolean' }, ...TENANT },
    })
    if (values.env) {
      // The new key signs; the two before it keep verifying what they signed.
      const current = getConfig().keys.jwks?.keys ?? []
      const next: JsonWebKeyWithKid[] = [generateSigningKey(), ...current.slice(0, 2)]
      console.log(JSON.stringify({ keys: next }))
      console.error('Set FG_ID_JWKS to the line above and redeploy.')
      return
    }
    const tenant = tenantOf(values.tenant)
    await withConnection(async ({ database }) => {
      const { kid, retired } = await rotateNow(database, tenant, { retire: values.retire })
      console.log(`Signing with ${kid}`)
      if (retired.length) console.log(`Retired ${retired.join(', ')}`)
      console.log('Running instances pick it up within a minute.')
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
    const name = values.name ? parseName(values.name, '--name') : { name: null, names: {} }
    await withConnection(async ({ database }) => {
      await database
        .insert(tenants)
        .values({ tenant, ...name })
        .onConflictDoUpdate({ target: tenants.tenant, set: name })
      console.log(`Serving ${tenant}. Running instances notice within a minute.`)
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
      for (const row of await listClients(database, tenant)) {
        const kind = row.secretHashes.length ? 'confidential' : 'public'
        console.log(`${row.id.padEnd(16)} ${kind.padEnd(12)} ${row.name}  ${row.redirectUris.join(' ')}`)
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
        metadata: { type: 'string' },
        secret: { type: 'string' },
        public: { type: 'boolean' },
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
    const secret = values.public ? undefined : (values.secret ?? generateClientSecret())
    await withConnection(async ({ database }) => {
      await saveClient(database, tenant, {
        id,
        ...(values.name ? parseName(values.name, '--name') : {}),
        url: values.url,
        redirectUris: values['redirect-uri'],
        postLogoutRedirectUris: values['logout-uri'],
        claims,
        claimsEndpoint: values['claims-endpoint'],
        metadata: values.metadata ? JSON.parse(values.metadata) : undefined,
        secret,
      })
      console.log(`Enrolled ${id} for ${tenant}.`)
      if (secret && !values.secret) console.log(`Its secret, shown once: ${secret}`)
    })
  },

  async 'clients secret'(args: string[]) {
    const { values, positionals } = parseArgs({ args, allowPositionals: true, options: TENANT })
    const tenant = tenantOf(values.tenant)
    await withConnection(async ({ database }) => {
      const secret = await rotateClientSecret(database, tenant, positionals[0] ?? '')
      if (!secret) throw new Error(`${tenant} has no client ${positionals[0]}`)
      console.log(`The new secret, shown once: ${secret}`)
      console.log('The one before keeps working until the next time this runs.')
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
  console.error(error instanceof Error ? error.message : error)
  if (error instanceof Error && error.cause) console.error(error.cause)
  process.exit(1)
})
