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
import { refuseControls } from '@fairgarden/id/lib/server/api-http'
import { patchAccount, toApiAccount } from '@fairgarden/id/lib/server/api-resources'
import { db } from '@fairgarden/id/lib/server/db'
import { registrationOptions } from '@fairgarden/id/lib/server/passkeys'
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
      email_shown: 'claims@example.com',
      pronouns: THEY,
      updated_at: expect.any(Number),
    })
    const updated = await updateProfile(await db(), SITE.tenant, account.id, {
      legalName: 'Claims Person',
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

  it('goes by the name somebody prefers, everywhere, and by their legal one only where they have no other', async () => {
    const { account } = await proveEmail(await db(), SITE.tenant, 'maya@example.com')
    const patch = async (spec: Record<string, unknown>) => patchAccount(await db(), (await findAccount(await db(), SITE.tenant, account.id))!, { spec })
    const named = await patch({ legalName: ' Maya Ortiz ' })
    expect(toApiAccount(named)).toMatchObject({ spec: { legalName: 'Maya Ortiz', preferredName: null }, status: { displayName: 'Maya Ortiz' } })
    expect(accountClaims(named)).toMatchObject({ name: 'Maya Ortiz', legal_name: 'Maya Ortiz' })
    expect(accountClaims(named)).not.toHaveProperty('nickname')

    const preferring = await patch({ preferredName: 'Maya O.' })
    expect(toApiAccount(preferring)).toMatchObject({ spec: { legalName: 'Maya Ortiz', preferredName: 'Maya O.' }, status: { displayName: 'Maya O.' } })
    expect(accountClaims(preferring)).toMatchObject({ name: 'Maya O.', nickname: 'Maya O.', legal_name: 'Maya Ortiz' })
    // What the device keeps with a passkey, and shows.
    const { options } = await registrationOptions(await db(), SITE, 'names', preferring)
    expect(options.user).toMatchObject({ name: 'maya@example.com', displayName: 'Maya O.' })
    expect(JSON.stringify(options)).not.toContain('Ortiz')

    // Taken away again; and one with nothing to see in it was never one.
    expect(toApiAccount(await patch({ preferredName: null })).status.displayName).toBe('Maya Ortiz')
    expect(toApiAccount(await patch({ preferredName: ' \u200b\u3164 ' }))).toMatchObject({ spec: { preferredName: null }, status: { displayName: 'Maya Ortiz' } })
    // A legal name is what is needed of everyone, whatever they prefer: it can be another, and not none.
    for (const legalName of [null, ' ', '\u2060']) {
      await expect(patch({ legalName, preferredName: 'Maya O.' })).rejects.toMatchObject({ code: 422, details: { causes: [{ field: 'spec.legalName', message: 'Enter your legal name.' }] } })
    }
    await expect(patch({ preferredName: 'M'.repeat(201) })).rejects.toMatchObject({ code: 422, details: { causes: [{ field: 'spec.preferredName', message: 'Use 200 characters or fewer.' }] } })
    await expect(patch({ preferredName: 42 })).rejects.toMatchObject({ code: 422 })
  })

  it('leaves what the release before reads as the name somebody is shown by, and reads it only where that release wrote it', async () => {
    const { account } = await proveEmail(await db(), SITE.tenant, 'before@example.com')
    const now = async () => (await findAccount(await db(), SITE.tenant, account.id))!
    const patch = async (spec: Record<string, unknown>) => patchAccount(await db(), await now(), { spec })
    const row = async () => (await database.pool.query('select name, legal_name, preferred_name from id_accounts where id = $1', [account.id])).rows[0]
    // Made by the release before, while both ran: its one name was the only one there was.
    await database.pool.query(`update id_accounts set name = 'Maya Ortiz' where id = $1`, [account.id])
    expect(toApiAccount(await now())).toMatchObject({ spec: { legalName: 'Maya Ortiz', preferredName: null }, status: { displayName: 'Maya Ortiz' } })
    expect(isSetUp(await now())).toBe(true)
    // Any save puts all three right, whatever it was for.
    await updateProfile(await db(), SITE.tenant, account.id, { locale: 'es' })
    expect(await row()).toEqual({ name: 'Maya Ortiz', legal_name: 'Maya Ortiz', preferred_name: null })
    await patch({ preferredName: 'Maya O.' })
    expect(await row()).toEqual({ name: 'Maya O.', legal_name: 'Maya Ortiz', preferred_name: 'Maya O.' })
    await patch({ legalName: 'Maya Reyes' })
    expect((await row()).name).toBe('Maya O.')
    await patch({ preferredName: null })
    expect(await row()).toEqual({ name: 'Maya Reyes', legal_name: 'Maya Reyes', preferred_name: null })
  })

  it('takes a name the release before changed since, in the place of the one it knew, and puts all three right at the next save', async () => {
    const { account } = await proveEmail(await db(), SITE.tenant, 'changed-before@example.com')
    const now = async () => (await findAccount(await db(), SITE.tenant, account.id))!
    const [ann, both, prefers] = [['Ann Gardener', 'Ann Gardener', null], ['Maya O.', 'Maya Ortiz', 'Maya O.'], ['Maya O.', null, 'Maya O.']]
    const cases = [
      // Nothing changed there: what the two come to, or a legal name alone from there.
      { row: ann, spec: ['Ann Gardener', null] },
      { row: both, spec: ['Maya Ortiz', 'Maya O.'] },
      { row: prefers, spec: [null, 'Maya O.'] },
      { row: ['Ben Gardener', null, null], spec: ['Ben Gardener', null] },
      { row: [null, null, null], spec: [null, null] },
      // Changed there: it was their only name, or the one they were shown by.
      { row: ['Ann G.', 'Ann Gardener', null], spec: ['Ann G.', null] },
      { row: ['Maya R.', 'Maya Ortiz', 'Maya O.'], spec: ['Maya Ortiz', 'Maya R.'] },
      { row: ['Maya R.', null, 'Maya O.'], spec: [null, 'Maya R.'] },
      // Taken away there, which says nothing: the legal name does not take its place.
      { row: [null, 'Ann Gardener', null], spec: ['Ann Gardener', null] },
      { row: [' ', 'Maya Ortiz', 'Maya O.'], spec: ['Maya Ortiz', 'Maya O.'] },
    ]
    for (const { row, spec: [legalName, preferredName] } of cases) {
      const which = JSON.stringify(row)
      await database.pool.query('update id_accounts set name = $2, legal_name = $3, preferred_name = $4 where id = $1', [account.id, ...row])
      const shown = preferredName ?? legalName
      expect(toApiAccount(await now()), which).toMatchObject({ spec: { legalName, preferredName }, status: { displayName: shown } })
      expect(accountClaims(await now()).name ?? null, which).toBe(shown)
      await patchAccount(await db(), await now(), { spec: { phoneNumber: '+1 555 010 0000' } })
      const kept = (await database.pool.query('select name, legal_name, preferred_name from id_accounts where id = $1', [account.id])).rows[0]
      expect(kept, which).toEqual({ name: shown, legal_name: legalName, preferred_name: preferredName })
    }
  })

  it('looks at a preferred name when it changes, and at no other: what is there stays, and a legal name is theirs', async () => {
    const { account } = await proveEmail(await db(), SITE.tenant, 'looked-at@example.com')
    const patch = async (spec: Record<string, unknown>) => patchAccount(await db(), (await findAccount(await db(), SITE.tenant, account.id))!, { spec })
    const refused = (message: string | RegExp) => ({ code: 422, details: { causes: [{ field: 'spec.preferredName', message: expect.stringMatching(message) }] } })
    await patch({ legalName: 'M' })
    await expect(patch({ preferredName: 'M. O.' })).rejects.toMatchObject(refused(/^Write at least one name in full/))
    await expect(patch({ preferredName: 'T.J.' })).rejects.toMatchObject(refused(/without dots, like “TJ”/))
    await expect(patch({ preferredName: 'maya@home' })).rejects.toMatchObject(refused(/in letters/))
    // Nobody to ask, so it is taken.
    expect(toApiAccount(await patch({ preferredName: 'MO' })).status.displayName).toBe('MO')
    // From before there were rules.
    await database.pool.query(`update id_accounts set preferred_name = 'M.O.', name = 'M.O.' where id = $1`, [account.id])
    expect(toApiAccount(await patch({ preferredName: 'M.O.', locale: 'fr' })).spec).toMatchObject({ preferredName: 'M.O.', locale: 'fr' })
    await patch({ legalName: 'Maya Ortiz', preferredName: 'Maya O.' })
    await expect(patch({ preferredName: 'Maya  Ortiz' })).rejects.toMatchObject(refused(/your legal name/))
    // The same words in another order are a name like any other, and stay one whatever becomes of the legal name.
    expect(toApiAccount(await patch({ preferredName: 'Ortiz Maya' })).spec).toMatchObject({ legalName: 'Maya Ortiz', preferredName: 'Ortiz Maya' })
    await patch({ preferredName: 'Maya O.' })
    expect(toApiAccount(await patch({ legalName: 'O. Maya' })).spec).toMatchObject({ legalName: 'O. Maya', preferredName: 'Maya O.' })
    // It is the legal one that becomes the very same: there is one name then.
    expect(toApiAccount(await patch({ legalName: 'Maya O.' })).spec).toMatchObject({ legalName: 'Maya O.', preferredName: null })
  })

  it('refuses what an account has none of, by name, and text with a hidden character', async () => {
    const { account } = await proveEmail(await db(), SITE.tenant, 'unknown@example.com')
    await expect(patchAccount(await db(), account, { spec: { displayName: 'New Name', nickname: 'N' } })).rejects.toMatchObject({
      code: 422,
      details: { causes: [{ field: 'spec.displayName', message: expect.stringMatching(/spec\.legalName and spec\.preferredName/) }, { field: 'spec.nickname' }] },
    })
    expect((await findAccount(await db(), SITE.tenant, account.id))!.legalName).toBeNull()
    expect(() => refuseControls({ spec: { legalName: 'Maya\u0000Ortiz' } })).toThrow(expect.objectContaining({ code: 422, details: { causes: [expect.objectContaining({ field: 'spec.legalName' })] } }))
    for (const text of ['Maya\nOrtiz', 'Maya\tOrtiz', 'Maya\u007f', 'Maya\u0085']) expect(() => refuseControls({ spec: { legalName: text } }), JSON.stringify(text)).toThrow()
    expect(() => refuseControls({ ['a\u0000b']: 1 })).toThrow()
    // Which has lines.
    expect(() => refuseControls({ spec: { mailingAddress: { streetAddress: '1 Garden Way\nFlat 2' } }, list: ['مايا', null, 3] })).not.toThrow()
    expect(() => refuseControls({ streetAddress: 'a\u0000b' })).toThrow()
    // Why something was turned down can take two lines too; what somebody says in one keeps to one.
    expect(() => refuseControls({ spec: { reason: 'The letter came back.\r\nNobody was in.' } })).not.toThrow()
    expect(() => refuseControls({ spec: { otherMethod: 'By telephone.\nTwice.' } })).toThrow()
  })

  it("keeps each tenant's people apart: one address, two accounts, neither found on the other site", async () => {
    const here = await proveEmail(await db(), SITE.tenant, 'Both@Example.com')
    const there = await proveEmail(await db(), OTHER_SITE.tenant, 'both@example.com')
    expect(there.created).toBe(true)
    expect(there.account.id).not.toBe(here.account.id)
    expect(await findAccount(await db(), OTHER_SITE.tenant, here.account.id)).toBeUndefined()
    expect(await findAccount(await db(), SITE.tenant, there.account.id)).toBeUndefined()
    // Nor can one site change another's account.
    expect(await updateProfile(await db(), OTHER_SITE.tenant, here.account.id, { legalName: 'Intruder' })).toBeUndefined()
    expect((await findAccount(await db(), SITE.tenant, here.account.id))?.legalName).toBeNull()
  })

  it('releases how to address someone: one of three genders, and the pronouns that go with it', async () => {
    const { account } = await proveEmail(await db(), SITE.tenant, 'gender@example.com', { locale: 'zh-Hant' })
    expect(isSetUp(account)).toBe(false)
    // Their gender is theirs to keep: a name is all that is needed.
    const named = await updateProfile(await db(), SITE.tenant, account.id, { legalName: 'Someone' })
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
    await save({ legalName: 'Still Here' })
    expect(await kept()).toEqual({ address: null, residential_address: null })
  })
})
