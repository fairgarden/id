import pg from 'pg'
import { expect, type APIRequestContext, type Browser, type CDPSession, type Page } from '@playwright/test'
import type { MockMessageList } from '@fairgarden/id/lib/api/schemas'
import type { StoredAddress, VerifiedDetail } from '@fairgarden/id/lib/server/schema'
import { seal, secretId } from '@fairgarden/id/lib/server/sealing'
import { digestOf } from '@fairgarden/id/lib/server/verifications'

/** The mock service the tests sign in to; see mock-service.ts. */
export const MOCK = 'http://localhost:3111'

let count = 0
/** An address nobody else in the run has used, so tests never share a person. */
export const uniqueEmail = (label: string) =>
  `${label}-${Date.now().toString(36)}-${process.pid}-${(count += 1)}@example.com`

/** The newest email to `to` in the mock mailbox, once it has arrived: a sign-in code, or the link to verify an address. */
export const emailFor = async (request: APIRequestContext, to: string, kind: 'code' | 'verify' = 'code') => {
  const subject = kind === 'code' ? /\d{6}/ : /^Verify/
  let found: MockMessageList['items'][number] | undefined
  await expect
    .poll(async () => {
      const list = (await (await request.get('/api/v1alpha1/mockmessages')).json()) as MockMessageList
      found = list.items.find((message) => message.spec.to === to && subject.test(message.spec.subject))
      return Boolean(found)
    })
    .toBe(true)
  return {
    code: /(\d{6})/.exec(found!.spec.subject)?.[1] ?? '',
    link: /https?:\/\/\S+/.exec(found!.spec.text)![0],
  }
}

/** How many emails of any kind an address has been sent. */
export const emailsTo = async (request: APIRequestContext, to: string) => {
  const list = (await (await request.get('/api/v1alpha1/mockmessages')).json()) as MockMessageList
  return list.items.filter((message) => message.spec.to === to).length
}

/** Have a browser that has been told its language already, so it is not asked. */
export const inEnglish = async (page: Page) => {
  const context = page.context()
  if ((await context.cookies()).some(({ name }) => name === 'locale')) return
  await context.addCookies([{ name: 'locale', value: 'en', domain: 'localhost', path: '/' }])
}

/** What opens from the person in the bar. */
export const openAccount = async (page: Page) => {
  await page.getByRole('button', { name: 'Account', exact: true }).click()
  const account = page.getByRole('dialog', { name: 'Account' })
  await expect(account).toBeVisible()
  return account
}

/** Ask the mock service to sign in, and land on the id service's sign-in page. */
export const startSignIn = async (page: Page, scope = 'openid email profile') => {
  await inEnglish(page)
  await page.goto(`${MOCK}/login?scope=${encodeURIComponent(scope)}`)
}

export const expectSignInPage = async (page: Page) => {
  await expect(page.getByRole('heading', { name: 'Sign in to Mock Service' })).toBeVisible()
}

/** On the sign-in page: say who it is. */
export const giveEmail = async (page: Page, email: string) => {
  await page.getByLabel('Email Address').fill(email)
  await page.getByRole('button', { name: 'Continue' }).click()
}

/** With a code on its way: type it in. */
export const giveCode = async (page: Page, request: APIRequestContext, email: string) => {
  await expect(page.getByRole('heading', { name: 'Check your email' })).toBeVisible()
  const { code } = await emailFor(request, email)
  // The field, and not a toast that has the word in it.
  await page.getByRole('textbox', { name: 'Code' }).fill(code)
  await page.getByRole('button', { name: 'Continue' }).click()
}

/** No passkey for now. */
export const skipPasskey = async (page: Page) => {
  await expect(page.getByRole('heading', { name: 'Sign in faster next time' })).toBeVisible()
  await page.getByRole('button', { name: 'Not Now' }).click()
}

/** A new account's legal name, how to address them, and a name they prefer, if they do. */
export const introduce = async (page: Page, name: string, gender = 'I prefer not to share', preferredName?: string) => {
  await expect(page.getByRole('heading', { name: 'Welcome' })).toBeVisible()
  await page.getByLabel('Legal Name').fill(name)
  if (preferredName) await page.getByLabel('Preferred Name').fill(preferredName)
  await page.getByRole('radio', { name: gender, exact: true }).click()
  await page.getByRole('button', { name: 'Continue' }).click()
}

/** Sign up through the mock service, as far as the consent screen. The address is not proven. */
export const signUp = async (
  page: Page,
  { email, name = 'Test Person', preferredName, gender, scope }: { email: string; name?: string; preferredName?: string; gender?: string; scope?: string }
) => {
  await startSignIn(page, scope)
  await expectSignInPage(page)
  await giveEmail(page, email)
  await skipPasskey(page)
  await introduce(page, name, gender, preferredName)
  await expect(page.getByRole('heading', { name: 'Share with Mock Service?' })).toBeVisible()
}

