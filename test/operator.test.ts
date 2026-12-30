import { randomBytes } from 'node:crypto'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { saveTenant } from '@fairgarden/id/lib/server/site'
import { db } from '@fairgarden/id/lib/server/db'
import { useDatabase } from './helpers/database'

const TENANTS = ['one.test', 'two.test'] as const

/** What whoever runs the deployment has it do once, with a token only its environment has. */
describe('an operation', () => {
  const database = useDatabase()
  afterEach(() => vi.unstubAllEnvs())

  /** The deployment made with a token, or with none. */
  const deploy = async (token?: string) => {
    vi.resetModules()
    vi.stubEnv('FG_OPERATOR_TOKEN', token ?? '')
    const { POST } = await import('@fairgarden/id/app/api/[tenant]/v1alpha1/keyrotations/route')
    const { loadKeys } = await import('@fairgarden/id/lib/server/keys')
    const { siteFor } = await import('@fairgarden/id/lib/server/site')
    vi.spyOn(console, 'info').mockImplementation(() => undefined)
    for (const tenant of TENANTS) await saveTenant(await db(), tenant)
    return {
      keys: async (tenant: string) => {
        const { jwks, clientKeys, cookieKeys } = await loadKeys(await db(), siteFor(tenant))
        return { sig: jwks.keys.map(({ kid }) => kid), client: clientKeys.map(({ kid }) => kid), cookie: cookieKeys }
      },
      rotate: async (spec: unknown, { bearer = token, tenant = 'one.test' as string, headers = {} } = {}) => {
        const response = await POST(
          new Request(`https://${tenant}/api/v1alpha1/keyrotations`, {
            method: 'POST',
            headers: {
              host: tenant,
              'x-forwarded-proto': 'https',
              'content-type': 'application/json',
              ...(bearer ? { authorization: `Bearer ${bearer}` } : {}),
              ...headers,
            },
            body: JSON.stringify({ spec }),
          }),
          { params: Promise.resolve({ tenant: `host~${tenant}` }) }
        )
        return { status: response.status, body: await response.json() }
      },
    }
  }
  const random = () => randomBytes(32).toString('base64url')
  const performed = async () => (await database.pool.query('select * from id_operations order by performed_at')).rows

  it('is done for whoever has the token, for the site it is sent to', async () => {
    const token = random()
    const { keys, rotate } = await deploy(token)
    const here = await keys('one.test')
    const there = await keys('two.test')
    const { status, body } = await rotate({ retire: true, uses: ['sig', 'client'] })
    expect(status).toBe(201)
    expect(body).toMatchObject({ kind: 'KeyRotation', spec: { uses: ['sig', 'client'], retire: true, allTenants: false } })
    expect(body.status.replaced).toEqual(
      expect.arrayContaining([
        { tenant: 'one.test', use: 'sig', name: here.sig[0] },
        { tenant: 'one.test', use: 'client', name: here.client[0] },
      ])
    )
    const after = await keys('one.test')
    expect(after.sig).not.toContain(here.sig[0])
    expect(after.cookie).toEqual(here.cookie)
    expect(await keys('two.test')).toEqual(there)

    // On the record, with nothing that could be sent again.
    const [record] = await performed()
    expect(record.operation).toBe('retire the sig, client keys of one.test')
    expect(JSON.stringify(record)).not.toContain(token)
  })

  it('is done once for each token, however many ask at once, by any name', async () => {
    const { keys, rotate } = await deploy(random())
    for (const tenant of TENANTS) await keys(tenant)
    const answers = await Promise.all([rotate({ allTenants: true }), rotate({ allTenants: true }), rotate({ retire: true })])
    expect(answers.map(({ status }) => status).sort()).toEqual([201, 403, 403])
    const again = await rotate({ retire: true }, { tenant: 'two.test' })
    expect(again).toMatchObject({ status: 403, body: { kind: 'Status', reason: 'Forbidden' } })
    expect(again.body.message).toMatch(/was used on .+, to (rotate|retire) the sig, cookie, client keys of .+ Each works once/)
    // Another, deployed, works.
    expect((await (await deploy(random())).rotate({ allTenants: true })).status).toBe(201)
  })

  it('does away with keys only the release before had, and says which', async () => {
    const { rotate } = await deploy(random())
    // Of another site than the request is sent to, whose own are made as it is answered.
    await database.pool.query('delete from id_sealed_keys')
    await database.pool.query(`insert into id_keys (tenant, kid, use, material) values ('two.test', 'in-the-clear', 'sig', '{}')`)
    const { status, body } = await rotate({ retire: true, allTenants: true })
    expect(status).toBe(201)
    expect(body.status.replaced).toContainEqual({ tenant: 'two.test', use: 'sig', name: 'in-the-clear' })
    expect((await database.pool.query('select * from id_keys')).rows).toEqual([])
  })

  it('that failed, or was not understood, leaves the token as good as it was', async () => {
    const token = random()
    const { keys, rotate } = await deploy(token)
    await database.pool.query('delete from id_sealed_keys')
    const before = await performed()
    // Nothing there to replace; building the site's provider makes its own, so ask of a kind it has none of.
    const { replaceKeys } = await import('@fairgarden/id/lib/server/keys')
    const { operate } = await import('@fairgarden/id/lib/server/operator')
    const request = new Request('https://one.test', { headers: { authorization: `Bearer ${token}` } })
    await expect(
      operate(request, 'fail', async (tx) => {
        await replaceKeys(tx, { retire: true })
        throw new Error('half done')
      })
    ).rejects.toThrow('half done')
    for (const spec of [{ retires: true }, { uses: [] }, { uses: ['token'] }, { retire: 'yes' }, undefined]) {
      expect((await rotate(spec)).status, JSON.stringify(spec)).toBe(422)
    }
    expect(await performed()).toEqual(before)
    await keys('one.test')
    expect((await rotate({})).status).toBe(201)
  })

  it('is refused to anyone else', async () => {
    const token = random()
    const { keys, rotate } = await deploy(token)
    const before = await keys('one.test')
    for (const bearer of ['', 'wrong', random(), token.slice(0, -1), `${token}x`]) {
      expect((await rotate({ retire: true }, { bearer })).status).toBe(401)
    }
    // Nor from another site's page, whatever it has got hold of.
    expect((await rotate({ retire: true }, { headers: { origin: 'https://evil.test' } })).status).toBe(403)
    expect(await keys('one.test')).toEqual(before)

    // With no token set nobody has the right one, and one too short to be random is none.
    expect((await (await deploy()).rotate({}, { bearer: random() })).status).toBe(401)
    expect((await (await deploy()).rotate({}, { bearer: '' })).status).toBe(401)
    expect((await (await deploy('hunter2')).rotate({})).status).toBe(401)
  })

  /** Somebody given a position, where nobody can say who holds which any more. */
  const assign = async (spec: unknown, bearer = randomBytes(32).toString('base64url')) => {
    vi.resetModules()
    vi.stubEnv('FG_OPERATOR_TOKEN', bearer)
    const { POST } = await import('@fairgarden/id/app/api/[tenant]/v1alpha1/positionassignments/route')
    const response = await POST(
      new Request('https://one.test/api/v1alpha1/positionassignments', {
        method: 'POST',
        headers: { host: 'one.test', 'x-forwarded-proto': 'https', 'content-type': 'application/json', authorization: `Bearer ${bearer}` },
        body: JSON.stringify({ spec }),
      }),
      { params: Promise.resolve({ tenant: 'host~one.test' }) }
    )
    return { status: response.status, body: await response.json() }
  }
  const SECRETARY = { id: 'secretary', title: 'Secretary' }
  const add = (id: string, email: string, verified: boolean) =>
    database.pool.query('insert into id_accounts (id, tenant, email, email_verified) values ($1, $2, $3, $4)', [id, 'one.test', email, verified])

  it('gives a position to whoever has proven the address, once for each token', async () => {
    await saveTenant(await db(), 'one.test')
    await add('ann', 'ann@one.test', true)
    await add('ben', 'ben@one.test', false)
    const bearer = randomBytes(32).toString('base64url')
    // Neither of these did anything, so the token is still good.
    expect((await assign({ email: 'ben@one.test', position: SECRETARY }, bearer)).status).toBe(404)
    expect((await assign({ email: 'ann@one.test' }, bearer)).status).toBe(422)
    const given = await assign({ email: 'Ann@One.test', position: SECRETARY, until: '2100-01-31' }, bearer)
    expect(given).toMatchObject({ status: 201, body: { kind: 'PositionAssignment', status: { holders: [{ account: 'ann', until: '2100-01-31', position: SECRETARY }], meetings: false } } })
    expect((await assign({ email: 'ann@one.test', position: { id: 'treasurer', title: 'Treasurer' } }, bearer)).status).toBe(403)
    expect((await assign({ email: 'ann@one.test', position: SECRETARY })).status).toBe(409)
    expect((await performed()).at(-1).operation).toBe('give somebody on one.test the position Secretary')
  })

  it('says that the organization keeps its meetings in no service any more', async () => {
    await database.pool.query(`insert into id_position_sites (tenant, meetings_since) values ('one.test', now())`)
    expect(await assign({ meetings: false })).toMatchObject({ status: 201, body: { status: { holders: [], meetings: false } } })
    expect((await database.pool.query('select meetings_since from id_position_sites')).rows).toEqual([{ meetings_since: null }])
    expect((await assign({})).status).toBe(422)
    expect((await assign({ meetings: true })).status).toBe(422)
  })
})
