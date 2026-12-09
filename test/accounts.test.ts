import { describe, expect, it } from 'vitest'
import {
  accountClaims,
  findAccount,
  findOrCreateAccountByEmail,
  formatAddress,
  normalizeEmail,
  updateProfile,
} from '@fairgarden/id/lib/server/accounts'
import { db } from '@fairgarden/id/lib/server/db'
import { useDatabase } from './helpers/database'
import { OTHER_SITE, SITE } from './helpers/site'

describe('accounts', () => {
  useDatabase()

  it('normalizes email addresses, and refuses what is not one', () => {
    expect(normalizeEmail('  Person@Example.COM ')).toBe('person@example.com')
    expect(normalizeEmail('not an email')).toBeUndefined()
    expect(normalizeEmail(42)).toBeUndefined()
  })

  it('creates an account the first time an address is proven, and finds it after', async () => {
    const first = await findOrCreateAccountByEmail(await db(), SITE.tenant, 'someone@example.com')
    expect(first.created).toBe(true)
    expect(first.account.emailVerified).toBe(true)
    const again = await findOrCreateAccountByEmail(await db(), SITE.tenant, 'someone@example.com')
    expect(again).toMatchObject({ created: false, account: { id: first.account.id } })
  })

  it('formats an address from its parts', () => {
    expect(
      formatAddress({ street_address: '1 Garden Way\nFlat 2', locality: 'Leafton', region: 'Greens', postal_code: '1234', country: 'NZ' })
        .formatted
    ).toBe('1 Garden Way\nFlat 2\nLeafton Greens 1234\nNZ')
  })

  it('releases only what is filled in, and never says a phone number is verified', async () => {
    const { account } = await findOrCreateAccountByEmail(await db(), SITE.tenant, 'claims@example.com')
    expect(accountClaims(account)).toEqual({
      sub: account.id,
      email: 'claims@example.com',
      email_verified: true,
      updated_at: expect.any(Number),
    })
    const updated = await updateProfile(await db(), SITE.tenant, account.id, {
      name: 'Claims Person',
      phoneNumber: '+64 21 000 000',
      address: formatAddress({ locality: 'Leafton' }),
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
    const here = await findOrCreateAccountByEmail(await db(), SITE.tenant, 'Both@Example.com')
    const there = await findOrCreateAccountByEmail(await db(), OTHER_SITE.tenant, 'both@example.com')
    expect(there.created).toBe(true)
    expect(there.account.id).not.toBe(here.account.id)
    expect(await findAccount(await db(), OTHER_SITE.tenant, here.account.id)).toBeUndefined()
    expect(await findAccount(await db(), SITE.tenant, there.account.id)).toBeUndefined()
    // Nor can one site change another's account.
    expect(await updateProfile(await db(), OTHER_SITE.tenant, here.account.id, { name: 'Intruder' })).toBeUndefined()
    expect((await findAccount(await db(), SITE.tenant, here.account.id))?.name).toBeNull()
  })
})