/** Open the link asking to verify an address, in the browser signed in to its account. */
export const verifyEmail = async (page: Page, request: APIRequestContext, email: string) => {
  const { link } = await emailFor(request, email, 'verify')
  await page.goto(link)
  await expect(page.getByRole('heading', { name: 'Your email address is verified' })).toBeVisible()
}

/** Someone who already has an account with no passkey, made and proven in another browser. */
export const existingPerson = async (
  browser: Browser,
  request: APIRequestContext,
  { email, name }: { email: string; name?: string }
) => {
  const context = await browser.newContext()
  const page = await context.newPage()
  await signUp(page, { email, name })
  await page.getByRole('button', { name: 'Allow' }).click()
  await mockClaims(page)
  await verifyEmail(page, request, email)
  await context.close()
}

/** On one of the account's pages, with an address they have not proven: open what is left to do about it, beside it. */
export const openAddress = (page: Page) => page.getByRole('button', { name: 'Verify Address' }).click()

/** The account signed in on a page. */
const accountOn = async (page: Page): Promise<string> => {
  const { status } = (await (await page.request.get('/api/v1alpha1/sessions/current')).json()) as { status: { account: { name: string } } }
  return status.account.name
}

/** Have the service that keeps the membership make somebody a member with roles, by the account signed in on a page: in good standing, unless it is another. `more` is what else it says of them. */
export const giveRoles = async (page: Page, roles: string[], status?: string, more: { since?: string; [name: string]: unknown } = {}) => {
  const answer = await page.request.post(`${MOCK}/roles`, { data: { ...more, subject: await accountOn(page), roles, status } })
  expect(answer.ok()).toBe(true)
}

/** Have that service say that they started to join, which is when there is a username for them. */
export const startJoining = async (page: Page) => {
  const answer = await page.request.post(`${MOCK}/join`, { data: { subject: await accountOn(page) } })
  expect(answer.status()).toBe(200)
  return (await answer.json()) as { status: { username?: string } }
}

/**
 * Open a page as it is on a slow phone, before any script of it has come. What
 * it gives back lets them come, and is done once every form is theirs.
 */
