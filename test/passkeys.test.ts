import { beforeAll, describe, expect, it } from 'vitest'
import type { AuthenticationResponseJSON, RegistrationResponseJSON } from '@simplewebauthn/server'
import { and, eq } from 'drizzle-orm'
import { createAccount, deletePasskey, listPasskeys, proveEmail, type Account } from '@fairgarden/id/lib/server/accounts'
import { adapterFor } from '@fairgarden/id/lib/server/adapter'
import { toApiPasskey } from '@fairgarden/id/lib/server/api-resources'
import { db } from '@fairgarden/id/lib/server/db'
import {
  anyPasskeyHere,
  authenticationOptions,
  passkeysHere,
  passkeyStands,
  registrationOptions,
  verifyAuthentication,
  verifyRegistration,
} from '@fairgarden/id/lib/server/passkeys'
import { passkeys } from '@fairgarden/id/lib/server/schema'
import { siteFor } from '@fairgarden/id/lib/server/site'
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
    await adapterFor(SITE.tenant)('Session').upsert('s', { accountId: account.id, uid: by.uid } as never, 600)
  })

  it('registers a discoverable passkey, named for the device', async () => {
    const passkey = await register()
    expect(passkey).toMatchObject({
      accountId: account.id,
      rpId: 'localhost',
      deviceType: 'multiDevice',
      backedUp: true,
      name: 'Passkey synced from Mac',
      counter: 0,
    })
    expect(await passkeysHere(await db(), SITE, account.id)).toHaveLength(1)
  })

  it('signs in with it, without being told who is signing in', async () => {
    const { passkey, userVerified } = await signIn()
    expect(passkey.accountId).toBe(account.id)
    expect(userVerified).toBe(true)
    const [stored] = await passkeysHere(await db(), SITE, account.id)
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
    expect(await passkeysHere(await db(), OTHER_SITE, account.id)).toEqual([])
  })

  it('counts only those made on the domain it is at, though the database has others', async () => {
    // Staging, with a copy of production's database.
    const staging = siteFor(SITE.tenant, { base: 'https://staging.one.test' })
    const made = (await passkeysHere(await db(), SITE, account.id)).map(({ id }) => id)
    expect(made).not.toHaveLength(0)
    expect(await passkeysHere(await db(), staging, account.id)).toEqual([])
    expect(await anyPasskeyHere(await db(), staging)).toBe(false)
    expect(await anyPasskeyHere(await db(), SITE)).toBe(true)
    // So the browser is not told it has one already, and can make one for here.
    const { options } = await registrationOptions(await db(), staging, 'staging', account)
    expect(options).toMatchObject({ rp: { id: 'staging.one.test' }, excludeCredentials: [] })
    const credential = new SoftwareAuthenticator('https://staging.one.test').create(options as unknown as Record<string, unknown>)
    const added = await verifyRegistration(await db(), staging, 'staging', account, credential as unknown as RegistrationResponseJSON, { by })
    expect(await passkeysHere(await db(), staging, account.id)).toMatchObject([{ id: added.id, rpId: 'staging.one.test' }])
    expect((await passkeysHere(await db(), SITE, account.id)).map(({ id }) => id)).toEqual(made)
    // It is a way in to the same account all the same, so its owner is shown it from either.
    const all = await listPasskeys(await db(), SITE.tenant, account.id)
    expect(all.map(({ id }) => id).sort()).toEqual([...made, added.id].sort())
    const found = all.find(({ id }) => id === added.id)!
    expect(toApiPasskey(SITE, found).status).toMatchObject({ domain: 'staging.one.test', worksHere: false })
    expect(toApiPasskey(staging, found).status).toMatchObject({ domain: 'staging.one.test', worksHere: true })
  })

  it('counts one from before its domain was kept, and keeps it once it is used', async () => {
    const [{ id }] = await passkeysHere(await db(), SITE, account.id)
    const domain = async () => (await passkeysHere(await db(), SITE, account.id)).find((passkey) => passkey.id === id)?.rpId
    await (await db()).update(passkeys).set({ rpId: null }).where(and(eq(passkeys.tenant, SITE.tenant), eq(passkeys.id, id)))
    expect(await domain()).toBeNull()
    expect((await passkeysHere(await db(), SITE, account.id)).map((passkey) => passkey.id)).toContain(id)
    // Anywhere that keeps its domain, a staging site with a copy of this included: nothing says it is not its own.
    const staging = siteFor(SITE.tenant, { base: 'https://staging.one.test' })
    expect((await passkeysHere(await db(), staging, account.id)).map((passkey) => passkey.id)).toContain(id)
    expect(await anyPasskeyHere(await db(), staging)).toBe(true)
    // Not on a preview, whose domain is newer than it.
    expect(await passkeysHere(await db(), siteFor(SITE.tenant, { base: 'https://id-git-x.vercel.app' }), account.id)).toEqual([])
    expect((await signIn()).passkey.id).toBe(id)
    expect(await domain()).toBe('localhost')
    // So the next copy staging has of this says whose it is.
    expect((await passkeysHere(await db(), staging, account.id)).map((passkey) => passkey.id)).not.toContain(id)
  })

  it('are asked for on a preview once one is made there', async () => {
    const origin = 'https://id-git-x.vercel.app'
    const preview = siteFor(SITE.tenant, { base: origin })
    expect(await passkeysHere(await db(), preview, account.id)).toEqual([])
    expect(await anyPasskeyHere(await db(), preview)).toBe(false)
    const { options } = await registrationOptions(await db(), preview, 'preview', account)
    const tester = new SoftwareAuthenticator(origin)
    const credential = tester.create(options as unknown as Record<string, unknown>)
    const added = await verifyRegistration(await db(), preview, 'preview', account, credential as unknown as RegistrationResponseJSON, { by })
    expect(await passkeysHere(await db(), preview, account.id)).toMatchObject([{ id: added.id, rpId: 'id-git-x.vercel.app' }])
    expect(await anyPasskeyHere(await db(), preview)).toBe(true)
    expect((await signIn(tester, preview)).passkey.id).toBe(added.id)
    // The next preview of the same branch keeps the database, at another domain.
    expect(await anyPasskeyHere(await db(), siteFor(SITE.tenant, { base: 'https://id-git-y.vercel.app' }))).toBe(false)
  })

  it('adds none for someone put out of the account while they were at it', async () => {
    const guest = (await createAccount(await db(), SITE.tenant, { email: 'guest@example.com' }))!
    const { options } = await registrationOptions(await db(), SITE, 'guest', guest)
    const credential = new SoftwareAuthenticator(ORIGIN).create(options as unknown as Record<string, unknown>)
    await adapterFor(SITE.tenant)('Interaction').upsert('setting-up', { result: { login: { accountId: guest.id } } } as never, 600)
    // The address's owner proves it just before the passkey is kept.
    const racing = interleave(await db(), 'transaction', async () => proveEmail(await db(), SITE.tenant, guest.email))
    await expect(
      verifyRegistration(racing, SITE, 'guest', guest, credential as unknown as RegistrationResponseJSON, {
        by: { type: 'Interaction', id: 'setting-up' },
      })
    ).rejects.toMatchObject({ code: 410 })
    expect(await passkeysHere(await db(), SITE, guest.id)).toHaveLength(0)
  })

  it('knows one that was taken away', async () => {
    const passkey = (await passkeysHere(await db(), SITE, account.id))[0]
    const stands = async () => (await db()).transaction((tx) => passkeyStands(tx, SITE.tenant, passkey.id))
    expect(await stands()).toBe(true)
    await deletePasskey(await db(), SITE.tenant, account.id, passkey.id)
    expect(await stands()).toBe(false)
  })
})
