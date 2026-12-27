import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { inspect } from 'node:util'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { proveEmail, updateProfile } from '@fairgarden/id/lib/server/accounts'
import { errorResponse } from '@fairgarden/id/lib/server/api-http'
import { db } from '@fairgarden/id/lib/server/db'
import { logError, withoutValues, withoutValuesFrom } from '@fairgarden/id/lib/server/log'
import { ROOT, useDatabase } from './helpers/database'
import { SITE } from './helpers/site'

describe('what is logged', () => {
  const database = useDatabase()
  afterEach(() => vi.restoreAllMocks())
  const logged = (log: () => unknown) => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    log()
    return error.mock.calls.map((call) => call.map((one) => (typeof one === 'string' ? one : inspect(one, { depth: 9, showHidden: true }))).join(' ')).join('\n')
  }

  it('of a save the database refuses is the query and why, and nothing anybody gave it', async () => {
    const { account } = await proveEmail(await db(), SITE.tenant, 'logged@example.com')
    // Past what the API lets through, as a connection that drops would be.
    const failure = await updateProfile(await db(), SITE.tenant, account.id, { legalName: 'Secretia\u0000Zerobyte', phoneNumber: '+1 555 010 7777' }).catch((error: unknown) => error)
    const said = logged(() => errorResponse(failure))
    expect(said).toMatch(/Failed query: update "id_accounts" set/)
    expect(said).toMatch(/code 22021/)
    expect(said).toMatch(/at .*accounts\.ts/)
    expect(said).not.toMatch(/Secretia|Zerobyte|555|params: S/)

    await database.pool.query(`insert into id_accounts (tenant, id, email) values ('log.test', '1', 'taken@example.com')`)
    const taken = await database.pool.query(`insert into id_accounts (tenant, id, email) values ('log.test', '2', 'taken@example.com')`).catch((error: unknown) => error)
    const why = logged(() => logError('[id] failed', taken))
    expect(why).toMatch(/constraint id_accounts_email/)
    expect(why).not.toContain('taken@example.com')
  })

  it('of anything else quotes nobody', () => {
    const refused = Object.assign(new Error('Can’t send mail: 550 <maya@example.com>: unknown'), { rejected: ['maya@example.com'], cause: new Error('to maya@example.com') })
    let unreadable: unknown
    try {
      JSON.parse('Maya Ortiz lives at 1 Garden Way')
    } catch (error) {
      unreadable = error
    }
    const said = logged(() => [refused, unreadable, new AggregateError([refused]), 'Maya Ortiz', { name: 'Maya' }].forEach((error) => logError('[id] failed', error)))
    expect(said).toContain('Can’t send mail: 550 <(an address)>: unknown')
    expect(said).not.toMatch(/maya@|Maya|Garden/)
    expect(withoutValues(refused).cause).toBeInstanceOf(Error)
  })

  it('is as little where a package logs what it is thrown', async () => {
    const run = Object.assign(async (name: string) => Promise.reject(new Error(`${name}@example.com`)), { tag: 'kept' })
    const wrapped = withoutValuesFrom(run)
    expect(wrapped.tag).toBe('kept')
    await expect(wrapped('maya')).rejects.toThrow('(an address)')
  })

  it('goes through that everywhere', () => {
    const files = ['lib/server', 'app', 'pages'].flatMap((folder) =>
      readdirSync(path.join(ROOT, folder), { recursive: true, encoding: 'utf8' })
        .filter((file) => /\.tsx?$/.test(file) && !file.endsWith('.d.ts'))
        .map((file) => path.join(folder, file))
    )
    // The one command somebody runs themselves sees to its own.
    const own = ['lib/server/log.ts', 'lib/server/cli.ts']
    const direct = files
      .filter((file) => !own.includes(file))
      .filter((file) => /console\.(error|warn|log|info)\([^\n]*(?:\berror\b|\bfailure\b|\.cause\b)(?!\))/.test(readFileSync(path.join(ROOT, file), 'utf8').replace(/withoutValues\(error\)/g, '')))
    expect(direct).toEqual([])
  })
})