export const early = async (page: Page, path: string) => {
  let letGo = () => {}
  const held = new Promise<void>((done) => (letGo = done))
  await page.route('**/_next/static/**', async (route) => {
    if (route.request().resourceType() === 'script') await held
    await route.continue().catch(() => undefined)
  })
  // Without what follows a `#`: to go to the same page once more would not load it.
  await page.goto(path.replace(/#.*/, ''), { waitUntil: 'commit' })
  await expect(page.getByRole('heading', { level: 1 })).toBeAttached()
  const taken = () => page.locator('main form').evaluateAll((forms) => forms.map((form) => Object.keys(form).some((key) => key.startsWith('__react'))))
  expect(await taken()).not.toContain(true)
  return async () => {
    letGo()
    await expect.poll(taken).not.toContain(false)
    await page.waitForLoadState('networkidle')
    await page.unrouteAll({ behavior: 'wait' })
  }
}

/** A consent screen checkbox, by the scope's title. */
export const scope = (page: Page, title: string) =>
  page.getByRole('checkbox', { name: new RegExp(`^${title}`) })

/** What the mock service was told about the person, once it has been. */
export const mockClaims = async (page: Page) => {
  await expect(page.locator('#signed-in')).toBeVisible()
  return JSON.parse((await page.locator('#claims').textContent())!) as Record<string, unknown>
}

/** What this browser was told is not a passkey of ours any more, across every page it opens. */
export const unknownPasskeys = async (page: Page): Promise<string[]> => {
  const told: string[] = []
  await page.exposeFunction('toldUnknown', (id: string) => told.push(id))
  await page.addInitScript(() => {
    Object.defineProperty(PublicKeyCredential, 'signalUnknownCredential', {
      configurable: true,
      value: async ({ credentialId }: { credentialId: string }) =>
        (window as unknown as { toldUnknown(id: string): void }).toldUnknown(credentialId),
    })
  })
  return told
}

/** What the database has, by a query. */
export const ask = async (query: string): Promise<Record<string, unknown>[]> => {
  const client = new pg.Client('postgres://postgres:postgres@127.0.0.1:54410/postgres?sslmode=disable')
  await client.connect()
  try {
    return (await client.query(query)).rows
  } finally {
    await client.end()
  }
}

/** Change one row, as nothing in the service itself would. */
const changeDatabase = async (query: string) => {
  const client = new pg.Client('postgres://postgres:postgres@127.0.0.1:54410/postgres?sslmode=disable')
  await client.connect()
  try {
    // Without parameters: the embedded database is one session, shared with the server.
    const { rowCount } = await client.query(query)
    expect(rowCount).toBe(1)
  } finally {
    await client.end()
  }
}

/** Let the challenge a sign-in is waiting on run out, as it does in five minutes. */
export const expireChallenge = (interaction: string) =>
  changeDatabase(
    `update id_challenges set expires_at = now() - interval '1 minute' where id = 'interaction:${interaction}:authenticate'`
  )

/** Have a person have refused a service something, as they could before it was enrolled as being no use without it. */
export const refusedBefore = (email: string, service: string, scope: string) =>
  changeDatabase(
    `update id_grant_scopes set granted = false where scope = '${scope}' and grant_id = (select g.id from id_grants g join id_accounts a on a.id = g.account_id where a.email = '${email}' and g.client_id = '${service}')`
  )

/** Have somebody go by a name from before there were rules for one. */
export const calledBefore = (email: string, name: string) =>
  changeDatabase(`update id_accounts set preferred_name = '${name}', name = '${name}' where email = '${email}'`)

/** Have one of somebody's details be checked, with nobody there to check it. `id` is the account's. */
export const checked = async (id: string, detail: VerifiedDetail, value: string | StoredAddress) => {
  // What the server here seals with: see `sealingSecrets`.
  const current = 'local development only'
  const digest = await seal({ current, retired: [], upcoming: [] }, 'verification', 'localhost', digestOf({ tenant: 'localhost', id }, detail, value)!)
  await changeDatabase(
    `insert into id_verifications (tenant, account_id, detail, method, verified_by, digest, sealed_with) values ('localhost', '${id}', '${detail}', 'letter', 'somebody', '${digest}', '${secretId(current)}')`
  )
}

/** Have one of somebody's details be locked, whatever the organization's documents say of locking that one. */
export const lockedBy = (email: string, detail: VerifiedDetail) =>
  changeDatabase(
    `insert into id_detail_locks (tenant, id, account_id, detail, locked_by) select tenant, gen_random_uuid(), id, '${detail}', 'somebody' from id_accounts where email = '${email}'`
  )

/** Have someone's passkey be of another domain, as it is in a copy of that domain's database. */
export const madeElsewhere = (email: string) =>
  changeDatabase(
    `update id_passkeys set rp_id = 'elsewhere.example' where account_id = (select id from id_accounts where email = '${email}')`
  )

/**
 * Have the API say what it does on a preview, which is at a domain these tests
 * have none of: so there are no passkeys for it until this page adds one.
 */
export const onPreview = async (page: Page) => {
  let added = false
  await page.route(/\/api\/v1alpha1\/(passkeys$|interactions\/|sessions\/)/, async (route) => {
    const response = await route.fetch()
    const body = await response.json()
    if (route.request().method() === 'POST' && body.kind === 'Passkey') added = true
    const issuer = body.spec?.issuer ?? body.status?.issuer
    if (issuer) issuer.preview = true
    if (body.kind === 'Interaction') body.status.passkeySignIn &&= added
    await route.fulfill({ response, json: body })
  })
}

interface Credential {
  credentialId: string
  isResidentCredential: boolean
  rpId?: string
  privateKey: string
  userHandle?: string
  signCount: number
}

/**
 * Chromium's virtual authenticator: a platform authenticator that says yes to
 * every prompt. Moving its credentials to another page's authenticator is how
 * a synced passkey reaches a second device.
 */
export class VirtualAuthenticator {
  private constructor(
    private readonly session: CDPSession,
    private readonly id: string
  ) {}

  static async attach(page: Page) {
    const session = await page.context().newCDPSession(page)
    await session.send('WebAuthn.enable')
    const { authenticatorId } = await session.send('WebAuthn.addVirtualAuthenticator', {
      options: {
        protocol: 'ctap2',
        transport: 'internal',
        hasResidentKey: true,
        hasUserVerification: true,
        isUserVerified: true,
        automaticPresenceSimulation: true,
      },
    })
    return new VirtualAuthenticator(session, authenticatorId)
  }

  async credentials(): Promise<Credential[]> {
    const { credentials } = await this.session.send('WebAuthn.getCredentials', { authenticatorId: this.id })
    return credentials as Credential[]
  }

  async add(credential: Credential) {
    await this.session.send('WebAuthn.addCredential', { authenticatorId: this.id, credential })
  }
}
