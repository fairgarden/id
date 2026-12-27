import { eq } from 'drizzle-orm'
import { describe, expect, it } from 'vitest'
import {
  accountClaims,
  addPasskey,
  changeUnverifiedEmail,
  createAccount,
  findAccount,
  findAccountByEmail,
  proveEmail,
  updateProfile,
  verifyEmail,
} from '@fairgarden/id/lib/server/accounts'
import { adapterFor, saveGrantWithin } from '@fairgarden/id/lib/server/adapter'
import { db, type Database } from '@fairgarden/id/lib/server/db'
import { siteProvider } from '@fairgarden/id/lib/server/provider'
import {
  accessTokens,
  accounts,
  addresses,
  authorizationCodes,
  grants,
  grantScopes,
  interactions,
  refreshTokens,
  sessions,
} from '@fairgarden/id/lib/server/schema'
import { passkeysHere } from '@fairgarden/id/lib/server/passkeys'
import { startEmailVerification, verificationSent } from '@fairgarden/id/lib/server/sign-in'
import { standing, type SignedInBy } from '@fairgarden/id/lib/server/standing'
import { useDatabase } from './helpers/database'
import { interleave, interleaveTransaction } from './helpers/interleave'
import { SITE } from './helpers/site'

/** A passkey on an account, as far as anything here looks at one. */
const passkeyFor = (accountId: string, id: string) => ({
  tenant: SITE.tenant,
  id,
  accountId,
  publicKey: 'key',
  deviceType: 'multiDevice' as const,
  backedUp: true,
  name: 'Phone',
})

/** Something oidc-provider keeps, by its ID. */
const keep = (model: string, id: string, payload: Record<string, unknown>) =>
  adapterFor(SITE.tenant)(model).upsert(id, payload, 600)

const signedIn = (id: string, payload: Record<string, unknown>) => keep('Session', id, { uid: `${id}-uid`, ...payload })

