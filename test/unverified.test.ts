import { and, eq } from 'drizzle-orm'
import { describe, expect, it } from 'vitest'
import {
  accountClaims,
  addPasskey,
  changeUnverifiedEmail,
  createAccount,
  findAccount,
  findAccountByEmail,
  listPasskeys,
  proveEmail,
  updateProfile,
  verifyEmail,
} from '@fairgarden/id/lib/server/accounts'
import { PostgresAdapter } from '@fairgarden/id/lib/server/adapter'
import { db } from '@fairgarden/id/lib/server/db'
import { oidc } from '@fairgarden/id/lib/server/schema'
import { startEmailVerification, verificationSent } from '@fairgarden/id/lib/server/sign-in'
import { useDatabase } from './helpers/database'
import { interleave, interleaveTransaction } from './helpers/interleave'
import { SITE } from './helpers/site'

/** A passkey on an account, as far as anything here looks at one. */
const passkeyFor = (accountId: string, id: string) => ({
  tenant: SITE.tenant,
  id,
  accountId,
  publicKey: 'key',
  deviceType: 'multiDevice',
  backedUp: true,
  name: 'Phone',
})

/** Something oidc-provider keeps, by its ID. */
const signedIn = (id: string, payload: Record<string, unknown>, type = 'Session') =>
  new PostgresAdapter(SITE.tenant, type).upsert(id, payload as never, 600)

/** The IDs of what it keeps of one kind. */
const stored = async (type: string) =>
  (
    await (await db())
      .select({ id: oidc.id })
      .from(oidc)
      .where(and(eq(oidc.tenant, SITE.tenant), eq(oidc.type, type)))
      .orderBy(oidc.id)
  ).map(({ id }) => id)

