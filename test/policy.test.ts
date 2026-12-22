import { execFileSync, spawnSync } from 'node:child_process'
import { generateKeyPairSync } from 'node:crypto'
import { cpSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs'
import http from 'node:http'
import type { AddressInfo } from 'node:net'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { gunzipSync } from 'node:zlib'
import { and, asc, eq } from 'drizzle-orm'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { toEntry } from '@fairgarden/policy/drizzle'
import type { RouteContext } from '@fairgarden/id/lib/server/api-route'
import type { Policy } from '@fairgarden/id/lib/api/schemas'
import type { AuthorizationInput } from '@fairgarden/id/lib/server/policy'
import { SITE } from './helpers/site'
import { ROOT, useDatabase } from './helpers/database'

const passkeys = (owner?: string): AuthorizationInput['resource'] => ({
  group: 'id.fairgarden.org',
  version: 'v1alpha1',
  resource: 'passkeys',
  ...(owner ? { owner } : {}),
})
const person = (name: string | null) => ({ name, authenticated: name !== null })
const TENANT = 'one.test'

const load = async (env: Record<string, string> = {}) => {
  vi.resetModules()
  for (const key of Object.keys(process.env)) {
    if (key.startsWith('FG_POLICY_') || key === 'FG_ID_POLICY_PACKAGE') delete process.env[key]
  }
  // Whatever a build left in .policy/, each test says which policy it means.
  Object.assign(process.env, env.FG_POLICY_BUNDLE || env.FG_POLICY_OPA_URL ? {} : { FG_POLICY_BUNDLE: 'none' }, env)
  return import('@fairgarden/id/lib/server/policy')
}

/** What the API answers someone downloading the policy, from the modules `load` left. */
const download = async (name = 'current') => {
  const { readPolicyBundle } = await import('@fairgarden/id/lib/server/api-policy')
  return readPolicyBundle.handle({ params: { name }, site: SITE } as unknown as RouteContext, undefined)
}

/** What was recorded about someone on a site, oldest first, as OPA would log it. */
const recorded = async (subject: string, tenant = TENANT) => {
  const { db } = await import('@fairgarden/id/lib/server/db')
  const { policyDecisions } = await import('@fairgarden/id/lib/server/schema')
  const rows = await (await db())
    .select()
    .from(policyDecisions)
    .where(and(eq(policyDecisions.tenant, tenant), eq(policyDecisions.subject, subject)))
    .orderBy(asc(policyDecisions.decidedAt))
  return rows.map(toEntry)
}

/** The decisions every engine has to agree on: the starter policy is the built-in rules. */
const agreesWithTheBuiltInRules = async (policy: Awaited<ReturnType<typeof load>>) => {
  expect(
    await policy.authorize({ tenant: TENANT, user: person(null), verb: 'get', resource: { ...passkeys(), resource: 'sessions' } })
  ).toMatchObject({ allowed: true })
  expect(await policy.authorize({ tenant: TENANT, user: person(null), verb: 'list', resource: passkeys('a') })).toMatchObject({
    allowed: false,
  })
  expect(await policy.authorize({ tenant: TENANT, user: person('a'), verb: 'list', resource: passkeys('a') })).toMatchObject({
    allowed: true,
  })
  expect(await policy.authorize({ tenant: TENANT, user: person('b'), verb: 'delete', resource: passkeys('a') })).toEqual({
    allowed: false,
    reason: 'That belongs to someone else.',
  })
  expect(
    await policy.decideRelease({ tenant: TENANT, user: { name: 'a' }, client: { id: 'x', name: 'X' }, scopes: ['openid', 'phone'], purpose: 'Consent' })
  ).toEqual({ scopes: ['openid', 'phone'], reasons: {} })
}

describe('policy decisions', () => {
  useDatabase()
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('come from the built-in rules, and every one is recorded', async () => {
    const policy = await load()
    await agreesWithTheBuiltInRules(policy)
    await expect(download()).rejects.toMatchObject({ code: 404 })

    const b = await recorded('b')
    expect(b).toEqual([
      {
        decision_id: expect.any(String),
        path: 'fairgarden/id/authz',
        input: { tenant: TENANT, user: { name: 'b', authenticated: true }, verb: 'delete', resource: passkeys('a') },
        result: { allow: false, reason: 'That belongs to someone else.' },
        timestamp: expect.any(String),
        labels: { service: 'id', engine: 'builtin', revision: 'builtin' },
        metrics: { timer_rego_query_eval_ns: expect.any(Number) },
      },
    ])
    expect((await recorded('a')).map((entry) => entry.path)).toEqual([
      'fairgarden/id/authz',
      'fairgarden/id/release',
    ])
    // Recorded for the site they were made on, and nowhere else.
    expect(await recorded('a', 'other.test')).toEqual([])
  })

  describe('from an OPA server', () => {
    let server: http.Server
    let url: string

    beforeEach(async () => {
      server = http.createServer(async (req, res) => {
        let body = ''
        for await (const chunk of req) body += chunk
        const { input } = JSON.parse(body)
        res.setHeader('content-type', 'application/json')
        if (req.url === '/v1/data/fairgarden/id/release') {
          // Keep phone numbers from everyone, and say why.
          res.end(JSON.stringify({
            result: {
              scopes: input.scopes.filter((scope: string) => scope !== 'phone'),
              reasons: { phone: 'Phone numbers stay here.' },
            },
          }))
          return
        }
        res.end(JSON.stringify({ result: { allow: input.user.authenticated } }))
      })
      await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
      url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
    })
    afterEach(() => {
      server.close()
    })

    it('are asked of it, with its reasons passed on and recorded', async () => {
      const policy = await load({ FG_POLICY_OPA_URL: url })
      expect(
        await policy.decideRelease({ tenant: TENANT, user: { name: 'c' }, client: { id: 'x', name: 'X' }, scopes: ['openid', 'email', 'phone'], purpose: 'Preview' })
      ).toEqual({ scopes: ['openid', 'email'], reasons: { phone: 'Phone numbers stay here.' } })
      const [entry] = await recorded('c')
      expect(entry).toMatchObject({
        path: 'fairgarden/id/release',
        result: { reasons: { phone: 'Phone numbers stay here.' } },
        labels: { engine: 'server', revision: `server ${url}` },
      })
    })

    it('are no when it cannot be asked, and the failure is recorded', async () => {
      server.close()
      const policy = await load({ FG_POLICY_OPA_URL: url })
      vi.spyOn(console, 'error').mockImplementation(() => undefined)
      await expect(
        policy.authorize({ tenant: TENANT, user: person('d'), verb: 'list', resource: passkeys('d') })
      ).rejects.toMatchObject({ code: 503 })
      const [entry] = await recorded('d')
      expect(entry.error).toBeTruthy()
      expect(entry).not.toHaveProperty('result')
    })
  })

  // The shipped Rego, built into a signed bundle and run the way a deployment
  // runs the organization's. Needs the opa CLI to build, so it is skipped
  // where there is none.
  const opa = process.env.OPA ?? 'opa'
  const hasOpa = spawnSync(opa, ['version']).status === 0

  describe.skipIf(!hasOpa)("from the organization's bundle", () => {
    const { privateKey, publicKey } = generateKeyPairSync('ec', { namedCurve: 'P-256' })
    const organizationKey = publicKey.export({ type: 'spki', format: 'pem' }).toString()

    /** policies/ as id ships it, with an organization's on top: examples/privacy, or just a .manifest. */
    const build = ({ privacy = false, records = privacy, own, beside = {} }: { privacy?: boolean; /** With what the example's documents say of people's details, and not only its rules for id. */ records?: boolean; own?: string; beside?: Record<string, string> } = {}) => {
      const root = mkdtempSync(path.join(tmpdir(), 'policy-'))
      cpSync(path.join(ROOT, 'policies'), path.join(root, 'apps/id/policies'), { recursive: true })
      if (privacy) cpSync(path.join(ROOT, 'examples/privacy'), path.join(root, 'policies'), { recursive: true })
      else {
        mkdirSync(path.join(root, 'policies'))
        writeFileSync(path.join(root, 'policies/.manifest'), '{"metadata":{"organization":"Test Club"}}')
      }
      if (!records) rmSync(path.join(root, 'policies/records'), { recursive: true, force: true })
      if (own) writeFileSync(path.join(root, 'policies/own.rego'), own)
      for (const [file, text] of Object.entries(beside)) {
        mkdirSync(path.dirname(path.join(root, file)), { recursive: true })
        writeFileSync(path.join(root, file), text)
      }
      writeFileSync(path.join(root, 'key.pem'), privateKey.export({ type: 'pkcs8', format: 'pem' }))
      execFileSync(
        path.join(ROOT, 'node_modules', '.bin', 'fg-policy'),
        ['build', '--base', 'apps/*/policies', '--release', '2026.10.01', '--signing-key', 'key.pem', '--minify'],
        { cwd: root, env: { ...process.env, OPA: opa }, stdio: 'ignore' }
      )
      return path.join(root, 'policies.tar.gz')
    }

    it('agree with the built-in rules, as id ships them', async () => {
      const bundle = build()
      await agreesWithTheBuiltInRules(await load({ FG_POLICY_BUNDLE: bundle, FG_POLICY_PUBLIC_KEY: organizationKey }))
      // Named by what is in it, after the release it belongs to.
      expect((await recorded('b')).at(-1)?.labels).toMatchObject({
        engine: 'bundle',
        revision: expect.stringMatching(/^2026\.10\.01\+[0-9a-f]{12}$/),
      })
    })

    it("follow an organization's rules, and say why", async () => {
      const bundle = build({ privacy: true })
      const policy = await load({ FG_POLICY_BUNDLE: bundle, FG_POLICY_PUBLIC_KEY: organizationKey })
      const asked = ['openid', 'residential_address']
      expect(
        await policy.decideRelease({ tenant: TENANT, user: { name: 'e' }, client: { id: 'events', name: 'Events' }, scopes: asked, purpose: 'Preview' })
      ).toEqual({ scopes: ['openid'], reasons: { residential_address: 'Only Members may ask where you live.' } })
      expect(
        await policy.decideRelease({ tenant: TENANT, user: { name: 'e' }, client: { id: 'members', name: 'Members' }, scopes: asked, purpose: 'Preview' })
      ).toEqual({ scopes: asked, reasons: {} })

      const { disclosure } = await policy.currentPolicy()
      const revision = disclosure!.revision
      expect(disclosure).toMatchObject({
        revision: expect.stringMatching(/^2026\.10\.01\+[0-9a-f]{12}$/),
        organization: { organization: 'Example Club' },
        layers: [{ path: 'apps/id/policies', role: 'base' }, { path: 'policies', role: 'organization' }],
      })
      expect(disclosure?.packages[0].sources.map((source) => source.path)).toEqual([
        'apps/id/policies/id.rego',
        'policies/fairgarden/id/privacy.rego',
      ])
      expect(disclosure?.packages[0].decisions.map((decision) => decision.title)).toEqual([
        'Who may see and change an account',
        'What a service may ask you for',
      ])

      // Kept, so a decision it made can be read beside it after it is replaced.
      expect(await policy.pastPolicy(revision)).toMatchObject({
        engine: 'bundle',
        disclosure: { revision, organization: { organization: 'Example Club' } },
        firstUsedAt: expect.any(Date),
      })
      expect(await policy.pastPolicy('2020.01.01+000000000000')).toBeUndefined()
    })

    it('are shown to anyone as far as id goes by them, and the rest of the organization’s are not', async () => {
      const own = '# METADATA\n# title: The bylaws\npackage handbook.club.bylaws\n\nimport rego.v1\n\nquorum := 4200\n'
      const bundle = build({ privacy: true, own })
      const policy = await load({ FG_POLICY_BUNDLE: bundle, FG_POLICY_PUBLIC_KEY: organizationKey })
      const { toApiPolicy } = await import('@fairgarden/id/lib/server/api-policy')
      const state = await policy.currentPolicy()
      const revision = state.disclosure!.revision
      for (const shown of [toApiPolicy(state, SITE), toApiPolicy((await policy.pastPolicy(revision))!, SITE, revision)]) {
        // Not said to be left out either: it is not one of id's.
        expect(shown.spec.withheld).toBeUndefined()
        expect(shown.spec.packages.map(({ name }) => name)).toEqual(['fairgarden.id', 'handbook.club.policies.passing-on-what-we-know'])
        expect(JSON.stringify(shown)).not.toMatch(/bylaws|4200/i)
      }
      expect(JSON.stringify(state)).toMatch(/4200/)

      const given = (await download()) as { file: Uint8Array; filename: string }
      expect(given.filename).toBe(`policy-${revision}.tar.gz`)
      expect(gunzipSync(readFileSync(bundle)).toString('latin1')).toMatch(/bylaws/i)
      expect(gunzipSync(given.file).toString('latin1')).not.toMatch(/bylaws|4200/i)
      // It answers as the whole does, of whatever id decides.
      const file = path.join(path.dirname(bundle), 'given.tar.gz')
      writeFileSync(file, given.file)
      const input = JSON.stringify({ tenant: TENANT, user: { name: 'g' }, client: { id: 'events', name: 'Events' }, scopes: ['openid', 'residential_address'], purpose: 'Preview' })
      const said = [bundle, file].map((from) => execFileSync(opa, ['eval', '-b', from, '--format', 'raw', '--stdin-input', 'data.fairgarden.id.release'], { input }).toString())
      expect(said[1]).toBe(said[0])
    })

    it('are shown from a private repository too, with what the organization does with what is known of people', async () => {
      const own = `# METADATA
# title: What we do with what we know
# description: So nobody has to wonder.
# related_resources:
#   - ref: "file://./page.md"
#     description: "The words it is read from, as adopted: binding"
package handbook.club.policies["passing-on"]

import rego.v1

import data.handbook.club.bylaws

# METADATA
# title: What we do with what we know
# description: |-
#   It may be passed on only if both are true:
#
#   (a) they said yes;
# entrypoint: true
# custom:
#   kind: permission
#   standard: documents.fairgarden.org/policies/personal-information
decision := {"allow": bylaws.quorum > 1, "reasons": {}, "missing": []}
`
      const bundle = build({
        privacy: true,
        records: false,
        beside: {
          'policies/passing-on/passing-on.rego': own,
          'policies/passing-on/page.md': '# Section 4.2\n\n<!-- section: { policy: "passing-on" } -->\n\nWhat we know is passed on **only** if they said yes.\n\n---\n\n[Comments on Section 4.2, which are not binding](./comments.md)\n',
          'policies/bylaws.rego': 'package handbook.club.bylaws\n\nimport rego.v1\n\nquorum := 4200\n',
        },
      })
      await load({ FG_POLICY_BUNDLE: bundle, FG_POLICY_PUBLIC_KEY: organizationKey })
      const { readPolicy } = await import('@fairgarden/id/lib/server/api-policy')
      const service = { id: 'members', name: 'Members', names: { es: 'Miembros' }, url: 'https://members.test', claims: { membership: ['membership'] } }
      const read = async (name: string) => ((await readPolicy.handle({ params: { name }, site: SITE, services: [service, { ...service, id: 'events', name: 'Events', names: {}, url: undefined, claims: {} }], locale: 'es' } as unknown as RouteContext, undefined)) as { body: Policy }).body
      const { spec } = await read('current')
      expect(spec.packages.map(({ name, about }) => [name, about])).toEqual([['fairgarden.id', undefined], ['handbook.club.policies.passing-on', true]])
      expect(spec.packages[1].decisions[0].description).toContain('(a) they said yes;')
      // As its document prints it, without what is there for a program or to go somewhere else.
      expect(spec.pages).toEqual([{ title: 'Section 4.2: What we do with what we know', words: 'What we know is passed on **only** if they said yes.', packages: ['handbook.club.policies.passing-on'] }])
      expect(spec.packages[1]).not.toHaveProperty('page')
      expect(spec.packages[0].sources.map(({ path }) => path)).toContain('policies/fairgarden/id/privacy.rego')
      // What that goes by is not for everybody, and is said to be left out.
      expect(JSON.stringify(spec)).not.toContain('4200')
      expect(spec.withheld).toBe(1)
      // And what is kept, that no rule says.
      expect(spec.privacy).toEqual({
        keeper: 'FairGarden',
        signedInDays: 14,
        sharedDays: 365,
        decisionsDays: 400,
        services: [{ name: 'members', displayName: 'Miembros', url: 'https://members.test', keepsDetails: true }, { name: 'events', displayName: 'Events', keepsDetails: false }],
      })
      // A past one is its rules alone: what is kept is said as it is now.
      expect((await read(spec.revision!)).spec.privacy).toBeUndefined()

      // Closed to everybody else since, it is gone from all of them: the page, what was run before, and the file.
      const everything = async () => [JSON.stringify(await read('current')), JSON.stringify(await read(spec.revision!)), gunzipSync(((await download()) as { file: Uint8Array }).file).toString('latin1')]
      for (const words of await everything()) expect(words).toContain('they said yes')
      const since = build({ privacy: true, records: false, beside: { 'policies/passing-on/passing-on.rego': own.replace('package', '# custom:\n#   withheld: true\npackage').replace('import data.handbook.club.bylaws\n', '').replace('bylaws.quorum > 1', 'true') } })
      const { policies } = await import('@fairgarden/id/lib/server/policy-deliveries')
      vi.spyOn(policies, 'sourceFor').mockResolvedValue({ engine: 'bundle', source: readFileSync(since), publicKey: organizationKey })
      for (const words of await everything()) {
        expect(words).toContain('Only Members')
        expect(words).not.toContain('they said yes')
      }
      vi.restoreAllMocks()
    })

    it('decide minified, and are given whole to anyone who asks', async () => {
      const bundle = build({ privacy: true, records: false })
      const policy = await load({
        FG_POLICY_BUNDLE: bundle.replace(/\.tar\.gz$/, '.min.tar.br'),
        FG_POLICY_WHOLE_BUNDLE: bundle,
        FG_POLICY_PUBLIC_KEY: organizationKey,
      })
      const input = { tenant: TENANT, user: { name: 'g' }, client: { id: 'events', name: 'Events' }, scopes: ['openid', 'residential_address'], purpose: 'Preview' as const }
      const decided = await policy.decideRelease(input)
      expect(decided).toEqual({ scopes: ['openid'], reasons: { residential_address: 'Only Members may ask where you live.' } })

      const revision = (await policy.currentPolicy()).disclosure!.revision
      const file = { file: readFileSync(bundle), contentType: 'application/gzip', filename: `policy-${revision}.tar.gz` }
      expect(await download()).toEqual(file)
      expect(await download(encodeURIComponent(revision))).toEqual(file)
      await expect(download('2020.01.01+000000000000')).rejects.toMatchObject({ code: 404, message: expect.stringContaining(revision) })

      // Any opa reads it, and answers as id did.
      const said = execFileSync(opa, ['eval', '-b', bundle, '--format', 'raw', '--stdin-input', 'data.fairgarden.id.release'], { input: JSON.stringify(input) })
      expect(JSON.parse(said.toString())).toEqual(decided)
    })

    it("are refused when not signed by the organization, and the policy says so", async () => {
      const bundle = build()
      const stranger = generateKeyPairSync('ec', { namedCurve: 'P-256' }).publicKey.export({ type: 'spki', format: 'pem' }).toString()
      const policy = await load({ FG_POLICY_BUNDLE: bundle, FG_POLICY_PUBLIC_KEY: stranger })
      vi.spyOn(console, 'error').mockImplementation(() => undefined)
      await expect(policy.authorize({ tenant: TENANT, user: person('f'), verb: 'list', resource: passkeys('f') })).rejects.toMatchObject({
        code: 503,
      })
      expect(await policy.currentPolicy()).toEqual({
        engine: 'bundle',
        refused: "The bundle's signature is not the organization's.",
      })
      // What the organization did not sign is not handed out as its policy either.
      await expect(download()).rejects.toMatchObject({ code: 503, message: "The bundle's signature is not the organization's." })
    })
  })
})