/** Whether it is still there. */
const stands = async (model: string, id: string) => (await adapterFor(SITE.tenant)(model).find(id)) !== undefined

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
    expect(await passkeysHere(await db(), SITE, account.id)).toHaveLength(1)
    expect(await stands('Session', 'holder-session')).toBe(true)
  })

  it('lets whoever proves it into the account, as it was, with everyone else put out', async () => {
    // A guest: details, a donation's address, a passkey, and a service they let in.
    const guest = (await createAccount(await db(), SITE.tenant, { email: 'guest@example.com', locale: 'ko' }))!
    const address = { street_address: '1 Garden Way', country: 'US' }
    await updateProfile(await db(), SITE.tenant, guest.id, {
      legalName: 'A Guest',
      gender: 'female',
      phoneNumber: '+1 555 010 0000',
      address,
      residentialAddress: address,
    })
    await addPasskey(await db(), passkeyFor(guest.id, 'guest-key'))
    await startEmailVerification(await db(), SITE, guest.id)
    const { id: accountId } = guest
    const given = { accountId, clientId: 'events', grantId: 'grant', scope: 'openid', gty: 'authorization_code' }
    await signedIn('s', { accountId })
    // What everybody is taken to share, and what they said yes and no to, another service's scope among it.
    await keep('Grant', 'grant', {
      accountId,
      clientId: 'events',
      openid: { scope: 'openid email profile offline_access legal_name email_shown phone address membership' },
      rejected: { openid: { scope: 'phone_shown residential_address tickets' } },
    })
    await keep('AuthorizationCode', 'code', {
      ...given,
      gty: undefined,
      redirectUri: 'https://events.test/auth/callback',
      codeChallenge: 'challenge',
      codeChallengeMethod: 'S256',
    })
    await keep('AccessToken', 'access', given)
    await keep('RefreshToken', 'refresh', given)
    await keep('Interaction', 'just-signed-in', { result: { login: { accountId } } })
    await keep('Interaction', 'consenting', { session: { accountId } })
    // Somebody else's, and whoever is proving it now.
    const someoneElse = (await createAccount(await db(), SITE.tenant, { email: 'someone-else@example.com' }))!
    await signedIn('other', { accountId: someoneElse.id })
    await keep('Interaction', 'proving', { prompt: { name: 'login' } })

    const { account, created, passkeysRemoved } = await proveEmail(await db(), SITE.tenant, 'Guest@example.com')
    expect({ created, passkeysRemoved }).toEqual({ created: false, passkeysRemoved: true })
    expect(account).toMatchObject({
      id: guest.id,
      emailVerified: true,
      legalName: 'A Guest',
      gender: 'female',
      locale: 'ko',
      phoneNumber: '+1 555 010 0000',
      address: { ...address, formatted: '1 Garden Way\nUS' },
      residentialAddress: { ...address, formatted: '1 Garden Way\nUS' },
    })
    expect(await passkeysHere(await db(), SITE, guest.id)).toHaveLength(0)
    expect(await stands('Session', 's')).toBe(false)
    expect(await stands('Session', 'other')).toBe(true)
    for (const table of [authorizationCodes, accessTokens, refreshTokens]) {
      expect(await (await db()).select().from(table)).toEqual([])
    }
    // One left open could be finished, or add a passkey, for an hour.
    expect((await (await db()).select().from(interactions)).map(({ id }) => id)).toEqual(['proving'])
    // What the account let a service have is still the account's.
    // Under another ID, which nothing issued before has.
    expect(await stands('Grant', 'grant')).toBe(false)
    const [renewed] = await (await db()).select().from(grants).where(eq(grants.accountId, guest.id))
    expect(renewed).toMatchObject({ clientId: 'events' })
    // But for a yes or a no about something sensitive, which was somebody else's: it is as if nobody had been asked.
    const answers = async () => (await (await db()).select().from(grantScopes).where(eq(grantScopes.grantId, renewed.id))).map(({ scope, granted }) => [scope, granted]).sort()
    expect(await answers()).toEqual([['email', true], ['offline_access', true], ['openid', true], ['profile', true]])
    expect(await verificationSent(await db(), SITE.tenant, guest.id)).toBe(false)
  })

  it('keeps nothing of whoever had it that they send as it changes hands: no yes, no detail', async () => {
    const address = 'sent-at-once@example.com'
    const { tenant } = SITE
    const mallory = (await createAccount(await db(), tenant, { email: address }))!
    await updateProfile(await db(), tenant, mallory.id, { legalName: 'Mallory Mistype' })
    await signedIn('hers', { accountId: mallory.id })
    await keep('Interaction', 'agreeing', { session: { accountId: mallory.id } })
    const another = (await createAccount(await db(), tenant, { email: 'not-hers@example.com' }))!
    await keep('Interaction', 'somebody-elses', { session: { accountId: another.id } })
    await keep('Grant', 'hers', { accountId: mallory.id, clientId: 'events', openid: { scope: 'openid email' } })
    const { provider } = await siteProvider(SITE)
    const answers = async () =>
      (await (await db()).select({ scope: grantScopes.scope }).from(grantScopes).innerJoin(grants, eq(grants.id, grantScopes.grantId)).where(eq(grants.accountId, mallory.id)))
        .map(({ scope }) => scope)
        .sort()
    /** Her yes, as she sent it, with everything it needs loaded already. */
    const yes = async (database = db()) => {
      const grant = (await provider.Grant.find('hers'))!
      grant.addOIDCScope('email_shown')
      return standing(await database, mallory, { type: 'Interaction', id: 'agreeing' }, (tx) => saveGrantWithin(tx, tenant, grant))
    }
    const detail = async (database: Database, by: SignedInBy) => standing(database, mallory, by, (tx) => updateProfile(tx, tenant, mallory.id, { legalName: 'Mallory Again' }))
    // While it is hers, all of it is kept; and nothing by a sign-in that is another account's.
    expect(await yes()).toBe('hers')
    expect(await answers()).toEqual(['email', 'email_shown', 'openid'])
    for (const by of [{ type: 'Interaction', id: 'agreeing' }, { type: 'Session', uid: 'hers-uid' }] as const) expect((await detail(await db(), by)).legalName).toBe('Mallory Again')
    await expect(detail(await db(), { type: 'Interaction', id: 'somebody-elses' })).rejects.toMatchObject({ code: 410 })

    // He proves the address just before hers is kept.
    const he = () => proveEmail(db0, tenant, address)
    const db0 = await db()
    await expect(yes(Promise.resolve(interleave(db0, 'transaction', he)))).rejects.toMatchObject({ code: 410 })
    expect(await answers()).toEqual(['email', 'openid'])
    await updateProfile(await db(), tenant, mallory.id, { legalName: 'Bob Realname' })
    for (const by of [{ type: 'Interaction', id: 'agreeing' }, { type: 'Session', uid: 'hers-uid' }] as const) await expect(detail(await db(), by)).rejects.toMatchObject({ code: 410 })
    expect((await findAccount(await db(), tenant, mallory.id))!.legalName).toBe('Bob Realname')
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
    expect(await stands('Session', 'mine')).toBe(true)
  })

  it('takes everything with it when the account goes', async () => {
    const { account } = await proveEmail(await db(), SITE.tenant, 'leaving@example.com')
    await updateProfile(await db(), SITE.tenant, account.id, { address: { country: 'US' } })
    await signedIn('leaving', { accountId: account.id })
    await keep('Grant', 'leaving', { accountId: account.id, clientId: 'events', openid: { scope: 'openid' } })
    await (await db()).delete(accounts).where(eq(accounts.id, account.id))
    for (const table of [addresses, sessions, grants]) {
      expect(await (await db()).select().from(table).where(eq(table.accountId, account.id))).toEqual([])
    }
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
    const racing = interleave(await db(), 'transaction', async () =>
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
