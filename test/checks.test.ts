import { execFileSync, spawnSync } from 'node:child_process'
import { cpSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import http from 'node:http'
import type { AddressInfo } from 'node:net'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import type * as api from '@fairgarden/id/lib/api/schemas'
import type { Route, RouteContext } from '@fairgarden/id/lib/server/api-route'
import type { Service } from '@fairgarden/id/lib/server/config'
import { ROOT, useDatabase } from './helpers/database'
import { OTHER_SITE, SITE } from './helpers/site'

const HOME = { streetAddress: '1 Garden Way', locality: 'Leafton', country: 'NZ' }
const ELSEWHERE = { streetAddress: '9 Secret Lane', locality: 'Rootville', country: 'NZ' }
const DETAILS = ['LegalName', 'PreferredName', 'MailingAddress', 'ResidentialAddress'] as const
const LOCK = { id: expect.any(String), since: expect.any(Date) }
const NOTHING = { known: true, verify: [], correct: [], unlock: [], waiting: 0, unproven: false, nameTags: false, positions: false }
// Building an organization's documents needs the opa CLI, so what goes by them is skipped where there is none.
const hasOpa = spawnSync(process.env.OPA ?? 'opa', ['version']).status === 0
const withDocuments = it.skipIf(!hasOpa)

describe('checking people’s details', () => {
  const database = useDatabase()
  /** What the service that keeps the membership has of each, by account. */
  const roles = new Map<string, string[]>()
  let down = false
  let asks = 0
  let members: http.Server
  let services: Service[]
  let documents: string
  /** Documents that give checking, putting right and locking to three roles, so that nobody has the one with the other. */
  let split: string

  beforeAll(async () => {
    members = http.createServer(async (req, res) => {
      asks += 1
      let body = ''
      for await (const chunk of req) body += chunk
      const { request } = JSON.parse(body) as { request: { uid: string; subject: string; client: { id: string }; scopes: string[] } }
      expect(request).toMatchObject({ client: { id: 'fg-id-account' }, scopes: ['membership'] })
      res.writeHead(down ? 500 : 200, { 'content-type': 'application/json' })
      const has = roles.get(request.subject)
      res.end(JSON.stringify({ kind: 'ClaimsReview', response: { uid: request.uid, claims: has ? { membership: { status: 'active', roles: has } } : {} } }))
    })
    await new Promise<void>((resolve) => void members.listen(0, '127.0.0.1', resolve))
    const url = `http://127.0.0.1:${(members.address() as AddressInfo).port}`
    services = [{ id: 'members', name: 'Members', names: {}, url, jwksUri: `${url}/jwks`, redirectUris: [], postLogoutRedirectUris: [], claims: { membership: ['membership'] }, claimsEndpoint: url, requires: [] }]
    documents = path.join(mkdtempSync(path.join(tmpdir(), 'checks-')), 'policies.tar.gz')
    split = path.join(path.dirname(documents), 'split.tar.gz')
    if (hasOpa) {
      const build = (services: string, out: string) => execFileSync(path.join(ROOT, 'node_modules', '.bin', 'fg-policy'), ['build', '--base', services, '--dir', 'examples/privacy', '--out', out], { cwd: ROOT, stdio: 'ignore' })
      build('examples/services', documents)
      const services = path.join(path.dirname(documents), 'services')
      cpSync(path.join(ROOT, 'examples/services'), services, { recursive: true })
      for (const [file, role] of [['verifying', 'Checkers'], ['correcting', 'Fixers'], ['locking', 'Lockers']]) {
        const at = path.join(services, `${file}.rego`)
        const text = readFileSync(at, 'utf8')
        const decides = text.lastIndexOf('# METADATA')
        writeFileSync(at, `${/^package .+$/m.exec(text)![0]}\n\nimport rego.v1\n\nreasons := {}\n\nmissing := []\n\ndefault allow := false\n\nallow if "${role}" in input.facts.roles\n\n${text.slice(decides)}`)
      }
      build(services, split)
    }
  })
  afterAll(() => void members.close())
  beforeEach(() => {
    down = false
    asks = 0
  })

  /** By the garden's documents in examples/privacy, by those that split it, or by none. */
  const by = (which: 'documents' | 'split' | 'nothing') => {
    vi.resetModules()
    for (const key of ['FG_POLICY_ALLOW_UNSIGNED', 'FG_POLICY_WHOLE_BUNDLE']) delete process.env[key]
    process.env.FG_POLICY_BUNDLE = { documents, split, nothing: 'none' }[which]
    if (which !== 'nothing') process.env.FG_POLICY_ALLOW_UNSIGNED = 'true'
  }

  let people = 0
  /** Somebody signed in, with every detail there is to check. */
  const somebody = async ({ has, legalName = 'Maya Ortiz', preferredName = 'Maya O.', email = `checks-${(people += 1)}@example.com`, unproven = false }: { has?: string[]; legalName?: string; preferredName?: string | null; email?: string; unproven?: boolean } = {}) => {
    const { createAccount, proveEmail, updateProfile, findAccount, accountClaims } = await import('@fairgarden/id/lib/server/accounts')
    const { adapterFor } = await import('@fairgarden/id/lib/server/adapter')
    const { db } = await import('@fairgarden/id/lib/server/db')
    const { id } = unproven ? (await createAccount(await db(), SITE.tenant, { email }))! : (await proveEmail(await db(), SITE.tenant, email)).account
    const parts = { street_address: HOME.streetAddress, locality: HOME.locality, country: HOME.country }
    await updateProfile(await db(), SITE.tenant, id, { legalName, preferredName, address: parts, residentialAddress: parts })
    if (has) roles.set(id, has)
    const uid = `uid-${id}`
    await adapterFor(SITE.tenant)('Session').upsert(`session-${id}`, { uid, accountId: id, loginTs: 1 } as never, 600)
    return {
      id,
      email,
      uid,
      now: async () => (await findAccount(await db(), SITE.tenant, id))!,
      claims: async () => accountClaims((await findAccount(await db(), SITE.tenant, id))!),
    }
  }
  type Somebody = Awaited<ReturnType<typeof somebody>>
  /** The session of whoever proved the address, as the ones before were ended with that. */
  const somebodyAgain = async ({ id, uid }: Somebody) => {
    const { adapterFor } = await import('@fairgarden/id/lib/server/adapter')
    await adapterFor(SITE.tenant)('Session').upsert(`session-${id}`, { uid, accountId: id, loginTs: 1 } as never, 600)
  }
  /** Whatever the API answered: each test knows which of these it is. */
  interface Answered {
    metadata: api.DetailReview['metadata']
    spec: api.DetailReview['spec']
    status: api.DetailReview['status'] & api.DetailRecord['status'] & api.DetailAccess['status']
  }

  /** What the API answers them: each a request of its own, and an error its Status. */
  const call = async (who: Somebody, operation: string, { name = '', body, site = SITE, query = '' }: { name?: string; body?: unknown; site?: typeof SITE; query?: string } = {}) => {
    const { ROUTES } = await import('@fairgarden/id/lib/server/api')
    const { parse } = await import('@fairgarden/id/lib/server/api-http')
    const { asOneRequest } = await import('@fairgarden/id/lib/server/passing')
    const route: Route = ROUTES.find(({ operationId }) => operationId === operation)!
    const provider = { createContext: () => ({}), Session: { get: async () => ({ accountId: who.id, uid: who.uid }) } }
    const context = { request: new Request(`http://localhost/x${query}`), params: { name }, locale: 'en', site, services, provider, oidc: {} } as unknown as RouteContext
    try {
      const result = await asOneRequest(async () => route.handle(context, route.body ? parse(route.body, body) : undefined))
      return 'body' in result ? { code: result.status, body: result.body as unknown as Answered } : { code: 0, body: {} as Answered }
    } catch (error) {
      const { ApiError } = await import('@fairgarden/id/lib/server/errors')
      if (!(error instanceof ApiError)) throw error
      return { code: error.code, body: error.toStatus() as unknown as Answered }
    }
  }
  const items = async <T>(who: Somebody, operation: string, query?: string) => ((await call(who, operation, { query })).body as unknown as { items: T[] }).items
  const ask = async (who: Somebody, detail: api.DetailName, change?: api.DetailValue) => call(who, 'createDetailRequest', { body: { spec: { detail, ...(change ? { change } : {}) } } })
  const open = (who: Somebody, name: string) => call(who, 'readDetailReview', { name })
  /** Decide a request as it is now, or as it was when they opened it. */
  const answer = async (who: Somebody, name: string, spec: Record<string, unknown>, seen?: Answered) =>
    call(who, 'createDetailDecision', { name, body: { metadata: { resourceVersion: (seen ?? (await open(who, name)).body).metadata?.resourceVersion ?? '' }, spec } })
  const right = { outcome: 'Right', method: 'Other', otherMethod: 'Their neighbor knows.' }
  /** That it is right, by one of the ways there is a name for. */
  const since = (method: string) => ({ outcome: 'Right', method })
  /** Have a detail checked and locked, as whoever may would. */
  const locked = async (who: Somebody, checker: Somebody, detail: api.DetailName) => {
    const { name } = (await ask(who, detail)).body.metadata
    const done = await answer(checker, name, { ...right, lock: true })
    expect(done.body.status.lockedTimestamp, JSON.stringify(done)).not.toBeNull()
    return name
  }
  /** What of other people's is locked and theirs to unlock, by whose it is. */
  const locks = async (who: Somebody) => (await items<{ metadata: { name: string }; spec: { detail: api.DetailName; person: string } }>(who, 'listDetailLocks')).map(({ metadata, spec }) => ({ ...spec, name: metadata.name }))
  const readLock = (who: Somebody, name: string) => call(who, 'readDetailLock', { name })
  /** Unlock it as it is now, or as it was when they looked. */
  const lift = async (who: Somebody, name: string, { reason = 'They moved.', version }: { reason?: string; version?: string } = {}) =>
    call(who, 'deleteDetailLock', { name, body: { metadata: { resourceVersion: version ?? (await readLock(who, name)).body.metadata?.resourceVersion ?? '' }, spec: { reason } } })
  const lookUp = (who: Somebody, email: string) => call(who, 'createDetailRecord', { body: { spec: { email } } })
  const patch = (who: Somebody, spec: Record<string, unknown>) => call(who, 'patchAccount', { name: 'me', body: { spec } })
  const messages = async (to: string) => (await database.pool.query('select subject, text_body as text, html_body as html from id_mock_messages where to_address = $1 order by id', [to])).rows as { subject: string; text: string; html: string }[]

  it('is for officers where the documents say nothing, who put right what they were asked about, and lock nothing', async () => {
    by('nothing')
    const [maya, officer, greeter] = [await somebody(), await somebody({ has: ['Officers'] }), await somebody({ has: ['Greeter'] })]
    const access = async (who: Somebody) => (await call(who, 'readDetailAccess', { name: 'current' })).body.status
    expect(await access(officer)).toEqual({ ...NOTHING, verify: DETAILS, nameTags: true, positions: true, waiting: expect.any(Number) })
    expect(await access(greeter)).toEqual(NOTHING)
    const { name } = (await ask(maya, 'MailingAddress')).body.metadata
    const seen = (await open(officer, name)).body
    expect(seen.status.may).toEqual({ correct: true, lock: false, unlock: false })
    expect((await answer(officer, name, { ...right, lock: true }, seen)).code).toBe(403)
    expect((await maya.now()).verified.mailing_address).toBe(false)
    expect((await answer(officer, name, { ...right }, seen)).body.status).toMatchObject({ phase: 'Verified', verified: true })
    // Nor does anybody open a record unasked, and whether there is such an account they are not told.
    const tried = await Promise.all([maya.email, 'nobody@example.com'].map((email) => call(officer, 'createDetailRecord', { body: { spec: { email } } })))
    expect(tried[0]).toEqual(tried[1])
    expect(tried[0].code).toBe(404)
  })

  withDocuments('is what the documents say of each detail, asked again at every act, with nothing of a value on record', async () => {
    by('documents')
    const [maya, checker, greeter] = [await somebody(), await somebody({ has: ['Records Committee'] }), await somebody({ has: ['Greeter'] })]
    expect((await call(checker, 'readDetailAccess', { name: 'current' })).body.status).toEqual({ known: true, verify: DETAILS, correct: ['LegalName', 'MailingAddress'], unlock: ['LegalName', 'PreferredName', 'MailingAddress'], waiting: expect.any(Number), unproven: false, nameTags: true, positions: false })
    for (const detail of DETAILS) {
      const { name } = (await ask(maya, detail)).body.metadata
      const seen = (await open(checker, name)).body
      expect(seen.status.may, detail).toEqual({ correct: detail !== 'PreferredName', lock: detail !== 'ResidentialAddress', unlock: false })
      for (const outsider of [greeter, maya]) {
        expect((await open(outsider, name)).code).toBe(outsider === maya ? 403 : 404)
        expect((await answer(outsider, name, right, seen)).code).toBe(outsider === maya ? 403 : 404)
        expect((await call(outsider, 'createDetailLock', { name, body: { metadata: { resourceVersion: seen.metadata.resourceVersion } } })).code).toBe(outsider === maya ? 403 : 404)
      }
      expect((await answer(checker, name, { ...right, lock: detail === 'ResidentialAddress' }, seen)).code).toBe(detail === 'ResidentialAddress' ? 403 : 200)
      // Who may no longer, after they opened it.
      roles.set(checker.id, [])
      expect((await answer(checker, name, right, seen)).code).toBe(404)
      roles.set(checker.id, ['Records Committee'])
    }
    const { rows } = await database.pool.query(`select path, input, result from id_policy_decisions where subject = $1`, [checker.id])
    const said = JSON.stringify(rows)
    for (const list of ['listDetailReviews', 'listDetailLocks']) expect((await call(greeter, list)).code).toBe(403)
    expect(rows.map(({ path: at }) => at)).toEqual(expect.arrayContaining(['verifying', 'locking'].map((one) => `org/fairgarden/accounts/policies/${one}/decision`)))
    for (const secret of ['Maya', 'Garden Way', 'Leafton', maya.email, maya.id]) expect(said).not.toContain(secret)
    expect(rows.some(({ input }) => input.purpose === 'Show')).toBe(false)
    const decisions = await items<api.PolicyDecision>(checker, 'listPolicyDecisions')
    expect(decisions.map(({ status }) => status.summary)).toContain('Allowed: verifying somebody else’s legal-name')
  })

  it('is nobody’s while the roles can’t be told, which are asked for once a request', async () => {
    by('nothing')
    const [maya, officer] = [await somebody(), await somebody({ has: ['officer'] })]
    const { name } = (await ask(maya, 'LegalName')).body.metadata
    const seen = (await open(officer, name)).body
    asks = 0
    await call(officer, 'listDetailReviews')
    expect(asks).toBe(1)
    down = true
    expect((await call(officer, 'readDetailAccess', { name: 'current' })).body.status).toEqual({ ...NOTHING, known: false })
    expect([(await open(officer, name)).code, (await call(officer, 'listDetailReviews')).code, (await answer(officer, name, right, seen)).code]).toEqual([503, 503, 503])
    down = false
    services[0].claims = {}
    expect((await answer(officer, name, right, seen)).code).toBe(503)
    services[0].claims = { membership: ['membership'] }
    expect((await maya.now()).verified.legal_name).toBe(false)
  })

  it('shows whoever checks that one detail as it is now, and in the list only whose and which', async () => {
    by('nothing')
    const [maya, officer] = [await somebody({ legalName: 'Maya Secretia Ortiz' }), await somebody({ has: ['officers'] })]
    const first = (await ask(maya, 'LegalName')).body
    await ask(maya, 'MailingAddress')
    // Asked twice, it is asked once.
    expect((await ask(maya, 'LegalName')).body.metadata.name).toBe(first.metadata.name)
    const waiting = (await items<api.DetailReview>(officer, 'listDetailReviews')).filter(({ spec }) => spec.person === 'Maya O.').slice(-2)
    expect(waiting.map(({ spec }) => spec)).toEqual([{ detail: 'LegalName', person: 'Maya O.', asks: 'Check' }, { detail: 'MailingAddress', person: 'Maya O.', asks: 'Check' }])
    expect(JSON.stringify(waiting)).not.toMatch(/Secretia|Garden Way|example\.com/)
    const seen = (await open(officer, first.metadata.name)).body
    expect(seen.spec).toEqual({ detail: 'LegalName', person: 'Maya O.', asks: 'Check', value: { name: 'Maya Secretia Ortiz' }, change: null })
    expect(JSON.stringify(seen)).not.toMatch(/Garden Way|example\.com/)
    expect(JSON.stringify(seen)).not.toContain(maya.id)

    // Changed while it waits: what they looked at is not what is there.
    await patch(maya, { legalName: 'Maya Reyes' })
    expect((await answer(officer, first.metadata.name, right, seen)).code).toBe(409)
    expect((await open(officer, first.metadata.name)).body.spec.value).toEqual({ name: 'Maya Reyes' })
    // And it is not in the queue of whoever asked, on another site, or once there is nothing to check.
    roles.set(maya.id, ['officers'])
    expect((await items<api.DetailReview>(maya, 'listDetailReviews')).some(({ metadata }) => metadata.name === first.metadata.name)).toBe(false)
    expect((await call(officer, 'readDetailReview', { name: first.metadata.name, site: OTHER_SITE })).code).not.toBe(200)
    await patch(maya, { mailingAddress: null })
    expect((await items<api.DetailRequest>(maya, 'listDetailRequests')).map(({ spec }) => spec.detail)).toEqual(['LegalName'])
    expect((await call(maya, 'deleteDetailRequest', { name: first.metadata.name })).code).toBe(200)
    expect([(await call(maya, 'deleteDetailRequest', { name: first.metadata.name })).code, (await open(officer, first.metadata.name)).code]).toEqual([404, 404])
    expect((await ask(maya, 'MailingAddress')).code).toBe(422)
  })

  it('corrects with the check, turns down with a reason, and leaves a preferred name to whose it is', async () => {
    by('nothing')
    const [maya, officer] = [await somebody(), await somebody({ has: ['officers'], legalName: 'Olu Officer', preferredName: 'Olu' })]
    const address = (await ask(maya, 'MailingAddress')).body.metadata.name
    const wrong = { outcome: 'Wrong', method: 'Letter', correction: { address: ELSEWHERE } }
    expect((await answer(officer, address, wrong)).body.status).toMatchObject({ phase: 'Corrected', verified: true })
    expect((await maya.now()).address).toMatchObject({ street_address: ELSEWHERE.streetAddress })
    expect(await maya.claims()).toMatchObject({ address_verified: true })

    const preferred = (await ask(maya, 'PreferredName')).body.metadata.name
    expect((await answer(officer, preferred, { outcome: 'Wrong', method: 'InUse', correction: { name: 'Maia' } })).code).toBe(422)
    expect((await answer(officer, preferred, since('Letter'))).code).toBe(422)
    expect((await answer(officer, preferred, { outcome: 'TurnedDown', reason: 'Nobody here calls you that.' })).body.status).toMatchObject({ phase: 'TurnedDown', verified: false })
    expect((await maya.now()).preferredName).toBe('Maya O.')

    const legal = (await ask(maya, 'LegalName')).body.metadata.name
    expect((await answer(officer, legal, { outcome: 'Wrong', method: 'Payment', correction: { name: ' ' } })).code).toBe(422)
    expect((await answer(officer, legal, { outcome: 'Wrong', method: 'Payment', correction: { name: 'Maya Reyes' } })).code).toBe(200)

    const events = await items<api.DetailEvent>(maya, 'listDetailEvents')
    expect(events.map(({ spec }) => spec)).toEqual([
      { detail: 'LegalName', act: 'Corrected', by: 'Olu', reason: null, otherMethod: null },
      { detail: 'PreferredName', act: 'TurnedDown', by: 'Olu', reason: 'Nobody here calls you that.', otherMethod: null },
      { detail: 'MailingAddress', act: 'Corrected', by: 'Olu', reason: null, otherMethod: null },
    ])
    const sent = await messages(maya.email)
    expect(sent.map(({ subject }) => subject)).toEqual(['Your FairGarden account: Mailing address', 'Your FairGarden account: Preferred name', 'Your FairGarden account: Legal name'])
    expect(sent[1].text).toMatch(/Not verified\. The reason is in your account\.[\s\S]*http:\/\/localhost:3010\/account\/checks/)
    expect(JSON.stringify(sent)).not.toMatch(/Secret Lane|Garden Way|Maya|Nobody here|Olu/)
    // By whoever has no account here any more.
    await database.pool.query('delete from id_accounts where id = $1', [officer.id])
    expect((await items<api.DetailEvent>(maya, 'listDetailEvents')).map(({ spec }) => spec.by)).toEqual([null, null, null])
  })

  withDocuments('keeps a locked detail as it is, whichever way it is changed, until somebody accepts the other', async () => {
    by('documents')
    const [maya, checker] = [await somebody(), await somebody({ has: ['Records Committee'] })]
    await locked(maya, checker, 'LegalName')
    await locked(maya, checker, 'PreferredName')
    await locked(maya, checker, 'MailingAddress')
    const before = await maya.claims()
    expect(before).toMatchObject({ name: 'Maya O.', legal_name: 'Maya Ortiz', legal_name_verified: true, address_verified: true })
    expect(Object.keys(before).join()).not.toMatch(/lock|nickname_v|preferred_name|request|reason/)
    for (const [spec, field] of [[{ legalName: 'M. Other' }, 'legalName'], [{ preferredName: 'Mimi' }, 'preferredName'], [{ preferredName: null }, 'preferredName'], [{ mailingAddress: ELSEWHERE }, 'mailingAddress'], [{ mailingAddress: null }, 'mailingAddress']] as const) {
      const refused = (await patch(maya, spec)).body as unknown as api.Status
      expect(refused, field).toMatchObject({ code: 409, reason: 'Conflict', details: { kind: 'DetailRequest', causes: [{ field: `spec.${field}`, reason: 'DetailLocked' }] } })
      expect(refused.message).toMatch(/is locked\. Ask for the change instead, with a DetailRequest/)
    }
    // Everything else is theirs to change, and so is the same again.
    expect((await patch(maya, { phoneNumber: '+1 555 010 0000', legalName: 'Maya Ortiz', residentialAddress: ELSEWHERE })).code).toBe(200)
    // Below every way in, whoever calls it.
    const { proveEmail, updateProfile } = await import('@fairgarden/id/lib/server/accounts')
    const { db } = await import('@fairgarden/id/lib/server/db')
    await expect(updateProfile(await db(), SITE.tenant, maya.id, { legalName: 'M. Other' })).rejects.toThrow(/locked/)

    expect((await ask(maya, 'ResidentialAddress', { address: HOME })).code).toBe(409)
    expect((await ask(maya, 'LegalName', { name: 'Maya Ortiz' })).code).toBe(422)
    expect((await ask(maya, 'PreferredName', { name: 'M. O.' })).code).toBe(422)
    const first = (await ask(maya, 'LegalName', { name: 'Maya Ortiz Reyes' })).body
    const { name } = first.metadata
    // Another change takes its place, in its turn.
    const again = (await ask(maya, 'LegalName', { name: 'Maya Reyes' })).body
    expect(again.metadata).toEqual(first.metadata)
    expect(await maya.claims()).toEqual({ ...before, updated_at: expect.any(Number), phone_number: '+1 555 010 0000', phone_number_verified: false, phone_number_shown: '+1 555 010 0000', residential_address: expect.anything() })
    const seen = (await open(checker, name)).body
    expect(seen.spec).toMatchObject({ asks: 'Change', value: { name: 'Maya Ortiz' }, change: { name: 'Maya Reyes' } })
    await answer(checker, name, since('IdentityDocument'), seen)
    expect(await maya.claims()).toMatchObject({ legal_name: 'Maya Reyes', legal_name_verified: true })
    expect((await maya.now()).locks.legal_name).toBeDefined()
    expect((await database.pool.query('select name from id_detail_requests where id = $1', [name])).rows).toEqual([{ name: null }])

    // Turned down, what was there stays.
    const address = (await ask(maya, 'MailingAddress', { address: ELSEWHERE })).body.metadata.name
    const opened = (await open(checker, address)).body
    const refusal = { outcome: 'TurnedDown', reason: 'The letter came back.\nNobody was in.' } as const
    expect((await answer(checker, address, refusal, opened)).body.status).toMatchObject({ phase: 'Refused', verified: true, decision: { outcome: 'Refused', reason: refusal.reason } })
    expect(await maya.claims()).toMatchObject({ address: { street_address: HOME.streetAddress }, address_verified: true })
    // Which it is said to be: what they asked for was not accepted, and what is there is as verified as it was.
    expect((await items<api.DetailEvent>(maya, 'listDetailEvents'))[0].spec).toMatchObject({ detail: 'MailingAddress', act: 'Refused', reason: refusal.reason })
    expect((await items<api.DetailRequest>(maya, 'listDetailRequests')).find(({ spec }) => spec.detail === 'MailingAddress')!.status.phase).toBe('Refused')
    expect((await lookUp(checker, maya.email)).body.status.details[1].decision).toMatchObject({ outcome: 'Refused' })
    const said = (await messages(maya.email)).at(-1)!.text
    expect(said).toContain('The change you asked for was not accepted. The reason is in your account.')
    expect(said).not.toMatch(/Not verified|letter/)
    // Sent again it is the same, and with another reason it is not.
    expect((await answer(checker, address, refusal, opened)).code).toBe(200)
    expect((await answer(checker, address, { ...refusal, reason: 'Nobody was in.' }, opened)).code).toBe(409)
    const none = (await ask(maya, 'PreferredName', { name: null })).body.metadata.name
    await answer(checker, none, since('InUse'))
    // Of a preferred name taken away the lock stays, as it is on what they go by: another is asked for, and any other detail that is gone has none.
    expect(await maya.now()).toMatchObject({ preferredName: null, locks: { legal_name: LOCK, preferred_name: LOCK, mailing_address: LOCK } })
    expect((await patch(maya, { preferredName: 'Maya O.' })).code).toBe(409)
    const back = (await ask(maya, 'PreferredName', { name: 'Maya O.' })).body.metadata.name
    expect((await open(checker, back)).body.spec).toMatchObject({ asks: 'Change', person: 'Maya Reyes', value: { name: null }, change: { name: 'Maya O.' } })
    await answer(checker, back, since('InUse'))
    expect(await maya.now()).toMatchObject({ preferredName: 'Maya O.', verified: { preferred_name: true }, locks: { preferred_name: LOCK } })
    await answer(checker, (await ask(maya, 'MailingAddress', { address: null })).body.metadata.name, since('Letter'))
    expect((await maya.now()).locks.mailing_address).toBeUndefined()

    // An account passing to whoever proves its address, its values stay and stay locked; what was asked, checked and said to them is over.
    const ben = await somebody({ unproven: true })
    await locked(ben, checker, 'LegalName')
    const waiting = (await ask(ben, 'LegalName', { name: 'Ben Secretia' })).body.metadata.name
    const refused = (await ask(ben, 'ResidentialAddress')).body.metadata.name
    await answer(checker, refused, { outcome: 'TurnedDown', reason: 'Said to somebody else.' })
    const open409 = (await open(checker, waiting)).body
    await proveEmail(await db(), SITE.tenant, ben.email)
    expect(await ben.now()).toMatchObject({ emailVerified: true, legalName: 'Maya Ortiz', verified: { legal_name: false }, locks: { legal_name: LOCK } })
    await expect(updateProfile(await db(), SITE.tenant, ben.id, { legalName: 'M. Other' })).rejects.toThrow(/locked/)
    expect((await answer(checker, waiting, right, open409)).code).toBe(404)
    // They were put out, so what they had under way asks nothing more.
    expect((await ask(ben, 'LegalName', { name: 'Ben Again' })).code).toBe(410)
    expect((await database.pool.query('select reason from id_detail_events where account_id = $1', [ben.id])).rows.every(({ reason }) => reason === null)).toBe(true)
    expect((await database.pool.query('select 1 from id_detail_requests where account_id = $1', [ben.id])).rows).toEqual([])
  })

  it('tells whoever had an account before nothing of whoever it passed to while they were asking', async () => {
    by('nothing')
    const { findAccount, proveEmail } = await import('@fairgarden/id/lib/server/accounts')
    const { asOneRequest } = await import('@fairgarden/id/lib/server/passing')
    const { eventsOf, requestsOf, askAbout } = await import('@fairgarden/id/lib/server/checks')
    const { db } = await import('@fairgarden/id/lib/server/db')
    for (const read of [requestsOf, eventsOf]) {
      await expect(
        asOneRequest(async () => {
          const zoe = await somebody({ unproven: true })
          const account = (await findAccount(await db(), SITE.tenant, zoe.id))!
          // Another request, in which the address's owner proves it, and asks something of their own.
          await new Promise<void>((resolve, reject) => void setImmediate(() => asOneRequest(async () => {
            await proveEmail(await db(), SITE.tenant, zoe.email)
          }).then(resolve, reject)))
          await expect(askAbout(await db(), { account, sessionUid: zoe.uid }, 'legal_name')).rejects.toThrow(/signed out/)
          return read(await db(), account)
        })
      ).rejects.toThrow(/signed out/)
    }
  })

  it('gives nobody the decisions about whoever an account passed to while they were being read', async () => {
    by('nothing')
    const ben = await somebody({ unproven: true })
    const { proveEmail } = await import('@fairgarden/id/lib/server/accounts')
    const { connection, db } = await import('@fairgarden/id/lib/server/db')
    const { asOneRequest } = await import('@fairgarden/id/lib/server/passing')
    expect((await call(ben, 'listPolicyDecisions')).code).toBe(200)
    // The address's owner proves it once this has found who is asking, and just before it reads.
    const { database: real } = await connection()
    let proven = false
    const select = vi.spyOn(real, 'select').mockImplementation(((...args: []) => {
      const query = Object.getPrototypeOf(real).select.apply(real, args)
      const from = query.from.bind(query)
      query.from = (table: { [key: symbol]: unknown }) => {
        const read = from(table)
        if (proven || table[Symbol.for('drizzle:Name')] !== 'id_policy_decisions') return read
        proven = true
        const then = read.where.bind(read)
        read.where = (...where: unknown[]) => {
          const rest = then(...where)
          const run = rest.then.bind(rest)
          rest.then = (...handlers: [never, never]) =>
            new Promise<void>((resolve, reject) => void setImmediate(() => asOneRequest(async () => void (await proveEmail(await db(), SITE.tenant, ben.email))).then(resolve, reject))).then(() => run(...handlers))
          return rest
        }
        return read
      }
      return query
    }) as never)
    const answered = await call(ben, 'listPolicyDecisions')
    select.mockRestore()
    expect([proven, answered.code]).toEqual([true, 410])
  })

  withDocuments('unlocks for whoever may check it, though nobody may lock any more', async () => {
    by('documents')
    const [maya, checker] = [await somebody(), await somebody({ has: ['officers'] })]
    const name = await locked(maya, checker, 'LegalName')
    // Locked after all, once and by one click or two.
    expect((await lift(checker, (await maya.now()).locks.legal_name!.id)).code).toBe(200)
    const seen = (await open(checker, name)).body
    expect(seen).toMatchObject({ spec: { value: null }, status: { phase: 'Verified', may: { lock: true, unlock: false } } })
    const lock = () => call(checker, 'createDetailLock', { name, body: { metadata: { resourceVersion: seen.metadata.resourceVersion } } })
    expect([(await lock()).code, (await lock()).code]).toEqual([200, 200])
    expect((await items<api.DetailEvent>(maya, 'listDetailEvents')).map(({ spec }) => spec.act)).toEqual(['Locked', 'Unlocked', 'Locked', 'Verified'])
    by('nothing')
    expect((await open(checker, name)).body.status.may).toEqual({ correct: false, lock: false, unlock: true })
    await database.pool.query('delete from id_detail_locks where account_id <> $1', [maya.id])
    expect((await call(checker, 'readDetailAccess', { name: 'current' })).body.status.unlock).toEqual(['LegalName'])
    const { lockName } = (await open(checker, name)).body.status
    expect([(await lift(checker, lockName!)).code, (await lift(checker, lockName!)).code]).toEqual([200, 404])
    expect((await call(checker, 'readDetailAccess', { name: 'current' })).body.status.unlock).toEqual([])
    expect((await items<api.DetailEvent>(maya, 'listDetailEvents')).map(({ spec }) => spec.reason).slice(0, 2)).toEqual(['They moved.', null])
    expect((await patch(maya, { legalName: 'Maya Reyes' })).code).toBe(200)
    expect((await messages(maya.email)).at(-1)!.text).not.toContain('moved')
    // Another by now, and checked by nobody: there is nothing to lock, and nothing left of what was decided.
    expect((await lock()).code).toBe(404)
  })

  it('acts once for what is sent twice, and does not let two undo each other', async () => {
    by('nothing')
    const [maya, one, two] = [await somebody(), await somebody({ has: ['officers'] }), await somebody({ has: ['officers'] })]
    const { name } = (await ask(maya, 'MailingAddress')).body.metadata
    const seen = (await open(one, name)).body
    const wrong = { outcome: 'Wrong', method: 'Letter', correction: { address: ELSEWHERE } }
    expect([(await answer(one, name, wrong, seen)).code, (await answer(one, name, wrong, seen)).code]).toEqual([200, 200])
    expect((await answer(two, name, right, seen)).code).toBe(409)
    expect((await answer(two, name, { outcome: 'TurnedDown', reason: 'No.' }, seen)).code).toBe(409)
    expect((await maya.now()).address).toMatchObject({ street_address: ELSEWHERE.streetAddress })
    expect(await items(maya, 'listDetailEvents')).toHaveLength(1)
    expect(await messages(maya.email)).toHaveLength(1)
    // What somebody put right is not undone by what an owner's page had read before.
    const { patchAccount } = await import('@fairgarden/id/lib/server/api-resources')
    const { db } = await import('@fairgarden/id/lib/server/db')
    const stale = { ...(await maya.now()), address: { street_address: HOME.streetAddress } }
    expect((await patchAccount(await db(), stale, { spec: { phoneNumber: '+1 555 010 0001' } })).address).toMatchObject({ street_address: ELSEWHERE.streetAddress })
    // Accounts deleted meanwhile, whose it is and whoever checks.
    const other = (await ask(maya, 'LegalName')).body.metadata.name
    const opened = (await open(one, other)).body
    await database.pool.query('delete from id_accounts where id = $1', [maya.id])
    expect((await answer(one, other, right, opened)).code).toBe(404)
    // Nobody checks an account of their own, whatever is said of them.
    const own = (await ask(two, 'LegalName')).body.metadata.name
    expect((await call(two, 'createDetailDecision', { name: own, body: { metadata: { resourceVersion: 'x' }, spec: right } })).code).toBe(403)
    // Put out while they decide.
    const last = (await ask(one, 'LegalName')).body.metadata.name
    const theirs = (await open(two, last)).body
    await database.pool.query('delete from id_sessions where account_id = $1', [two.id])
    expect((await answer(two, last, right, theirs)).code).toBe(410)
    expect((await one.now()).verified.legal_name).toBe(false)
  })

  withDocuments('opens a record by the whole of an address, for who may put something in it right unasked', async () => {
    by('documents')
    const [maya, checker, greeter] = [await somebody({ unproven: true }), await somebody({ has: ['Records Committee'] }), await somebody({ has: [] })]
    const record = (await lookUp(checker, maya.email.toUpperCase())).body
    expect(record.status).toMatchObject({ person: 'Maya O.', details: [{ detail: 'LegalName', value: { name: 'Maya Ortiz' }, may: { lock: true, unlock: false } }, { detail: 'MailingAddress' }] })
    expect(record.status.details).toHaveLength(2)
    const [unknown, part, not] = [await lookUp(checker, 'nobody@example.com'), await lookUp(checker, maya.email.slice(1)), await lookUp(greeter, maya.email)]
    expect([unknown, part]).toEqual([not, not])
    expect(not.code).toBe(404)
    expect((await lookUp(checker, checker.email)).code).toBe(403)

    const correct = (who: Somebody, detail: api.DetailName, more: Record<string, unknown> = {}) =>
      call(who, 'createDetailCorrection', { body: { metadata: { resourceVersion: record.status.details[1].resourceVersion }, spec: { email: maya.email, detail, method: 'Letter', correction: { address: ELSEWHERE }, ...more } } })
    expect([(await correct(greeter, 'MailingAddress')).code, (await correct(checker, 'ResidentialAddress', { method: 'OfficialMail' })).code, (await correct(checker, 'PreferredName', { method: 'InUse' })).code]).toEqual([404, 404, 422])
    await ask(maya, 'MailingAddress')
    expect([(await correct(checker, 'MailingAddress', { lock: true })).code, (await correct(checker, 'MailingAddress', { lock: true })).code]).toEqual([200, 200])
    expect(await maya.now()).toMatchObject({ address: { street_address: ELSEWHERE.streetAddress }, verified: { mailing_address: true }, locks: { mailing_address: LOCK } })
    expect((await items<api.DetailRequest>(maya, 'listDetailRequests')).map(({ status }) => status.phase)).toEqual(['Corrected'])
    expect((await items<api.DetailEvent>(maya, 'listDetailEvents')).map(({ spec }) => spec.act)).toEqual(['Locked', 'Corrected'])
    // It is another by now.
    expect((await correct(checker, 'MailingAddress', { correction: { address: HOME } })).code).toBe(409)
  })

  it('changes the detail that is put right and nothing else of theirs, now or as they next save something', async () => {
    by('nothing')
    const [maya, officer] = [await somebody(), await somebody({ has: ['officers'] })]
    await patch(maya, { phoneNumber: '+1 555 010 0000', gender: 'female' })
    const waits = (await ask(maya, 'PreferredName')).body.metadata.name
    const before = await maya.now()
    // Put right to the very one they go by, and back: they go by it all the while.
    for (const name of ['Maya O.', 'Maya Reyes']) {
      const { name: asked } = (await ask(maya, 'LegalName')).body.metadata
      expect((await answer(officer, asked, { outcome: 'Wrong', method: 'Payment', correction: { name } })).code).toBe(200)
      expect(await maya.now()).toEqual({ ...before, legalName: name, phoneNumber: expect.any(String), updatedAt: expect.any(Date), verified: { ...before.verified, legal_name: true } })
      expect(await maya.claims()).toMatchObject({ name: 'Maya O.', nickname: 'Maya O.', legal_name: name })
      expect((await items<api.DetailRequest>(maya, 'listDetailRequests')).filter(({ status }) => status.phase === 'Waiting').map(({ metadata }) => metadata.name)).toEqual([waits])
      // Something else of theirs, from a page that sends the names along.
      expect((await patch(maya, { legalName: name, phoneNumber: `+1 555 010 000${name.length}` })).code).toBe(200)
      expect((await maya.now()).preferredName).toBe('Maya O.')
      // It is not verified any more only so that it can be asked for again.
      if (name === 'Maya O.') await database.pool.query(`delete from id_verifications where account_id = $1`, [maya.id])
    }
    // Their own save is another matter: one name, twice, is one.
    await patch(maya, { legalName: 'Maya O.' })
    expect(await maya.now()).toMatchObject({ legalName: 'Maya O.', preferredName: null })
  })

  it('takes a second answer for the first only where all of it is the same, and says so otherwise', async () => {
    by('nothing')
    const officer = await somebody({ has: ['officers'] })
    const wrong = { outcome: 'Wrong', method: 'Letter', correction: { address: ELSEWHERE } }
    const kept = { phase: 'Corrected', decision: { outcome: 'Corrected', by: 'Maya O.', reason: null } }
    for (const [first, others] of [
      [wrong, [{ ...wrong, correction: { address: HOME } }, { ...wrong, correction: { address: { ...ELSEWHERE, streetAddress: '9 Secret Ln' } } }, { ...wrong, method: 'Other', otherMethod: 'By telephone.' }, right, { outcome: 'TurnedDown', reason: 'No.' }]],
      [right, [{ ...right, otherMethod: 'By telephone.' }, since('Letter'), { ...wrong, correction: { address: HOME } }]],
      [{ outcome: 'TurnedDown', reason: 'The letter came back.' }, [{ outcome: 'TurnedDown', reason: 'Nobody was in.' }, right]],
    ] as const) {
      const maya = await somebody()
      const { name } = (await ask(maya, 'MailingAddress')).body.metadata
      const seen = (await open(officer, name)).body
      const done = await answer(officer, name, first, seen)
      expect(done.code).toBe(200)
      if (first === wrong) expect(done.body.status).toMatchObject(kept)
      const now = await maya.now()
      for (const other of others) {
        const refused = (await answer(officer, name, other, seen)).body as unknown as api.Status
        expect(refused, JSON.stringify(other)).toMatchObject({ code: 409, details: { causes: [{ reason: 'RequestDecided' }] } })
        expect(JSON.stringify(refused)).not.toMatch(/Secret|Garden|letter came/)
      }
      // The same is the same, with the detail left as it is said in so many words.
      const again = await answer(officer, name, 'reason' in first ? first : { ...first, lock: false }, seen)
      expect(again.body).toEqual(done.body)
      expect(await maya.now()).toEqual(now)
      expect(await items(maya, 'listDetailEvents')).toHaveLength(1)
      expect(await messages(maya.email)).toHaveLength(1)
      // Changed by whose it is since: nothing is left of what was asked, so nothing is said to have been done.
      if (first === wrong) {
        await patch(maya, { mailingAddress: HOME })
        expect((await answer(officer, name, first, seen)).code).toBe(404)
      }
    }
  })

  withDocuments('and so where nobody asked, or with a lock', async () => {
    by('documents')
    const [maya, checker] = [await somebody(), await somebody({ has: ['officers'] })]
    const seen = (await lookUp(checker, maya.email)).body.status.details[0]
    expect(seen.decision).toBeNull()
    const correct = (more: Record<string, unknown> = {}) =>
      call(checker, 'createDetailCorrection', { body: { metadata: { resourceVersion: seen.resourceVersion }, spec: { email: maya.email, detail: 'LegalName', method: 'Payment', correction: { name: 'Maya Secretia' }, lock: true, ...more } } })
    const done = await correct()
    expect(done.body.status).toMatchObject({ person: 'Maya O.', details: [{ detail: 'LegalName', value: { name: 'Maya Secretia' }, verified: true, decision: { outcome: 'Corrected', by: 'Maya O.' }, may: { lock: false, unlock: true } }] })
    // Of the one that was put right, and of no other.
    expect(JSON.stringify(done.body)).not.toMatch(/Garden Way/)
    expect((await correct()).body).toEqual(done.body)
    for (const more of [{ correction: { name: 'Maya Secret' } }, { method: 'VoidedCheck' }, { lock: false }, { lock: undefined }]) {
      const refused = (await correct(more)).body as unknown as api.Status
      expect(refused, JSON.stringify(more)).toMatchObject({ code: 409, details: { causes: [{ reason: 'DetailChanged' }] } })
    }
    expect(await items(maya, 'listDetailEvents')).toHaveLength(2)
    const { name } = (await ask(maya, 'MailingAddress')).body.metadata
    const opened = (await open(checker, name)).body
    const locking = await answer(checker, name, { ...since('Letter'), lock: true }, opened)
    expect(locking.body.status).toMatchObject({ lockName: expect.any(String), decision: { outcome: 'Verified', by: 'Maya O.' } })
    expect((await answer(checker, name, { ...since('Letter'), lock: true }, opened)).body).toEqual(locking.body)
    for (const lock of [false, undefined]) expect((await answer(checker, name, { ...since('Letter'), lock }, opened)).code).toBe(409)
  })

  withDocuments('always lets whoever may lock or check find what is locked, whatever became of the request', async () => {
    by('split')
    const [checkers, fixers, lockers, both] = [await somebody({ has: ['Checkers'] }), await somebody({ has: ['Fixers'] }), await somebody({ has: ['Lockers'] }), await somebody({ has: ['Checkers', 'Lockers'] })]
    const maya = await somebody({ legalName: 'Maya Secretia', preferredName: 'Mimi', unproven: true })
    const theirs = async (who: Somebody) => (await locks(who)).filter(({ person }) => person === 'Mimi').map(({ detail }) => detail)
    const access = async (who: Somebody) => (await call(who, 'readDetailAccess', { name: 'current' })).body.status
    await database.pool.query('delete from id_detail_locks')
    expect(await access(lockers)).toMatchObject({ verify: [], correct: [], unlock: DETAILS, waiting: 0 })
    expect((await access(checkers)).unlock).toEqual([])
    const names = { PreferredName: await locked(maya, both, 'PreferredName'), LegalName: await locked(maya, both, 'LegalName') }
    // A change asked for and taken back, which leaves no request there was.
    const { name } = (await ask(maya, 'PreferredName', { name: 'Maia' })).body.metadata
    await call(maya, 'deleteDetailRequest', { name })
    expect([(await open(both, name)).code, (await open(both, names.PreferredName)).code]).toEqual([404, 404])
    for (const who of [checkers, lockers, both]) expect(await theirs(who)).toEqual(['PreferredName', 'LegalName'])
    expect((await access(checkers)).unlock).toEqual(['LegalName', 'PreferredName'])
    expect((await call(fixers, 'listDetailLocks')).code).toBe(403)
    // The account passes to whoever proves its address: what is locked stays so, and is still there to find.
    const { proveEmail } = await import('@fairgarden/id/lib/server/accounts')
    const { db } = await import('@fairgarden/id/lib/server/db')
    await proveEmail(await db(), SITE.tenant, maya.email)
    const list = await call(lockers, 'listDetailLocks')
    expect(JSON.stringify(list.body)).not.toMatch(/Secretia|Garden Way|example\.com/)
    expect(JSON.stringify(list.body)).not.toContain(maya.id)
    const [preferred, legal] = (await locks(lockers)).filter(({ person }) => person === 'Mimi')
    // Whoever may only lock may lift it, and see and decide nothing.
    const waits = (await ask(maya, 'MailingAddress')).body.metadata?.name ?? ''
    expect([(await open(lockers, names.LegalName)).code, (await open(lockers, waits)).code, (await call(lockers, 'listDetailReviews')).code]).toEqual([404, 404, 403])
    expect([(await lift(fixers, legal.name)).code, (await lift(lockers, legal.name, { reason: ' ' }).catch(({ code }: api.Status) => ({ code }))).code, (await lift(lockers, legal.name)).code]).toEqual([404, 422, 200])
    // There is nothing of it any more, however that came about.
    await database.pool.query('update id_accounts set preferred_name = null where id = $1', [maya.id])
    expect((await locks(checkers)).filter(({ name: one }) => one === preferred.name)).toMatchObject([{ detail: 'PreferredName' }])
    expect((await lift(checkers, preferred.name)).code).toBe(200)
    expect((await maya.now()).locks).toEqual({})
    // Nobody's own, though they may.
    const own = await locked(checkers, both, 'LegalName').then(async () => (await checkers.now()).locks.legal_name!.id)
    expect((await locks(checkers)).some(({ name: one }) => one === own)).toBe(false)
    expect((await lift(checkers, own)).code).toBe(403)
    expect((await call(both, 'deleteDetailLock', { name: own, body: { metadata: { resourceVersion: 'x' }, spec: { reason: 'x' } }, site: OTHER_SITE })).code).not.toBe(200)
    expect((await checkers.now()).locks.legal_name).toBeDefined()
  })

  describe('the name on a name tag', () => {
    /** Somebody who is joining, so that they have a username. */
    const member = async (who: Parameters<typeof somebody>[0]) => {
      const { startJoining } = await import('@fairgarden/id/lib/server/accounts')
      const { db } = await import('@fairgarden/id/lib/server/db')
      const one = await somebody(who)
      await startJoining(await db(), SITE.tenant, one.id)
      return one
    }
    const username = async (who: Somebody) => (await call(who, 'readAccount', { name: 'me' })).body.status as unknown as api.Account['status']
    const lockTag = (who: Somebody, username: string, person: string, spec: Record<string, unknown> = {}) => call(who, 'createNameTagLock', { body: { spec: { detail: 'PreferredName', username, person, ...spec } } })
    const cause = ({ body }: { body: Answered }) => (body as unknown as api.Status).details?.causes?.[0]?.reason

    withDocuments('is locked by whoever may lock it, with nobody having asked, and is not verified by that', async () => {
      by('documents')
      const [ines, maker, greeter] = [await member({ legalName: 'Ines Secretia', preferredName: 'Ines T.' }), await member({ preferredName: 'Tag Maker', has: ['Records Committee'] }), await member({ preferredName: 'Tag Greeter', has: ['Greeter'] })]
      expect((await username(ines)).username).toBe('ines-t')
      // Not by whoever may not; nor is it said whether there is such a name.
      expect((await lockTag(greeter, 'ines-t', 'Ines T.')).code).toBe(403)
      expect((await lockTag(greeter, 'nobody-here', 'Ines T.')).code).toBe(403)
      expect((await lockTag(maker, 'tag-maker', 'Tag Maker')).code).toBe(403)
      // Nor one that nobody has, by a name on the tag that is another, or any other detail.
      expect((await lockTag(maker, 'nobody-here', 'Ines T.')).code).toBe(404)
      expect((await lockTag(maker, '7', 'Ines T.')).code).toBe(404)
      const stale = await lockTag(maker, 'ines-t', 'Ines Secretia')
      expect([stale.code, cause(stale)]).toEqual([409, 'DetailChanged'])
      expect((await lockTag(maker, 'ines-t', 'Ines T.', { detail: 'LegalName' })).code).toBe(422)
      expect((await ines.now()).locks).toEqual({})

      const done = await lockTag(maker, 'Ines-T', 'Ines T.')
      expect(done).toMatchObject({ code: 201, body: { kind: 'DetailLock', spec: { detail: 'PreferredName', person: 'Ines T.', onNameTag: true } } })
      expect(JSON.stringify(done.body)).not.toMatch(/Secretia|example\.com/)
      expect(JSON.stringify(done.body)).not.toContain(ines.id)
      // Sent again it is that one, also many at once.
      const again = await Promise.all([1, 2, 3].map(() => lockTag(maker, 'ines-t', 'Ines T.')))
      for (const one of again) expect(one).toEqual(done)
      expect(await username(ines)).toMatchObject({ preferredNameVerified: false, username: 'ines-t', locks: [{ detail: 'PreferredName', since: expect.any(String), onNameTag: true }] })
      expect((await ines.claims())).not.toMatchObject({ preferred_name_verified: true })
      // No email; and on their account, who did it.
      expect(await messages(ines.email)).toEqual([])
      expect((await items<api.DetailEvent>(ines, 'listDetailEvents')).map(({ spec }) => spec)).toEqual([{ detail: 'PreferredName', act: 'Locked', by: 'Tag Maker', reason: null, otherMethod: null }])

      // Theirs to change only by asking, and to be checked all the same; and what they were given is told as before.
      const refused = await patch(ines, { preferredName: 'Ines Other' })
      expect([refused.code, cause(refused)]).toEqual([409, 'DetailLocked'])
      expect((await patch(ines, { legalName: 'Ines Secretia Tamm', phoneNumber: '+1 555 010 0000' })).code).toBe(200)
      const asked = (await ask(ines, 'PreferredName', { name: 'Ines Ta.' })).body.metadata.name
      expect((await ines.claims()).name).toBe('Ines T.')
      await answer(maker, asked, since('InUse'))
      expect(await username(ines)).toMatchObject({ displayName: 'Ines Ta.', username: 'ines-ta', preferredNameVerified: true, locks: [{ detail: 'PreferredName', onNameTag: true }] })
      // The one before leads to nobody here: it is not on the tag that is made now.
      expect((await lockTag(maker, 'ines-t', 'Ines Ta.')).code).toBe(404)

      // Lifted as any other is, with why; a check alone does not say that it is on a tag.
      const [{ name }] = (await locks(maker)).filter(({ person }) => person === 'Ines Ta.')
      expect((await lift(maker, name)).code).toBe(200)
      expect((await ines.now()).locks).toEqual({})
      expect((await call(maker, 'createDetailLock', { name: asked, body: { metadata: { resourceVersion: (await open(maker, asked)).body.metadata.resourceVersion } } })).code).toBe(200)
      expect((await username(ines)).locks).toEqual([{ detail: 'PreferredName', since: expect.any(String), onNameTag: false }])
      const [before] = (await locks(maker)).filter(({ person }) => person === 'Ines Ta.')
      const tagged = await lockTag(maker, 'ines-ta', 'Ines Ta.')
      expect([tagged.code, tagged.body.metadata.name, (tagged.body.spec as unknown as { onNameTag: boolean }).onNameTag]).toEqual([201, before.name, true])
      // Locked by the check, so nothing was done to it by this.
      expect((await items<api.DetailEvent>(ines, 'listDetailEvents')).map(({ spec }) => spec.act)).toEqual(['Locked', 'Unlocked', 'Accepted', 'Locked'])
    })

    withDocuments('is their legal name where they have no other, which is locked with it, and another is asked for', async () => {
      by('documents')
      const maker = await member({ preferredName: 'Tag Maker', has: ['Records Committee'] })
      const tomas = await member({ legalName: 'Tomas Berg', preferredName: null })
      // Theirs to say that it shows it, before there is any tag.
      expect((await lockTag(maker, 'tomas-berg', 'Tomas Berg')).code).toBe(404)
      expect((await call(tomas, 'createAccountUsername', { name: 'me', body: { spec: { username: 'tomas-berg', showsLegalName: true } } })).code).toBe(200)
      expect((await lockTag(maker, 'tomas-berg', 'Tomas Berg')).body.spec).toEqual({ detail: 'PreferredName', person: 'Tomas Berg', onNameTag: true })

      // One lock, which says so of both names.
      expect((await locks(maker)).filter(({ person }) => person === 'Tomas Berg')).toHaveLength(1)
      expect(await username(tomas)).toMatchObject({ legalNameVerified: false, locks: [{ detail: 'LegalName', onNameTag: true }, { detail: 'PreferredName', onNameTag: true }] })
      for (const [spec, field] of [[{ preferredName: 'Tom B.' }, 'preferredName'], [{ legalName: 'Tomas Borg' }, 'legalName']] as const) {
        const refused = (await patch(tomas, spec)).body as unknown as api.Status
        expect(refused, field).toMatchObject({ code: 409, details: { causes: [{ field: `spec.${field}`, reason: 'DetailLocked' }] } })
      }
      const settling = await call(tomas, 'createAccountUsername', { name: 'me', body: { spec: { username: 'tom-b', preferredName: 'Tom B.' } } })
      expect([settling.code, cause(settling)]).toEqual([409, 'DetailLocked'])
      expect((await patch(tomas, { phoneNumber: '+1 555 010 0000' })).code).toBe(200)
      const { updateProfile } = await import('@fairgarden/id/lib/server/accounts')
      const { db } = await import('@fairgarden/id/lib/server/db')
      await expect(updateProfile(await db(), SITE.tenant, tomas.id, { preferredName: 'Tom B.' })).rejects.toThrow(/locked/)
      expect((await tomas.claims())).toMatchObject({ name: 'Tomas Berg', preferred_username: 'tomas-berg' })

      // His legal name is asked for by itself, and the tag's lock stays on what he goes by.
      const legal = (await ask(tomas, 'LegalName', { name: 'Tomas Borg' })).body.metadata.name
      expect((await open(maker, legal)).body.spec).toMatchObject({ asks: 'Change', value: { name: 'Tomas Berg' }, change: { name: 'Tomas Borg' } })
      await call(tomas, 'deleteDetailRequest', { name: legal })
      const asked = (await ask(tomas, 'PreferredName', { name: 'Tom B.' })).body.metadata.name
      expect((await open(maker, asked)).body).toMatchObject({ spec: { asks: 'Change', person: 'Tomas Berg', value: { name: null }, change: { name: 'Tom B.' } }, status: { verified: false, lockedTimestamp: expect.any(String) } })
      await answer(maker, asked, since('InUse'))
      expect(await username(tomas)).toMatchObject({ displayName: 'Tom B.', username: 'tom-b', locks: [{ detail: 'PreferredName' }] })
      // With a name he prefers, his legal one is his to change.
      expect((await patch(tomas, { legalName: 'Tomas Borg' })).code).toBe(200)
      expect((await patch(tomas, { preferredName: 'Tommy' })).code).toBe(409)

      // Taken away by a change that is accepted, it is on his legal name again.
      await answer(maker, (await ask(tomas, 'PreferredName', { name: null })).body.metadata.name, since('InUse'))
      expect(await username(tomas)).toMatchObject({ username: null, usernameHeld: { reason: 'LegalName', username: 'tomas-borg' }, locks: [{ detail: 'LegalName', onNameTag: true }, { detail: 'PreferredName', onNameTag: true }] })
      expect((await patch(tomas, { legalName: 'Tomas Berg' })).code).toBe(409)
      const [{ name }] = (await locks(maker)).filter(({ person }) => person === 'Tomas Borg')
      expect((await lift(maker, name)).code).toBe(200)
      expect((await patch(tomas, { legalName: 'Tomas Berg', preferredName: 'Tommy' })).code).toBe(200)
    })

    withDocuments('is locked by the documents alone, and nobody is told that it is', async () => {
      by('split')
      const [vera, locker, checker] = [await member({ legalName: 'Vera Moss', preferredName: 'Vera M.' }), await somebody({ has: ['Lockers'] }), await somebody({ has: ['Checkers'] })]
      // Whoever may lock may, and no more is asked of them; whoever may only check may not.
      expect((await lockTag(checker, 'vera-m', 'Vera M.')).code).toBe(403)
      expect((await lockTag(locker, 'vera-m', 'Vera M.')).code).toBe(201)
      expect(JSON.stringify(await vera.claims())).not.toMatch(/lock|tag/i)
      const { rows } = await database.pool.query('select path, input from id_policy_decisions where subject = $1', [locker.id])
      expect(rows.map(({ path: at }) => at)).toContain('org/fairgarden/accounts/policies/locking/decision')
      expect(JSON.stringify(rows)).not.toMatch(/Vera|vera-m|Moss/)
      by('nothing')
      const officer = await somebody({ has: ['Officers'] })
      expect((await lockTag(officer, 'vera-m', 'Vera M.')).code).toBe(403)
    })
  })

  withDocuments('gives what waits and what is locked in pages, with the names read together', async () => {
    by('documents')
    await database.pool.query(`delete from id_accounts`)
    const checker = await somebody({ has: ['officers'] })
    const before = (await call(checker, 'readDetailAccess', { name: 'current' })).body.status.waiting
    expect(before).toBe(0)
    // All asked at one time, so that only their names tell them apart.
    await database.pool.query(`insert into id_accounts (tenant, id, email, email_verified, name, legal_name) select $1, 'many-' || n, 'many-' || n || '@example.com', true, 'Person ' || n, 'Person ' || n from generate_series(1, 120) n`, [SITE.tenant])
    await database.pool.query(`insert into id_detail_requests (tenant, id, account_id, detail, kind, asked_at) select $1, 'ask-' || n, 'many-' || n, 'legal_name', 'check', '2026-01-02 03:04:05.678901+00' from generate_series(1, 120) n`, [SITE.tenant])
    await database.pool.query(`insert into id_detail_locks (tenant, id, account_id, detail, locked_by) select $1, 'lock-' || n, 'many-' || n, 'legal_name', 'x' from generate_series(1, 120) n`, [SITE.tenant])
    await ask(checker, 'LegalName')
    expect((await call(checker, 'readDetailAccess', { name: 'current' })).body.status.waiting).toBe(120)
    interface Page { metadata: api.DetailReviewList['metadata']; items: { metadata: { name: string }; spec: { person: string } }[] }
    for (const operation of ['listDetailReviews', 'listDetailLocks']) {
      const page = async (query = '') => (await call(checker, operation, { query })).body as unknown as Page
      const first = await page()
      expect([first.items.length, first.metadata.remainingItemCount]).toEqual([50, 70])
      const second = await page(`?continue=${first.metadata.continue}`)
      const third = await page(`?limit=1000&continue=${second.metadata.continue}`)
      expect([second.items.length, second.metadata.remainingItemCount, third.items.length, third.metadata]).toEqual([50, 20, 20, {}])
      expect(new Set([first, second, third].flatMap(({ items: some }) => some.map(({ metadata }) => metadata.name))).size).toBe(120)
      expect(first.items[0].spec.person).toMatch(/^Person \d+$/)
      expect((await page('?limit=3')).items).toEqual(first.items.slice(0, 3))
      for (const bad of ['x', Buffer.from("1.a'b").toString('base64url'), Buffer.from('99999999999999999999.a').toString('base64url')]) expect((await call(checker, operation, { query: `?continue=${bad}` })).code).toBe(422)
      // One read of the names, however many people there are.
      const { connection } = await import('@fairgarden/id/lib/server/db')
      const { database: real } = await connection()
      const select = vi.spyOn(real, 'select')
      await page()
      const few = select.mock.calls.length
      await page('?limit=2')
      expect(select.mock.calls.length - few).toBe(few)
      expect(few).toBeLessThan(12)
      select.mockRestore()
    }
  })

  withDocuments('lets nobody whose own address isn’t verified do any of it, and tells them why', async () => {
    by('documents')
    const [maya, officer, greeter] = [await somebody(), await somebody({ has: ['officers'], unproven: true }), await somebody({ has: ['Greeter'], unproven: true })]
    const proven = await somebody({ has: ['officers'] })
    expect((await call(officer, 'readDetailAccess', { name: 'current' })).body.status).toEqual({ ...NOTHING, unproven: true })
    expect((await call(greeter, 'readDetailAccess', { name: 'current' })).body.status).toEqual(NOTHING)
    const { name } = (await ask(maya, 'LegalName')).body.metadata
    const seen = (await open(proven, name)).body
    const lock = await locked(maya, proven, 'MailingAddress').then(async () => (await maya.now()).locks.mailing_address!.id)
    const resourceVersion = seen.metadata.resourceVersion
    for (const [operation, options] of [
      ['listDetailReviews', {}],
      ['listDetailLocks', {}],
      ['readDetailReview', { name }],
      ['createDetailDecision', { name, body: { metadata: { resourceVersion }, spec: right } }],
      ['createDetailLock', { name, body: { metadata: { resourceVersion } } }],
      ['readDetailLock', { name: lock }],
      ['deleteDetailLock', { name: lock, body: { metadata: { resourceVersion: 'x' }, spec: { reason: 'x' } } }],
      ['createDetailRecord', { body: { spec: { email: maya.email } } }],
      ['createDetailCorrection', { body: { metadata: { resourceVersion }, spec: { email: maya.email, detail: 'LegalName', ...right, outcome: undefined, correction: { name: 'Maya X' } } } }],
    ] as const) {
      // As somebody who has no such role is answered.
      const [theirs, others] = [await call(officer, operation, options), await call(greeter, operation, options)]
      expect(theirs, operation).toEqual(others)
      expect([403, 404], operation).toContain(theirs.code)
      expect(JSON.stringify(theirs.body)).not.toMatch(/Maya|Garden Way/)
    }
    expect((await maya.now()).verified.legal_name).toBe(false)
    const { proveEmail } = await import('@fairgarden/id/lib/server/accounts')
    const { db } = await import('@fairgarden/id/lib/server/db')
    await proveEmail(await db(), SITE.tenant, officer.email)
    await somebodyAgain(officer)
    expect((await call(officer, 'readDetailAccess', { name: 'current' })).body.status).toMatchObject({ verify: DETAILS, unproven: false })
  })

  it('goes by ways of checking that fit the detail, and by another only as it is said', async () => {
    by('nothing')
    const officer = await somebody({ has: ['officers'] })
    const ways: Record<api.DetailName, api.DetailMethod[]> = {
      LegalName: ['IdentityDocument', 'VoidedCheck', 'Payment', 'Other'],
      PreferredName: ['InUse', 'InPerson', 'Other'],
      MailingAddress: ['Letter', 'Other'],
      ResidentialAddress: ['IdentityDocument', 'OfficialMail', 'Other'],
    }
    for (const detail of DETAILS) {
      for (const method of ['Letter', 'OfficialMail', 'IdentityDocument', 'VoidedCheck', 'Payment', 'InUse', 'InPerson', 'Other'] as const) {
        const maya = await somebody()
        const { name } = (await ask(maya, detail)).body.metadata
        const said = method === 'Other' ? { otherMethod: 'We know the family.' } : {}
        const fits = ways[detail].includes(method)
        expect((await answer(officer, name, { ...since(method), ...said })).code, `${detail} by ${method}`).toBe(fits ? 200 : 422)
        if (fits) expect((await database.pool.query('select method_said from id_verifications where account_id = $1', [maya.id])).rows).toEqual([{ method_said: said.otherMethod ?? null }])
        // What somebody wrote of it is for whose detail it is to read, and nowhere else.
        if (fits) expect((await items<api.DetailEvent>(maya, 'listDetailEvents')).map(({ spec }) => spec.otherMethod)).toEqual([said.otherMethod ?? null])
        expect(JSON.stringify([await messages(maya.email), (await open(officer, name)).body, await maya.claims()])).not.toContain('know the family')
      }
    }
    const { name } = (await ask(await somebody(), 'LegalName')).body.metadata
    expect([(await answer(officer, name, since('Other'))).code, (await answer(officer, name, { ...since('Payment'), otherMethod: 'And more.' })).code]).toEqual([422, 422])
  })

  withDocuments('shows them which other way it was for as long as that check is kept', async () => {
    by('documents')
    const checker = await somebody({ has: ['officers'] })
    const said = async (who: Somebody) => (await items<api.DetailEvent>(who, 'listDetailEvents')).map(({ spec }) => [spec.act, spec.otherMethod])
    const maya = await somebody()
    await locked(maya, checker, 'MailingAddress')
    // Beside the check itself, and not beside the lock that came with it.
    expect(new Set(await said(maya))).toEqual(new Set([['Locked', null], ['Verified', right.otherMethod]]))
    // Turned down since, it was checked that way still; checked again, it was not.
    const refused = (await ask(maya, 'MailingAddress', { address: ELSEWHERE })).body.metadata.name
    await answer(checker, refused, { outcome: 'TurnedDown', reason: 'Nobody was in.' })
    expect(await said(maya)).toContainEqual(['Verified', right.otherMethod])
    const { name } = (await ask(maya, 'MailingAddress', { address: ELSEWHERE })).body.metadata
    await answer(checker, name, since('Letter'))
    expect((await said(maya)).map(([, other]) => other)).toEqual([null, null, null, null])
    // Nor is it for whoever the account passes to.
    const ben = await somebody({ unproven: true })
    await locked(ben, checker, 'LegalName')
    const { proveEmail } = await import('@fairgarden/id/lib/server/accounts')
    const { db } = await import('@fairgarden/id/lib/server/db')
    await proveEmail(await db(), SITE.tenant, ben.email)
    expect(JSON.stringify((await database.pool.query('select * from id_verifications where account_id = $1', [ben.id])).rows)).not.toContain('neighbor')
  })

  withDocuments('unlocks the lock they were shown, and says so where that is another by now', async () => {
    by('split')
    const [checker, locker, both] = [await somebody({ has: ['Checkers'] }), await somebody({ has: ['Lockers'] }), await somebody({ has: ['Checkers', 'Lockers'] })]
    const maya = await somebody()
    await database.pool.query('delete from id_detail_locks')
    const request = await locked(maya, both, 'LegalName')
    const lock = (await maya.now()).locks.legal_name!.id
    const shown = (await readLock(locker, lock)).body
    expect(shown).toMatchObject({ metadata: { name: lock, resourceVersion: expect.any(String) }, spec: { detail: 'LegalName', person: 'Maya O.' } })
    expect(JSON.stringify(shown)).not.toMatch(/Ortiz|example\.com/)
    expect(JSON.stringify(shown)).not.toContain(maya.id)
    expect(await items(locker, 'listDetailLocks')).toEqual([shown])
    // Lifted and set again since: the same name, and not what they looked at.
    expect((await lift(checker, lock)).code).toBe(200)
    expect([(await readLock(locker, lock)).code, (await lift(locker, lock, { version: shown.metadata.resourceVersion })).code]).toEqual([404, 404])
    const { resourceVersion } = (await open(both, request)).body.metadata
    const again = (await call(both, 'createDetailLock', { name: request, body: { metadata: { resourceVersion } } })).body.status
    expect(again.lockName).toBe(lock)
    expect(again.lockVersion).not.toBe(shown.metadata.resourceVersion)
    expect((await readLock(locker, lock)).body.metadata.resourceVersion).toBe(again.lockVersion)
    const late = (await lift(locker, lock, { version: shown.metadata.resourceVersion })).body as unknown as api.Status
    expect(late).toMatchObject({ code: 409, details: { causes: [{ reason: 'DetailChanged' }] } })
    expect((await maya.now()).locks.legal_name).toBeDefined()
    // Nor is it there for whoever may not lift it, or is it theirs.
    roles.set(locker.id, [])
    expect([(await readLock(locker, lock)).code, (await lift(locker, lock, { version: again.lockVersion! })).code]).toEqual([404, 404])
    roles.set(maya.id, ['Lockers'])
    expect((await readLock(maya, lock)).code).toBe(403)
    expect((await lift(both, lock, { version: again.lockVersion! })).code).toBe(200)
    // Another person's has another name, and so has another detail.
    const zoe = await somebody()
    await locked(zoe, both, 'LegalName')
    await locked(zoe, both, 'PreferredName')
    const { legal_name, preferred_name } = (await zoe.now()).locks
    expect(new Set([lock, legal_name!.id, preferred_name!.id]).size).toBe(3)
  })

  withDocuments('puts nothing right with what is there already', async () => {
    by('documents')
    const [maya, checker] = [await somebody(), await somebody({ has: ['officers'] })]
    const refusals = async (name: string, method: string, corrections: api.DetailValue[]) => {
      const said = []
      for (const correction of corrections) {
        const { code, details, message } = (await answer(checker, name, { outcome: 'Wrong', method, correction })).body as unknown as api.Status
        said.push([code, details?.causes?.[0]?.field, message])
      }
      return said
    }
    const legal = (await ask(maya, 'LegalName')).body.metadata.name
    expect(await refusals(legal, 'Payment', [{ name: 'Maya Ortiz' }, { name: ' Maya Ortiz ' }])).toEqual(Array(2).fill([422, 'spec.correction.name', expect.stringMatching(/there already.*answer Right/)]))
    const home = (await ask(maya, 'MailingAddress')).body.metadata.name
    expect(await refusals(home, 'Letter', [{ address: HOME }])).toEqual([[422, 'spec.correction.address.streetAddress', expect.stringMatching(/there already.*answer Right/)]])
    // Nothing came of any of it, and nobody was told.
    expect(await items(maya, 'listDetailEvents')).toEqual([])
    expect(await messages(maya.email)).toEqual([])
    expect((await answer(checker, legal, { ...since('Payment'), lock: true })).code).toBe(200)
    // Where they ask for a change: neither what they ask for, nor what is there.
    const change = (await ask(maya, 'LegalName', { name: 'Maya Reyes' })).body.metadata.name
    expect(await refusals(change, 'Payment', [{ name: 'Maya Reyes' }, { name: 'Maya Ortiz' }])).toEqual([
      [422, 'spec.correction.name', expect.stringMatching(/ask for.*answer Right/)],
      [422, 'spec.correction.name', expect.stringMatching(/there already.*TurnedDown/)],
    ])
    expect((await answer(checker, change, { outcome: 'Wrong', method: 'Payment', correction: { name: 'Maya Ortiz Reyes' } })).body.status.phase).toBe('Corrected')
  })

  it('does all of an act or none of it, and logs nothing of a person where it fails', async () => {
    by('nothing')
    const said = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const [maya, officer] = [await somebody(), await somebody({ has: ['officers'] })]
    const { name } = (await ask(maya, 'MailingAddress')).body.metadata
    await database.pool.query(`alter table id_detail_events add constraint broken check (act <> 'corrected') not valid`)
    const failure = await answer(officer, name, { outcome: 'Wrong', method: 'Letter', correction: { address: ELSEWHERE } }).catch((error: unknown) => error)
    await database.pool.query('alter table id_detail_events drop constraint broken')
    const { errorResponse } = await import('@fairgarden/id/lib/server/api-http')
    const told = await errorResponse(failure).text()
    const logged = JSON.stringify(said.mock.calls.map((call) => call.map((one) => (one instanceof Error ? `${one.stack}${one.cause}` : String(one)))))
    expect(logged).toMatch(/broken/)
    expect(told + logged).not.toMatch(/Secret Lane|Rootville|Maya|example\.com/)
    said.mockRestore()
    expect((await maya.now()).address).toMatchObject({ street_address: HOME.streetAddress })
    expect((await maya.now()).verified.mailing_address).toBe(false)
  })
})
