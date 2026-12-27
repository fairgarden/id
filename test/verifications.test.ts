import { afterEach, describe, expect, it, vi } from 'vitest'
import { createAccount, proveEmail, type Account, type Checked, type StoredAddress } from '@fairgarden/id/lib/server/accounts'
import { useDatabase } from './helpers/database'
import { OTHER_SITE, SITE } from './helpers/site'

const HOME: StoredAddress = { street_address: '1 Garden Way', locality: 'Leafton', country: 'NZ' }
const BY = 'whoever-checked'

/** What a service is told that is let have these scopes, as oidc-provider keeps to them. */
const told = async (scopes: string[], account: Account) => {
  const { accountClaims } = await import('@fairgarden/id/lib/server/accounts')
  const { claimsByScope } = await import('@fairgarden/id/lib/server/scopes')
  const released = scopes.flatMap((scope) => claimsByScope([])[scope] ?? [])
  return Object.fromEntries(Object.entries(accountClaims(account)).filter(([claim]) => released.includes(claim)))
}

describe('what a person checked of an account', () => {
  const database = useDatabase()
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.resetModules()
  })

  const rows = async () => (await database.pool.query('select * from id_verifications order by account_id, detail')).rows
  /** Somebody with every detail there is to check, and what can be done with them. */
  const somebody = async (email: string, legalName = 'Maya Ortiz') => {
    const accounts = await import('@fairgarden/id/lib/server/accounts')
    const { db } = await import('@fairgarden/id/lib/server/db')
    const { account } = await proveEmail(await db(), SITE.tenant, email)
    const save = async (change: Parameters<typeof accounts.updateProfile>[3]) => accounts.updateProfile(await db(), SITE.tenant, account.id, change)
    await save({ legalName, address: HOME, residentialAddress: HOME })
    return {
      id: account.id,
      save,
      now: async () => (await accounts.findAccount(await db(), SITE.tenant, account.id))!,
      check: async (checked: Checked, tenant = SITE.tenant) => accounts.recordVerification(await db(), tenant, account.id, checked),
    }
  }
  const NONE = { legal_name: false, preferred_name: false, mailing_address: false, residential_address: false }

  it('is so for as long as it reads as it did, whoever changes it, and again once it is put back', async () => {
    const maya = await somebody('checked@example.com')
    expect((await maya.now()).verified).toEqual(NONE)
    const elsewhere = { ...HOME, street_address: '2 Garden Way' }
    const cases = [
      { check: { detail: 'legal_name', method: 'voided_check', verifiedBy: BY, checked: ' Maya Ortiz ' }, other: { legalName: 'Maya Ortiz Reyes' }, back: { legalName: 'Maya Ortiz' } },
      { check: { detail: 'mailing_address', method: 'letter', verifiedBy: BY, checked: HOME }, other: { address: elsewhere }, back: { address: HOME } },
      { check: { detail: 'residential_address', method: 'identity_document', verifiedBy: BY, checked: HOME }, other: { residentialAddress: null }, back: { residentialAddress: { ...HOME, formatted: 'anything' } } },
    ] as const
    const so: Record<string, boolean> = { ...NONE }
    for (const { check, other, back } of cases) {
      const { detail } = check
      expect(await maya.check(check), detail).toBe(true)
      so[detail] = true
      expect((await maya.now()).verified, detail).toEqual(so)
      // What they would rather be called is nothing anybody checked, and the same again is no change.
      expect((await maya.save({ preferredName: 'Maya O.', ...back })).verified, detail).toEqual(so)
      expect((await maya.save(other)).verified, detail).toEqual({ ...so, [detail]: false })
      expect((await maya.save(back)).verified, detail).toEqual(so)
    }
    // By something that is not this service, too.
    await database.pool.query(`update id_accounts set legal_name = 'Somebody Else', name = 'Somebody Else' where id = $1`, [maya.id])
    expect((await maya.now()).verified.legal_name).toBe(false)
  })

  it('is kept only of what it reads now, in place of what was checked before', async () => {
    const maya = await somebody('stale@example.com')
    const check = { detail: 'legal_name', method: 'other', verifiedBy: BY } as const
    expect(await maya.check({ ...check, checked: 'Maya Reyes' })).toBe(false)
    expect(await maya.check({ ...check, checked: '\u200b' })).toBe(false)
    expect(await maya.check({ ...check, checked: 'Maya Ortiz' }, OTHER_SITE.tenant)).toBe(false)
    expect(await maya.check({ detail: 'mailing_address', method: 'letter', verifiedBy: BY, checked: { ...HOME, country: 'US' } })).toBe(false)
    expect((await rows()).filter((row) => row.account_id === maya.id)).toEqual([])

    await maya.check({ ...check, checked: 'Maya Ortiz' })
    await maya.save({ legalName: 'Maya Reyes' })
    expect(await maya.check({ ...check, method: 'payment', checked: 'Maya Reyes' })).toBe(true)
    expect((await rows()).filter((row) => row.account_id === maya.id)).toMatchObject([{ detail: 'legal_name', method: 'payment', verified_by: BY }])
    // The one before was replaced, so going back to it is a change like any other.
    expect((await maya.save({ legalName: 'Maya Ortiz' })).verified.legal_name).toBe(false)
  })

  it('says nothing to whoever has a copy of the database: not what it was, nor who has the same', async () => {
    const [one, two] = [await somebody('same-one@example.com', 'Same Name'), await somebody('same-two@example.com', 'Same Name')]
    for (const person of [one, two]) await person.check({ detail: 'legal_name', method: 'payment', verifiedBy: BY, checked: 'Same Name' })
    const { digestOf } = await import('@fairgarden/id/lib/server/verifications')
    const kept = (await rows()).filter((row) => [one.id, two.id].includes(row.account_id))
    expect(kept).toHaveLength(2)
    expect(new Set(kept.map(({ digest }) => digest)).size).toBe(2)
    const digests = [one, two].map(({ id }) => digestOf({ tenant: SITE.tenant, id }, 'legal_name', 'Same Name')!)
    expect(new Set(digests).size).toBe(2)
    // Neither the name nor what anybody could work out from a guess at it.
    for (const secret of ['Same Name', ...digests]) expect(JSON.stringify(kept)).not.toContain(secret)
    // One's is no use to the other.
    await database.pool.query(`update id_verifications set digest = $1 where account_id = $2`, [kept.find((row) => row.account_id === one.id).digest, two.id])
    expect((await two.now()).verified.legal_name).toBe(false)
  })

  it('leaves this service as yes or no, with the detail alone, and as nothing else to anybody', async () => {
    const maya = await somebody('leaves@example.com')
    const unchecked = await maya.now()
    expect(await told(['legal_name', 'address', 'residential_address'], unchecked)).toMatchObject({ legal_name_verified: false, address_verified: false, residential_address_verified: false })
    await maya.check({ detail: 'legal_name', method: 'voided_check', verifiedBy: BY, checked: 'Maya Ortiz' })
    await maya.check({ detail: 'mailing_address', method: 'letter', verifiedBy: BY, checked: HOME })
    const account = await maya.now()
    const address = { ...HOME, formatted: '1 Garden Way\nLeafton\nNZ' }
    expect(await told(['legal_name'], account)).toEqual({ legal_name: 'Maya Ortiz', legal_name_verified: true })
    expect(await told(['address'], account)).toEqual({ address, address_verified: true })
    expect(await told(['residential_address'], account)).toEqual({ residential_address: address, residential_address_verified: false })
    const { scopeCatalog } = await import('@fairgarden/id/lib/server/scopes')
    const others = scopeCatalog([]).map(({ name }) => name).filter((name) => !['legal_name', 'address', 'residential_address', 'email', 'phone'].includes(name))
    expect(JSON.stringify(await told(others, account))).not.toContain('verified')
    // No detail, no word of whether it was checked.
    expect(await told(['address'], await maya.save({ address: null }))).toEqual({})
    // Nor does the profile say when, by having changed then.
    await database.pool.query(`update id_accounts set updated_at = '2020-01-01T00:00:00Z' where id = $1`, [maya.id])
    expect(await maya.check({ detail: 'residential_address', method: 'identity_document', verifiedBy: BY, checked: HOME })).toBe(true)
    expect(await told(['profile'], await maya.now())).toMatchObject({ updated_at: 1_577_836_800 })

    const { accountClaims } = await import('@fairgarden/id/lib/server/accounts')
    const { toApiAccount } = await import('@fairgarden/id/lib/server/api-resources')
    expect(toApiAccount(account).status).toMatchObject({ legalNameVerified: true, mailingAddressVerified: true, residentialAddressVerified: false })
    for (const said of [accountClaims(account), toApiAccount(account), account]) expect(JSON.stringify(said)).not.toMatch(/voided|letter|whoever-checked|digest|sealed/)
  })

  it('cannot be said by the person it is about', async () => {
    const maya = await somebody('says-so@example.com')
    const { patchAccount } = await import('@fairgarden/id/lib/server/api-resources')
    const { db } = await import('@fairgarden/id/lib/server/db')
    const verified = { legalNameVerified: true, mailingAddressVerified: true, residentialAddressVerified: true, verified: { legal_name: true } }
    await expect(patchAccount(await db(), await maya.now(), { spec: { ...verified, phoneNumber: '+1 555 010 0000' } })).rejects.toMatchObject({ code: 422 })
    const after = await patchAccount(await db(), await maya.now(), { ...verified, spec: { phoneNumber: '+1 555 010 0000' }, status: verified })
    expect(after).toMatchObject({ phoneNumber: '+1 555 010 0000', verified: NONE })
    expect((await rows()).filter((row) => row.account_id === maya.id)).toEqual([])
  })

  it('goes with the account, and does not pass to whoever proves the address of one made with it', async () => {
    const maya = await somebody('goes@example.com')
    await maya.check({ detail: 'legal_name', method: 'payment', verifiedBy: BY, checked: 'Maya Ortiz' })
    await database.pool.query('delete from id_accounts where id = $1', [maya.id])
    expect((await rows()).filter((row) => row.account_id === maya.id)).toEqual([])

    const accounts = await import('@fairgarden/id/lib/server/accounts')
    const { db } = await import('@fairgarden/id/lib/server/db')
    const guest = (await createAccount(await db(), SITE.tenant, { email: 'unproven@example.com' }))!
    await accounts.updateProfile(await db(), SITE.tenant, guest.id, { legalName: 'A Guest' })
    await accounts.recordVerification(await db(), SITE.tenant, guest.id, { detail: 'legal_name', method: 'payment', verifiedBy: BY, checked: 'A Guest' })
    // The person signed in to it proves it: it is them who was checked.
    expect((await proveEmail(await db(), SITE.tenant, 'unproven@example.com', { holder: guest.id })).account.verified.legal_name).toBe(true)
    await database.pool.query('update id_accounts set email_verified = false where id = $1', [guest.id])
    expect((await proveEmail(await db(), SITE.tenant, 'unproven@example.com')).account).toMatchObject({ id: guest.id, legalName: 'A Guest', verified: NONE })
  })

  it('stays so through every rotation of the secret it is sealed with, changed meanwhile or not', async () => {
    /** A deployment's own copy of everything, with its secrets as they were then. */
    const deployment = async (pointer: string, slots: Record<string, string>) => {
      vi.resetModules()
      vi.stubEnv('FG_ID_SECRET', '')
      vi.stubEnv('FG_ID_ROTATION', pointer)
      for (const slot of ['A', 'B', 'C']) vi.stubEnv(`FG_ID_SECRET_${slot}`, slots[slot] ?? '')
      const { getConfig } = await import('@fairgarden/id/lib/server/config')
      getConfig()
      const { resealVerifications } = await import('@fairgarden/id/lib/server/verifications')
      const { db } = await import('@fairgarden/id/lib/server/db')
      return { reseal: async () => resealVerifications(await db()) }
    }
    await database.pool.query('delete from id_verifications')
    await deployment('B', { B: 'one', C: 'two' })
    const [maya, moved] = [await somebody('rotates@example.com'), await somebody('rotates-changed@example.com')]
    for (const person of [maya, moved]) await person.check({ detail: 'legal_name', method: 'payment', verifiedBy: BY, checked: 'Maya Ortiz' })
    await moved.save({ legalName: 'Maya Reyes' })
    const months: Array<[string, Record<string, string>]> = [
      ['C', { A: 'three', B: 'one', C: 'two' }],
      ['A', { A: 'three', B: 'four', C: 'two' }],
      ['B', { A: 'three', B: 'four', C: 'five' }],
    ]
    for (const [pointer, slots] of months) expect(await (await deployment(pointer, slots)).reseal()).toBe(2)
    const accounts = await import('@fairgarden/id/lib/server/accounts')
    const { db } = await import('@fairgarden/id/lib/server/db')
    expect((await accounts.findAccount(await db(), SITE.tenant, maya.id))!.verified.legal_name).toBe(true)
    expect((await accounts.updateProfile(await db(), SITE.tenant, moved.id, { legalName: 'Maya Ortiz' })).verified.legal_name).toBe(true)
    // One nobody here can open says nothing, and stops nobody.
    await deployment('B', { B: 'unrelated' })
    const { findAccount } = await import('@fairgarden/id/lib/server/accounts')
    expect((await findAccount(await db(), SITE.tenant, maya.id))!.verified).toEqual(NONE)
  })
})
