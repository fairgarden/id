import { beforeAll, describe, expect, it } from 'vitest'
import type { AuthenticationResponseJSON, RegistrationResponseJSON } from '@simplewebauthn/server'
import { createAccount, deletePasskey, listPasskeys, proveEmail, type Account } from '@fairgarden/id/lib/server/accounts'
import { PostgresAdapter } from '@fairgarden/id/lib/server/adapter'
import { db } from '@fairgarden/id/lib/server/db'
import {
  authenticationOptions,
  passkeyStands,
  registrationOptions,
  verifyAuthentication,
  verifyRegistration,
} from '@fairgarden/id/lib/server/passkeys'
import { SoftwareAuthenticator } from './helpers/authenticator'
import { useDatabase } from './helpers/database'
import { interleave } from './helpers/interleave'
import { OTHER_SITE, SITE } from './helpers/site'

const ORIGIN = 'http://localhost:3010'

describe('passkeys', () => {
  useDatabase()
  let account: Account
  const device = new SoftwareAuthenticator(ORIGIN)
  /** The session they add passkeys in. */
  const by = { type: 'Session', uid: 'signed-in' } as const

  const register = async (authenticator = device) => {
    const { options } = await registrationOptions(await db(), SITE, 'register', account)
    const credential = authenticator.create(options as unknown as Record<string, unknown>)
    return verifyRegistration(await db(), SITE, 'register', account, credential as unknown as RegistrationResponseJSON, {
      userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0)',
      by,
    })
  }

  const signIn = async (authenticator = device, site = SITE) => {
    const { options } = await authenticationOptions(await db(), site, 'login')
    const assertion = authenticator.get(options as unknown as Record<string, unknown>)
    return verifyAuthentication(await db(), site, 'login', assertion as unknown as AuthenticationResponseJSON)
  }

  beforeAll(async () => {
    ;({ account } = await proveEmail(await db(), SITE.tenant, 'passkeys@example.com'))
    await new PostgresAdapter(SITE.tenant, 'Session').upsert('s', { accountId: account.id, uid: by.uid } as never, 600)
  })

  it('registers a discoverable passkey, named for the device', async () => {
    const passkey = await register()
    expect(passkey).toMatchObject({
      accountId: account.id,
      deviceType: 'multiDevice',
      backedUp: true,
      name: 'Passkey synced from Mac',
      counter: 0,
    })
    expect(await listPasskeys(await db(), SITE.tenant, account.id)).toHaveLength(1)
  })

  it('signs in with it, without being told who is signing in', async () => {
    const { passkey, userVerified } = await signIn()
    expect(passkey.accountId).toBe(account.id)
    expect(userVerified).toBe(true)
    const [stored] = await listPasskeys(await db(), SITE.tenant, account.id)
    expect(stored.counter).toBe(1)
    expect(stored.lastUsedAt).toBeInstanceOf(Date)
  })

  it('takes each challenge once', async () => {
    const { options } = await authenticationOptions(await db(), SITE, 'login')
    const assertion = device.get(options as unknown as Record<string, unknown>)
    await verifyAuthentication(await db(), SITE, 'login', assertion as unknown as AuthenticationResponseJSON)
    await expect(
      verifyAuthentication(await db(), SITE, 'login', assertion as unknown as AuthenticationResponseJSON)
    ).rejects.toMatchObject({ code: 410 })
  })

  it('refuses a passkey it does not know', async () => {
    await expect(signIn(new SoftwareAuthenticator(ORIGIN).withCredentialFrom(device, 'forged'))).rejects.toMatchObject({
      code: 404,
    })
  })

  it('refuses one made for another site', async () => {
    await expect(register(new SoftwareAuthenticator('https://evil.example'))).rejects.toMatchObject({ code: 400 })
  })

  it('tells the browser what is registered, and refuses a replayed registration', async () => {
    const { options } = await registrationOptions(await db(), SITE, 'register', account)
    const first = device.create(options as unknown as Record<string, unknown>)
    await verifyRegistration(await db(), SITE, 'register', account, first as unknown as RegistrationResponseJSON, { by })
    const again = await registrationOptions(await db(), SITE, 'register', account)
    // Browsers would refuse, given excludeCredentials; the server must too.
    expect((again.options.excludeCredentials ?? []).map((credential) => credential.id)).toContain(first.id)
    // Answering the new challenge with the old response fails verification.
    await expect(
      verifyRegistration(await db(), SITE, 'register', account, first as unknown as RegistrationResponseJSON, { by })
    ).rejects.toMatchObject({ code: 400 })
  })

  it("is no use on another tenant's site, which has neither it nor the account", async () => {
    await expect(signIn(device, OTHER_SITE)).rejects.toMatchObject({ code: 404 })
    expect(await listPasskeys(await db(), OTHER_SITE.tenant, account.id)).toEqual([])
  })

  it('adds none for someone put out of the account while they were at it', async () => {
    const guest = (await createAccount(await db(), SITE.tenant, { email: 'guest@example.com' }))!
    const { options } = await registrationOptions(await db(), SITE, 'guest', guest)
    const credential = new SoftwareAuthenticator(ORIGIN).create(options as unknown as Record<string, unknown>)
    await new PostgresAdapter(SITE.tenant, 'Interaction').upsert('setting-up', { result: { login: { accountId: guest.id } } } as never, 600)
    // The address's owner proves it just before the passkey is kept.
    const racing = interleave(await db(), 'transaction', async () => proveEmail(await db(), SITE.tenant, guest.email))
    await expect(
      verifyRegistration(racing, SITE, 'guest', guest, credential as unknown as RegistrationResponseJSON, {
        by: { type: 'Interaction', id: 'setting-up' },
      })
    ).rejects.toMatchObject({ code: 410 })
    expect(await listPasskeys(await db(), SITE.tenant, guest.id)).toHaveLength(0)
  })

  it('knows one that was taken away', async () => {
    const passkey = (await listPasskeys(await db(), SITE.tenant, account.id))[0]
    expect(await passkeyStands(await db(), SITE.tenant, passkey.id)).toBe(true)
    await deletePasskey(await db(), SITE.tenant, account.id, passkey.id)
    expect(await passkeyStands(await db(), SITE.tenant, passkey.id)).toBe(false)
  })
})
