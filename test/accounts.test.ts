import { describe, expect, it } from 'vitest'
import {
  accountClaims,
  findAccount,
  formatAddress,
  isSetUp,
  normalizeEmail,
  proveEmail,
  updateProfile,
} from '@fairgarden/id/lib/server/accounts'
import { THEY } from '@fairgarden/id/lib/gender'
import { db } from '@fairgarden/id/lib/server/db'
import { useDatabase } from './helpers/database'
import { OTHER_SITE, SITE } from './helpers/site'

describe('accounts', () => {
  const database = useDatabase()

  it('normalizes email addresses, and refuses what is not one', () => {
    expect(normalizeEmail('  Person@Example.COM ')).toBe('person@example.com')
    expect(normalizeEmail('not an email')).toBeUndefined()
    expect(normalizeEmail(42)).toBeUndefined()
  })

  it('creates an account the first time an address is proven, and finds it after', async () => {
    const first = await proveEmail(await db(), SITE.tenant, 'someone@example.com')
    expect(first.created).toBe(true)
    expect(first.account.emailVerified).toBe(true)
    const again = await proveEmail(await db(), SITE.tenant, 'someone@example.com')
    expect(again).toMatchObject({ created: false, account: { id: first.account.id } })
  })

  it('formats an address from its parts', () => {
    expect(
      formatAddress({ street_address: '1 Garden Way\nFlat 2', locality: 'Leafton', region: 'Greens', postal_code: '1234', country: 'NZ' })
    ).toBe('1 Garden Way\nFlat 2\nLeafton Greens 1234\nNZ')
  })

  it('releases only what is filled in, and never says a phone number is verified', async () => {
    const { account } = await proveEmail(await db(), SITE.tenant, 'claims@example.com')
    expect(accountClaims(account)).toEqual({
      sub: account.id,
      email: 'claims@example.com',
      email_verified: true,
      pronouns: THEY,
      updated_at: expect.any(Number),
    })
    const updated = await updateProfile(await db(), SITE.tenant, account.id, {
      name: 'Claims Person',
      phoneNumber: '+64 21 000 000',
      address: { locality: 'Leafton' },
    })
    expect(accountClaims(updated)).toMatchObject({
      name: 'Claims Person',
      phone_number: '+64 21 000 000',
      phone_number_verified: false,
      address: { locality: 'Leafton', formatted: 'Leafton' },
    })
    expect(accountClaims(updated)).not.toHaveProperty('residential_address')
  })

  it("keeps each tenant's people apart: one address, two accounts, neither found on the other site", async () => {
    const here = await proveEmail(await db(), SITE.tenant, 'Both@Example.com')
    const there = await proveEmail(await db(), OTHER_SITE.tenant, 'both@example.com')
    expect(there.created).toBe(true)
    expect(there.account.id).not.toBe(here.account.id)
    expect(await findAccount(await db(), OTHER_SITE.tenant, here.account.id)).toBeUndefined()
    expect(await findAccount(await db(), SITE.tenant, there.account.id)).toBeUndefined()
    // Nor can one site change another's account.
    expect(await updateProfile(await db(), OTHER_SITE.tenant, here.account.id, { name: 'Intruder' })).toBeUndefined()
    expect((await findAccount(await db(), SITE.tenant, here.account.id))?.name).toBeNull()
  })

  it('releases how to address someone: one of three genders, and the pronouns that go with it', async () => {
    const { account } = await proveEmail(await db(), SITE.tenant, 'gender@example.com', { locale: 'zh-Hant' })
    expect(isSetUp(account)).toBe(false)
    // Their gender is theirs to keep: a name is all that is needed.
    const named = await updateProfile(await db(), SITE.tenant, account.id, { name: 'Someone' })
    expect(isSetUp(named)).toBe(true)
    expect(accountClaims(named)).toMatchObject({ locale: 'zh-Hant' })
    expect(accountClaims(named)).not.toHaveProperty('gender')
    // What to write with all the same: the one that says nothing about them.
    expect(accountClaims(named)).toMatchObject({ pronouns: THEY })

    const as = async (gender: 'male' | 'female' | 'other', pronouns: string | null = null) => {
      const claims = accountClaims(await updateProfile(await db(), SITE.tenant, account.id, { gender, pronouns }))
      return { gender: claims.gender, pronouns: claims.pronouns }
    }
    expect(await as('male')).toEqual({ gender: 'male', pronouns: 'he / him / his / himself' })
    expect(await as('female')).toEqual({ gender: 'female', pronouns: 'she / her / her / herself' })
    expect(await as('other')).toEqual({ gender: 'other', pronouns: THEY })
    expect(await as('other', 'ze / zir / zir / zirself')).toEqual({ gender: 'other', pronouns: 'ze / zir / zir / zirself' })
  })

  it('keeps the release before in step with an address, so rolling back shows nothing that was removed', async () => {
    const { account } = await proveEmail(await db(), SITE.tenant, 'moving@example.com')
    const save = async (change: Parameters<typeof updateProfile>[3]) => updateProfile(await db(), SITE.tenant, account.id, change)
    const kept = async () =>
      (await database.pool.query('select address, residential_address from id_accounts where id = $1', [account.id])).rows[0]
    const home = { street_address: '1 Garden Way', country: 'NZ' }
    await save({ address: home, residentialAddress: home })
    const claim = { ...home, formatted: '1 Garden Way\nNZ' }
    expect(await kept()).toEqual({ address: claim, residential_address: claim })
    await save({ residentialAddress: null })
    expect(await kept()).toEqual({ address: claim, residential_address: null })
    // One with nothing in it is none, and what is not named is left as it is.
    await save({ address: { locality: '' } })
    await save({ name: 'Still Here' })
    expect(await kept()).toEqual({ address: null, residential_address: null })
  })
})
