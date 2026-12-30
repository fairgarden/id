import { execFileSync, spawnSync } from 'node:child_process'
import { generateKeyPairSync } from 'node:crypto'
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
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
const AT = { ...SITE, tenant: TENANT }
const EVENTS = { id: 'events', name: 'Events', ours: false }
const MEMBERS = { id: 'members', name: 'Members', ours: true }

const load = async (env: Record<string, string> = {}) => {
  vi.resetModules()
  for (const key of Object.keys(process.env)) {
    if (key.startsWith('FG_POLICY_')) delete process.env[key]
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

/** What is so whatever an organization's documents say. */
const keepsToItsOwnRules = async (policy: Awaited<ReturnType<typeof load>>) => {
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
}

describe('policy decisions', () => {
  useDatabase()
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('come from the built-in rules, and every one is recorded', async () => {
    const policy = await load()
    await keepsToItsOwnRules(policy)
    expect(await policy.decideRelease(AT, { user: { name: 'a' }, client: EVENTS, scopes: ['openid', 'phone'], purpose: 'Consent' })).toEqual({ scopes: ['openid', 'phone'], reasons: {} })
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
        // Asked how it is, now and then, as well: that has no body.
        const { input } = JSON.parse(body || '{}')
        res.setHeader('content-type', 'application/json')
        // Keep phone numbers from everyone, and say why. Of anything else it is asked, nothing is said.
        const said = req.url === '/v1/data/org/fairgarden/accounts/policies/sharing/decision'
        const isPhone = said && input.facts['which-detail'] === 'phone'
        res.end(JSON.stringify(said ? { result: { allow: !isPhone, reasons: isPhone ? { phone: 'Phone numbers stay here.' } : {}, missing: [] } } : {}))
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
        await policy.decideRelease(AT, { user: { name: 'c' }, client: EVENTS, scopes: ['openid', 'email', 'phone'], purpose: 'Preview' })
      ).toEqual({ scopes: ['openid', 'email'], reasons: { phone: 'Phone numbers stay here.' } })
      const [entry] = await recorded('c')
      expect(entry).toMatchObject({
        path: 'fairgarden/id/release',
        result: { reasons: { phone: 'Phone numbers stay here.' } },
        labels: { engine: 'server', revision: `server ${url}` },
      })
    })

    it('are that what a service may not have, it may not show either', async () => {
      const policy = await load({ FG_POLICY_OPA_URL: url })
      expect(await policy.decideRelease(AT, { user: { name: 'shown' }, client: EVENTS, scopes: ['email', 'email_shown', 'phone', 'phone_shown'], purpose: 'Preview' })).toEqual({
        scopes: ['email', 'email_shown'],
        reasons: { phone: 'Phone numbers stay here.', phone_shown: 'Phone numbers stay here.' },
      })
      // Alone, it asks the same.
      expect((await policy.decideRelease(AT, { user: { name: 'shown' }, client: EVENTS, scopes: ['phone_shown'], purpose: 'Preview' })).scopes).toEqual([])
    })

    it('are on record once what they were made for has come about, or could not be made', async () => {
      const policy = await load({ FG_POLICY_OPA_URL: url })
      const asked = { user: { name: 'later' }, client: EVENTS, scopes: ['email', 'phone'], purpose: 'Release' as const }
      const { result, keep } = await policy.decidedFor(() => policy.decideRelease(AT, asked))
      expect(result.scopes).toEqual(['email'])
      expect(await recorded('later')).toEqual([])
      await keep()
      expect(await recorded('later')).toMatchObject([{ path: 'fairgarden/id/release', input: { purpose: 'Release' }, result: { scopes: ['email'] } }])
      server.close()
      vi.spyOn(console, 'error').mockImplementation(() => undefined)
      const cut = await load({ FG_POLICY_OPA_URL: url })
      await expect(cut.decidedFor(() => cut.decideRelease(AT, asked))).rejects.toMatchObject({ code: 503 })
      expect((await recorded('later')).map(({ error }) => Boolean(error)).sort()).toEqual([false, true])
    })

    it('are no when it cannot be asked, and the failure is recorded', async () => {
      server.close()
      const policy = await load({ FG_POLICY_OPA_URL: url })
      vi.spyOn(console, 'error').mockImplementation(() => undefined)
      await expect(policy.decideRelease(AT, { user: { name: 'd' }, client: EVENTS, scopes: ['email'], purpose: 'Consent' })).rejects.toMatchObject({ code: 503 })
      const [entry] = await recorded('d')
      expect(entry.error).toBeTruthy()
      expect(entry).not.toHaveProperty('result')
      // An account is its owner's all the same, which is no organization's to say.
      await keepsToItsOwnRules(policy)
    })
  })

  // An organization's documents, built into a signed bundle and run the way a
  // deployment runs them. Needs the opa CLI to build, so it is skipped where
  // there is none.
  const opa = process.env.OPA ?? 'opa'
  const hasOpa = spawnSync(opa, ['version']).status === 0

  describe.skipIf(!hasOpa)("from the organization's bundle", () => {
    const { privateKey, publicKey } = generateKeyPairSync('ec', { namedCurve: 'P-256' })
    const organizationKey = publicKey.export({ type: 'spki', format: 'pem' }).toString()

    /** One of the organization's policies, as its documents keep them. */
    const policyOf = (id: string, title: string, standard: string, kind: string, rules: string, { description = title, custom = '' } = {}) => `# METADATA
# title: ${title}
# related_resources:
#   - ref: "file://./page.md"
#     description: "The words it is read from, as adopted: binding"
${custom}package handbook.garden.policies["${id}"]

import rego.v1

${rules}
# METADATA
# title: ${title}
# description: |-
#   ${description}
# entrypoint: true
# custom:
#   kind: ${kind}
#   standard: ${standard}
`
    const SHARING = 'policies/records/sharing/sharing.rego'
    const sharing = (custom = '') =>
      policyOf(
        'sharing',
        'What another service is given',
        'accounts.fairgarden.org/policies/sharing',
        'permission',
        `reasons["where-they-live"] := "Only our own services may ask where you live." if {
	input.facts["which-detail"] == "residence"
	not input.facts["service-is-ours"]
}
`,
        { description: 'It may be given anything but where they live, unless it is ours.', custom }
      ) + 'decision := {"allow": count(reasons) == 0, "reasons": reasons, "missing": []}\n'
    const DOCUMENTS = {
      'policies/.manifest': '{"metadata":{"organization":"Example Garden"}}',
      [SHARING]: sharing(),
      'policies/records/sharing/page.md': '# Policy 4.2: What another service is given\n\n<!-- policy: "sharing" -->\n\nAnother service is given **nothing** of where they live.\n\n---\n\n[Comments on Policy 4.2, which are not binding](./comments.md)\n',
      'policies/records/page.md': '# Chapter 4: What we know\n',
      'policies/kept.rego': policyOf('kept', 'How long it is kept', 'accounts.fairgarden.org/policies/retention', 'statement', '') + 'decision := {"statement": "Not long.", "terms": {"sharing-days": 90, "decision-days": 1000}, "missing": []}\n',
      'policies/bylaws.rego': '# METADATA\n# title: The bylaws\npackage handbook.garden.bylaws\n\nimport rego.v1\n\nquorum := 4200\n',
    }

    /** The documents, or what is given in their place, with whatever is beside them. */
    const build = (files: Record<string, string> = DOCUMENTS) => {
      const root = mkdtempSync(path.join(tmpdir(), 'policy-'))
      for (const [file, text] of Object.entries(files)) {
        mkdirSync(path.dirname(path.join(root, file)), { recursive: true })
        writeFileSync(path.join(root, file), text)
      }
      writeFileSync(path.join(root, 'key.pem'), privateKey.export({ type: 'pkcs8', format: 'pem' }))
      execFileSync(path.join(ROOT, 'node_modules', '.bin', 'fg-policy'), ['build', '--release', '2026.10.01', '--signing-key', 'key.pem', '--minify'], {
        cwd: root,
        env: { ...process.env, OPA: opa },
        stdio: 'ignore',
      })
      return path.join(root, 'policies.tar.gz')
    }
    const runs = (bundle: string, more: Record<string, string> = {}) => load({ FG_POLICY_BUNDLE: bundle, FG_POLICY_PUBLIC_KEY: organizationKey, ...more })
    const asking = (client: typeof EVENTS, name = 'e') => ({ user: { name }, client, scopes: ['openid', 'email', 'residential_address', 'offline_access'], purpose: 'Preview' as const })
    const KEPT_BACK = { scopes: ['openid', 'email', 'offline_access'], reasons: { residential_address: 'Only our own services may ask where you live.' } }

    it('are as the service has them, where the documents say nothing of it', async () => {
      const policy = await runs(build({ 'policies/.manifest': '{"metadata":{"organization":"Quiet Garden"}}', 'policies/bylaws.rego': DOCUMENTS['policies/bylaws.rego'].replace('quorum', '# METADATA\n# entrypoint: true\nquorum') }))
      await keepsToItsOwnRules(policy)
      expect((await policy.decideRelease(AT, asking(EVENTS, 'q'))).scopes).toEqual(asking(EVENTS).scopes)
      // Nor of who checks somebody's details: an officer does, puts right what they were asked about, and nobody locks any.
      const may = (act: Parameters<typeof policy.mayDo>[1], roles: string[], personAsked = false) => policy.mayDo(AT, act, { user: 'q', roles, detail: 'legal_name', purpose: 'Act', personAsked })
      expect([await may('verifying', ['The Officers']), await may('correcting', ['officer'], true), await may('correcting', ['officer']), await may('locking', ['officer'])]).toEqual([true, true, false, false])
      // By whichever name an office has.
      for (const role of ['President', 'Vice President', 'The Secretary', 'treasurer', 'Co-Chair']) expect([await may('verifying', [role]), await may('correcting', [role], true), await may('correcting', [role]), await may('locking', [role])], role).toEqual([true, true, false, false])
      expect([await may('verifying', ['Tool Shed Keeper']), await may('verifying', []), await may('correcting', ['Office'], true)]).toEqual([false, false, false])
      expect(await policy.retentionAt(AT)).toEqual({ sharedDays: 365, decisionsDays: 400 })
      // Nor of who writes to people: any of the services does, and there is no record of each email.
      expect(await policy.mayWrite(AT, { account: 'w', service: 'events', how: 'mail', ours: false })).toEqual({ allowed: true })
      expect(await recorded('w')).toEqual([])
    })

    it('are what the documents say of which services write to somebody, with each no on record', async () => {
      const writing = policyOf('writing', 'Writing to a member', 'accounts.fairgarden.org/policies/writing', 'permission', 'reasons["paper"] := "Only our own services send letters." if {\n\tinput.facts["how-it-goes"] != "email"\n\tnot input.facts["service-is-ours"]\n}\n', { description: 'Only our own services send letters.', custom: '' })
      const policy = await runs(build({ ...DOCUMENTS, 'policies/writing.rego': writing + 'decision := {"allow": count(reasons) == 0, "reasons": reasons, "missing": []}\n' }))
      const asks = (how: 'email' | 'certified-mail', ours: boolean) => policy.mayWrite(AT, { account: 'x', service: 'events', how, ours })
      expect([await asks('email', false), await asks('certified-mail', true)]).toEqual([{ allowed: true }, { allowed: true }])
      expect(await asks('certified-mail', false)).toEqual({ allowed: false, reason: 'Only our own services send letters.' })
      expect(await recorded('x')).toEqual([expect.objectContaining({ path: 'org/fairgarden/accounts/policies/writing/decision', input: expect.objectContaining({ facts: { 'which-service': 'events', 'how-it-goes': 'certified-mail', 'service-is-ours': false } }) })])
    })

    it('are asked of something else, where they have no name for what a service of theirs keeps', async () => {
      const LISTED = 'decision := {"allow": count(reasons) + count(missing) == 0, "reasons": reasons, "missing": missing}\n\nmissing := [id | some id in ["which-detail"]; not input.facts[id] in {"email", "phone", "another"}]\n'
      const only = (reason: string) => policyOf('sharing', 'What another service is given', 'accounts.fairgarden.org/policies/sharing', 'permission', `reasons["ours"] := "${reason}" if {\n\tinput.facts["which-detail"] == "another"\n\tnot input.facts["service-is-ours"]\n}\n`)
      const policy = await runs(build({ ...DOCUMENTS, [SHARING]: only('Only our own services are given that.') + LISTED }))
      const given = (client: typeof EVENTS, scope: string) => policy.decideRelease(AT, { user: { name: 'o' }, client, scopes: [scope], purpose: 'Preview' })
      expect(await given(MEMBERS, 'training')).toEqual({ scopes: ['training'], reasons: {} })
      expect(await given(EVENTS, 'training')).toEqual({ scopes: [], reasons: { training: 'Only our own services are given that.' } })
      // What the standard has a name for is never something else: the documents left it out.
      expect(await given(MEMBERS, 'address')).toEqual({ scopes: [], reasons: { address: 'The organization’s policy asks something of it that this site cannot tell.' } })
    })

    it('are what the documents say of what a service is given, and why; and never of whose an account is', async () => {
      const policy = await runs(build())
      await keepsToItsOwnRules(policy)
      expect(await policy.decideRelease(AT, asking(EVENTS))).toEqual(KEPT_BACK)
      expect(await policy.decideRelease(AT, asking(MEMBERS))).toEqual({ scopes: asking(MEMBERS).scopes, reasons: {} })

      // Named by what is in it, after the release it belongs to; with each thing the documents were asked.
      const [entry] = await recorded('e')
      expect(entry).toMatchObject({ path: 'fairgarden/id/release', labels: { engine: 'bundle', revision: expect.stringMatching(/^2026\.10\.01\+[0-9a-f]{12}$/) } })
      const { db } = await import('@fairgarden/id/lib/server/db')
      const { policyDecisions } = await import('@fairgarden/id/lib/server/schema')
      const asked = await (await db()).select().from(policyDecisions).where(eq(policyDecisions.path, 'org/fairgarden/accounts/policies/sharing/decision'))
      expect(asked.map(({ input }) => (input as { facts: Record<string, unknown> }).facts)).toEqual(
        expect.arrayContaining([{ 'which-detail': 'residence', 'person-agreed': true, 'service-is-ours': false }, { 'which-detail': 'residence', 'person-agreed': true, 'service-is-ours': true }])
      )

      // Kept, so a decision it made can be read beside it after it is replaced.
      const { disclosure } = await policy.currentPolicy(AT)
      expect(await policy.pastPolicy(AT, disclosure!.revision)).toMatchObject({ engine: 'bundle', disclosure: { revision: disclosure!.revision, organization: { organization: 'Example Garden' } }, firstUsedAt: expect.any(Date) })
      expect(await policy.pastPolicy(AT, '2020.01.01+000000000000')).toBeUndefined()
      // One of many sites is shown what has decided something there, and not what another organization went by.
      const shared = { ...AT, single: false }
      expect(await policy.pastPolicy(shared, disclosure!.revision)).toBeDefined()
      expect(await policy.pastPolicy({ ...shared, tenant: 'other.test' }, disclosure!.revision)).toBeUndefined()
    })

    it('are not taken to allow a legal name by documents from before there was a word for it, where they keep the profile it was in', async () => {
      const names = { user: { name: 'n' }, client: EVENTS, scopes: ['profile', 'legal_name'], purpose: 'Preview' as const }
      const under = (rule: string) => ({ ...DOCUMENTS, [SHARING]: sharing().replace('reasons["where-they-live"]', `${rule}\n\nreasons["where-they-live"]`) })
      const NO_MORE = 'It is given an address to write to, and nothing more.'
      // Those that name what they keep back allow any word they do not know: of the profile, they said.
      const keepsProfile = await runs(build(under(`reasons["profile"] := "${NO_MORE}" if input.facts["which-detail"] == "profile"`)))
      expect(await keepsProfile.decideRelease(AT, names)).toEqual({ scopes: [], reasons: { profile: NO_MORE, legal_name: NO_MORE } })
      // Those that name what they give say no to it by themselves, as procedure writes them.
      const givesTwo = await runs(build(under(`reasons["two"] := "${NO_MORE}" if not input.facts["which-detail"] in {"email", "profile"}`)))
      expect(await givesTwo.decideRelease(AT, names)).toEqual({ scopes: ['profile'], reasons: { legal_name: NO_MORE } })
      // Whatever somebody agrees to goes to a service, by these: the words of them, and no accident.
      expect(await (await runs(build())).decideRelease(AT, names)).toEqual({ scopes: ['profile', 'legal_name'], reasons: {} })
      // And those that know the word say it.
      const knows = await runs(build(under('reasons["legal"] := "Only the treasurer’s service needs it." if input.facts["which-detail"] == "legal-name"')))
      expect(await knows.decideRelease(AT, names)).toEqual({ scopes: ['profile'], reasons: { legal_name: 'Only the treasurer’s service needs it.' } })
    })

    it('are asked again each time something is given out, whatever was agreed to before; and with no answer, only who somebody is goes', async () => {
      const policy = await runs(build())
      const agreed = { user: { name: 'r' }, client: EVENTS, scopes: ['openid', 'email', 'residential_address', 'offline_access'] }
      expect(await policy.stillReleased(AT, agreed)).toEqual(KEPT_BACK.scopes)
      expect((await recorded('r')).at(-1)).toMatchObject({ path: 'fairgarden/id/release', input: { purpose: 'Release' } })
      // With nothing asked for but that, there is nothing to decide.
      expect(await policy.stillReleased(AT, { ...agreed, user: { name: 's' }, scopes: ['openid', 'offline_access'] })).toEqual(['openid', 'offline_access'])
      expect(await recorded('s')).toEqual([])

      vi.spyOn(console, 'error').mockImplementation(() => undefined)
      const broken = await load({ FG_POLICY_BUNDLE: '/nowhere/policies.tar.gz', FG_POLICY_ALLOW_UNSIGNED: 'true' })
      expect(await broken.stillReleased(AT, agreed)).toEqual(['openid', 'offline_access'])
    })

    it('end what was shared for longer than the documents now say', async () => {
      const policy = await runs(build())
      const { db } = await import('@fairgarden/id/lib/server/db')
      const { accounts, grants } = await import('@fairgarden/id/lib/server/schema')
      const day = 24 * 60 * 60 * 1000
      const at = (days: number) => new Date(Date.now() + days * day)
      const [ann] = await (await db()).insert(accounts).values({ tenant: TENANT, id: 'sharing', email: 'sharing@example.com' }).returning()
      const kept = { tenant: TENANT, accountId: ann.id, clientId: 'events' }
      await (await db()).insert(grants).values([
        { ...kept, id: 'long-ago', issuedAt: at(-100), expiresAt: at(265) },
        { ...kept, id: 'lately', issuedAt: at(-10), expiresAt: at(355) },
        { ...kept, id: 'short', issuedAt: at(-10), expiresAt: at(20) },
      ])
      await policy.sweep(AT)
      const ends = new Map((await (await db()).select().from(grants).where(eq(grants.tenant, TENANT))).map(({ id, expiresAt }) => [id, Math.round((expiresAt.getTime() - Date.now()) / day)]))
      expect([ends.get('long-ago'), ends.get('lately'), ends.get('short')]).toEqual([-10, 80, 20])
    })

    it('keep things no longer than the documents say, and no longer than this service would', async () => {
      const policy = await runs(build())
      expect(policy.retentionLast(TENANT)).toEqual({ sharedDays: 365, decisionsDays: 400 })
      expect(await policy.retentionAt(AT)).toEqual({ sharedDays: 90, decisionsDays: 400 })
      expect(policy.retentionLast(TENANT)).toEqual({ sharedDays: 90, decisionsDays: 400 })
    })

    it('are shown to anyone as the organization’s documents say them, and the rest of those are not', async () => {
      const bundle = build()
      await runs(bundle, { FG_ID_PROCEDURE_URL: 'https://procedures.{tenant}', FG_ID_DELIVERY_URL: 'https://members.test' })
      const { readPolicy } = await import('@fairgarden/id/lib/server/api-policy')
      const service = { id: 'members', name: 'Members', names: { es: 'Miembros' }, url: 'https://members.test', claims: { membership: ['membership'] } }
      const read = async (name: string) => ((await readPolicy.handle({ params: { name }, site: SITE, services: [service, { ...service, id: 'events', name: 'Events', names: {}, url: undefined, claims: {} }], locale: 'es' } as unknown as RouteContext, undefined)) as { body: Policy }).body
      const { spec } = await read('current')
      expect(spec.packages.filter(({ about }) => about).map(({ name }) => name)).toEqual(['handbook.garden.policies.kept', 'handbook.garden.policies.sharing'])
      expect(spec.packages[0]).toMatchObject({ name: 'fairgarden.id', decisions: [{ name: 'authz' }, { name: 'release' }] })
      // By its title, with where it is in the documents beside it, and without what is there for a program or to go somewhere else.
      expect(spec.pages).toEqual([
        { id: 'sharing', title: 'What another service is given', cited: { in: 'procedures', chapter: 'What we know', number: '4.2' }, policy: { id: 'sharing' }, words: 'Another service is given **nothing** of where they live.', packages: ['handbook.garden.policies.sharing'] },
        { id: 'kept', title: 'How long it is kept', policy: { id: 'kept' }, packages: ['handbook.garden.policies.kept'] },
      ])
      expect(spec.documents).toBe(`https://procedures.${SITE.tenant}`)
      expect(spec.packages.find(({ about }) => about)).not.toHaveProperty('page')
      expect(JSON.stringify(spec)).not.toMatch(/bylaws|4200/i)
      // And what is kept, that no rule says.
      expect(spec.privacy).toEqual({
        keeper: 'FairGarden',
        signedInDays: 14,
        sharedDays: 90,
        decisionsDays: 400,
        services: [{ name: 'members', displayName: 'Miembros', url: 'https://members.test', keepsDetails: true, delivers: true }, { name: 'events', displayName: 'Events', keepsDetails: false, delivers: false }],
      })
      // A past one is its rules alone: what is kept is said as it is now.
      expect((await read(spec.revision!)).spec.privacy).toBeUndefined()

      // Given to whoever asks, it answers as the whole does of whatever id asks.
      const given = (await download()) as { file: Uint8Array; filename: string }
      expect(given.filename).toBe(`policy-${spec.revision}.tar.gz`)
      expect(gunzipSync(readFileSync(bundle)).toString('latin1')).toMatch(/bylaws/i)
      expect(gunzipSync(given.file).toString('latin1')).not.toMatch(/bylaws|4200/i)
      const file = path.join(path.dirname(bundle), 'given.tar.gz')
      writeFileSync(file, given.file)
      const input = JSON.stringify({ tenant: TENANT, facts: { 'which-detail': 'residence', 'person-agreed': true, 'service-is-ours': false } })
      const said = [bundle, file].map((from) => execFileSync(opa, ['eval', '-b', from, '--format', 'raw', '--stdin-input', 'data.org.fairgarden.accounts.policies.sharing.decision'], { input }).toString())
      expect(JSON.parse(said[0])).toMatchObject({ allow: false, reasons: KEPT_BACK.reasons && { 'where-they-live': KEPT_BACK.reasons.residential_address } })
      expect(said[1]).toBe(said[0])
    })

    it('are the documents’ as they are now, once those are delivered; and what they close is closed', async () => {
      const policy = await runs(build())
      const { readPolicy } = await import('@fairgarden/id/lib/server/api-policy')
      const read = async (name: string) => ((await readPolicy.handle({ params: { name }, site: SITE, services: [], locale: 'en' } as unknown as RouteContext, undefined)) as { body: Policy }).body
      const before = (await read('current')).spec.revision!
      const everything = async () => [JSON.stringify(await read('current')), JSON.stringify(await read(before)), gunzipSync(((await download()) as { file: Uint8Array }).file).toString('latin1')]
      for (const words of await everything()) expect(words).toContain('nothing** of where they live')

      const since = build({ ...DOCUMENTS, [SHARING]: sharing('# custom:\n#   withheld: true\n').replace('== "residence"', '== "email"').replace('Only our own services may ask where you live.', 'We write to them for you.') })
      const { policies } = await import('@fairgarden/id/lib/server/policy-deliveries')
      vi.spyOn(policies, 'sourceFor').mockResolvedValue({ engine: 'bundle', source: readFileSync(since), publicKey: organizationKey })
      expect(await policy.decideRelease(AT, asking(EVENTS, 'h'))).toEqual({ scopes: ['openid', 'residential_address', 'offline_access'], reasons: { email: 'We write to them for you.' } })
      for (const words of await everything()) expect(words).not.toContain('of where they live')
      vi.restoreAllMocks()
    })

    it('are made by the minified bundle, and shown from the whole one', async () => {
      const bundle = build()
      const policy = await runs(bundle.replace(/\.tar\.gz$/, '.min.tar.br'), { FG_POLICY_WHOLE_BUNDLE: bundle })
      expect(await policy.decideRelease(AT, asking(EVENTS, 'g'))).toEqual(KEPT_BACK)
      const revision = (await policy.currentPolicy(AT)).disclosure!.revision
      const file = await download()
      expect(await download(encodeURIComponent(revision))).toEqual(file)
      await expect(download('2020.01.01+000000000000')).rejects.toMatchObject({ code: 404, message: expect.stringContaining(revision) })
    })

    it('are no when it is not signed by the organization, and the policy says so', async () => {
      const stranger = generateKeyPairSync('ec', { namedCurve: 'P-256' }).publicKey.export({ type: 'spki', format: 'pem' }).toString()
      const policy = await runs(build(), { FG_POLICY_PUBLIC_KEY: stranger })
      vi.spyOn(console, 'error').mockImplementation(() => undefined)
      await expect(policy.decideRelease(AT, asking(EVENTS))).rejects.toMatchObject({ code: 503 })
      expect(await policy.currentPolicy(AT)).toEqual({ engine: 'bundle', refused: "The bundle's signature is not the organization's." })
      // What the organization did not sign is not handed out as its policy either.
      await expect(download()).rejects.toMatchObject({ code: 503, message: "The bundle's signature is not the organization's." })
    })
  })
})