describe('an address nobody has proven', () => {
  useDatabase()

  it('makes an account, once, and no service is told it', async () => {
    const account = (await createAccount(await db(), SITE.tenant, { email: 'new@example.com', locale: 'es' }))!
    expect(account).toMatchObject({ emailVerified: false, locale: 'es' })
    expect(accountClaims(account)).toMatchObject({ email: null, email_verified: false })
    expect(await createAccount(await db(), SITE.tenant, { email: 'NEW@example.com' })).toBeUndefined()
    expect(await findAccountByEmail(await db(), SITE.tenant, 'New@Example.com')).toMatchObject({ id: account.id })
  })

  it('is proven by whoever is signed in to the account, who loses nothing', async () => {
    const account = (await createAccount(await db(), SITE.tenant, { email: 'holder@example.com' }))!
    await addPasskey(await db(), passkeyFor(account.id, 'holder-key'))
    await signedIn('holder-session', { accountId: account.id })
    const proven = await proveEmail(await db(), SITE.tenant, 'holder@example.com', { holder: account.id })
    expect(proven).toMatchObject({
      created: false,
      passkeysRemoved: false,
      account: { id: account.id, emailVerified: true },
    })
    expect(await listPasskeys(await db(), SITE.tenant, account.id)).toHaveLength(1)
    expect(await stored('Session')).toContain('holder-session')
  })

  it('lets whoever proves it into the account, as it was, with everyone else put out', async () => {
    // A guest: details, a donation's address, a passkey, and a service they let in.
    const guest = (await createAccount(await db(), SITE.tenant, { email: 'guest@example.com', locale: 'ko' }))!
    const address = { street_address: '1 Garden Way', country: 'US' }
    await updateProfile(await db(), SITE.tenant, guest.id, {
      name: 'A Guest',
      gender: 'female',
      phoneNumber: '+1 555 010 0000',
      address,
      residentialAddress: address,
    })
    await addPasskey(await db(), passkeyFor(guest.id, 'guest-key'))
    await startEmailVerification(await db(), SITE, guest.id)
    const { id: accountId } = guest
    await signedIn('s', { accountId })
    await signedIn('code', { accountId }, 'AuthorizationCode')
    await signedIn('access', { accountId }, 'AccessToken')
    await signedIn('refresh', { accountId }, 'RefreshToken')
    await signedIn('just-signed-in', { result: { login: { accountId } } }, 'Interaction')
    await signedIn('consenting', { session: { accountId } }, 'Interaction')
    await signedIn('grant', { accountId, clientId: 'events' }, 'Grant')
    // Somebody else's, and whoever is proving it now.
    await signedIn('other', { accountId: 'someone-else' })
    await signedIn('proving', { prompt: { name: 'login' } }, 'Interaction')

    const { account, created, passkeysRemoved } = await proveEmail(await db(), SITE.tenant, 'Guest@example.com')
    expect({ created, passkeysRemoved }).toEqual({ created: false, passkeysRemoved: true })
    expect(account).toMatchObject({
      id: guest.id,
      emailVerified: true,
      name: 'A Guest',
      gender: 'female',
      locale: 'ko',
      phoneNumber: '+1 555 010 0000',
      address,
      residentialAddress: address,
    })
    expect(await listPasskeys(await db(), SITE.tenant, guest.id)).toHaveLength(0)
    expect(await stored('Session')).not.toContain('s')
    expect(await stored('Session')).toContain('other')
    for (const type of ['AuthorizationCode', 'AccessToken', 'RefreshToken']) expect(await stored(type)).toEqual([])
    // One left open could be finished, or add a passkey, for an hour.
    expect(await stored('Interaction')).toEqual(['proving'])
    // What the account let a service have is still the account's.
    expect(await stored('Grant')).toEqual(['grant'])
    expect(await verificationSent(await db(), SITE.tenant, guest.id)).toBe(false)
  })

  it('says no passkey was removed where there was none', async () => {
    const before = (await createAccount(await db(), SITE.tenant, { email: 'nokey@example.com' }))!
    expect(await proveEmail(await db(), SITE.tenant, 'nokey@example.com')).toMatchObject({
      passkeysRemoved: false,
      account: { id: before.id, emailVerified: true },
    })
    // Proven now, so nobody is put out again.
    await signedIn('mine', { accountId: before.id })
    await proveEmail(await db(), SITE.tenant, 'nokey@example.com')
    expect(await stored('Session')).toContain('mine')
  })

  it('is looked for again when the account that had it changes address at that moment', async () => {
    const leaving = (await createAccount(await db(), SITE.tenant, { email: 'contested@example.com' }))!
    const racing = interleaveTransaction(await db(), 'select', (tx) =>
      changeUnverifiedEmail(tx, SITE.tenant, leaving.id, 'elsewhere@example.com')
    )
    const { account, created } = await proveEmail(racing, SITE.tenant, 'contested@example.com')
    expect(created).toBe(true)
    expect(account).toMatchObject({ email: 'contested@example.com', emailVerified: true })
    expect(account.id).not.toBe(leaving.id)
  })

  it('is never marked proven when it is another by the time it would be', async () => {
    // The link proved this address; the account is given a stranger's before that counts.
    const account = (await createAccount(await db(), SITE.tenant, { email: 'mine@example.com' }))!
    const racing = interleave(await db(), 'update', async () =>
      changeUnverifiedEmail(await db(), SITE.tenant, account.id, 'victim@example.com')
    )
    expect(await verifyEmail(racing, SITE.tenant, account.id, 'mine@example.com')).toBeUndefined()
    expect(await findAccount(await db(), SITE.tenant, account.id)).toMatchObject({
      email: 'victim@example.com',
      emailVerified: false,
    })
  })

  it('can be corrected until one is proven, and never to somebody else’s', async () => {
    const account = (await createAccount(await db(), SITE.tenant, { email: 'typo@exmaple.com' }))!
    await proveEmail(await db(), SITE.tenant, 'taken@example.com')
    expect(await changeUnverifiedEmail(await db(), SITE.tenant, account.id, 'taken@example.com')).toBeUndefined()
    expect(await changeUnverifiedEmail(await db(), SITE.tenant, account.id, 'typo@example.com')).toMatchObject({
      id: account.id,
      email: 'typo@example.com',
    })
    // The link to the old address proves nothing about the new one.
    expect(await verifyEmail(await db(), SITE.tenant, account.id, 'typo@exmaple.com')).toBeUndefined()
    expect(await verifyEmail(await db(), SITE.tenant, account.id, 'typo@example.com')).toMatchObject({ emailVerified: true })
    expect(await changeUnverifiedEmail(await db(), SITE.tenant, account.id, 'another@example.com')).toBeUndefined()
  })
})
