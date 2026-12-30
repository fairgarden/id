import { generateKeyPairSync } from 'node:crypto'
import { expect, test, type Page } from '@playwright/test'
import {
  emailsTo,
  emailFor,
  expectSignInPage,
  expireChallenge,
  giveCode,
  giveEmail,
  inEnglish,
  introduce,
  madeElsewhere,
  mockClaims,
  MOCK,
  onPreview,
  skipPasskey,
  startSignIn,
  uniqueEmail,
  unknownPasskeys,
  VirtualAuthenticator,
} from './fixtures'

/** A passkey this service does not have is offered, and refused: by autofill, or by the button if that did not try it. */
const refusedPasskey = async (page: Page) => {
  const refused = page.getByText('That passkey is not registered here. Sign in with email instead.')
  // The browser is told as it is refused, and may forget it: there is one try.
  await refused.waitFor({ timeout: 5_000 }).catch(async () => {
    await page.getByRole('button', { name: 'Sign In With a Passkey' }).click()
    await expect(refused).toBeVisible()
  })
}

test.describe('passkeys', () => {
  // Signing in with one is offered only where somebody has one.
  test.beforeAll(async ({ browser }) => {
    const context = await browser.newContext()
    const page = await context.newPage()
    await VirtualAuthenticator.attach(page)
    await startSignIn(page)
    await giveEmail(page, uniqueEmail('first'))
    // Their device made it on the way to asking who they are.
    await expect(page.getByRole('heading', { name: 'Welcome' })).toBeVisible()
    await context.close()
  })

  test('are made while signing up, then used in place of an email on another device', async ({ page, request, browser }) => {
    const authenticator = await VirtualAuthenticator.attach(page)
    const email = uniqueEmail('passkey')

    await startSignIn(page)
    await expectSignInPage(page)
    await giveEmail(page, email)
    // The device can keep one, so it is asked right away, and says yes.
    await introduce(page, 'Key Holder')
    await page.getByRole('button', { name: 'Allow' }).click()
    const { sub } = await mockClaims(page)

    const [credential] = await authenticator.credentials()
    expect(credential).toMatchObject({ isResidentCredential: true, rpId: 'localhost' })

    // A second device, which has the passkey (it syncs) but no session.
    const device = await browser.newContext()
    const second = await device.newPage()
    await (await VirtualAuthenticator.attach(second)).add(credential)
    await startSignIn(second)
    // The browser offers the passkey in the email field's autofill, and a
    // virtual authenticator takes the offer by itself; otherwise the address
    // is enough to be asked for it.
    await expect(async () => {
      if (second.url().startsWith(MOCK)) return
      await second.getByLabel('Email Address').fill(email, { timeout: 1_000 })
      await second.getByRole('button', { name: 'Continue' }).click({ timeout: 1_000 })
    }).toPass()

    // No code, no name, no consent: the passkey is proof, and the service
    // was already allowed.
    await expect(second).toHaveURL(`${MOCK}/`)
    const claims = await mockClaims(second)
    expect(claims).toMatchObject({ sub, name: 'Key Holder' })
    expect(claims.amr).toEqual(expect.arrayContaining(['pop']))
    // Only the one that asks to verify the address was ever sent.
    expect(await emailsTo(request, email)).toBe(1)
    await device.close()
  })

  test('give way to an email where the device has none', async ({ page, request, browser }) => {
    const email = uniqueEmail('other-device')
    const first = await browser.newContext()
    const phone = await first.newPage()
    await VirtualAuthenticator.attach(phone)
    await startSignIn(phone)
    await giveEmail(phone, email)
    await introduce(phone, 'On My Phone')
    await phone.getByRole('button', { name: 'Allow' }).click()
    await mockClaims(phone)
    const { link } = await emailFor(request, email, 'verify')
    await phone.goto(link)
    await expect(phone.getByRole('heading', { name: 'Your email address is verified' })).toBeVisible()

    await startSignIn(page)
    await giveEmail(page, email)
    await expect(page.getByRole('heading', { name: 'Use your passkey' })).toBeVisible()
    expect(await emailsTo(request, email)).toBe(1)
    await page.getByRole('button', { name: 'Email Me a Code Instead' }).click()
    await giveCode(page, request, email)
    // The phone's passkey is no help here, so this device is offered its own.
    await skipPasskey(page)
    expect(await mockClaims(page)).toMatchObject({ email, name: 'On My Phone' })

    // The phone's account, and its passkey, are as they were.
    await phone.goto('/account')
    await expect(phone.getByLabel('Legal Name')).toHaveValue('On My Phone')
    await first.close()
  })

  test('made on another domain are not asked for, and another is offered', async ({ page, request, browser }) => {
    const email = uniqueEmail('elsewhere')
    const first = await browser.newContext()
    const phone = await first.newPage()
    await VirtualAuthenticator.attach(phone)
    await startSignIn(phone)
    await giveEmail(phone, email)
    await introduce(phone, 'From Elsewhere')
    await phone.getByRole('button', { name: 'Allow' }).click()
    await mockClaims(phone)
    const { link } = await emailFor(request, email, 'verify')
    await phone.goto(link)
    await expect(phone.getByRole('heading', { name: 'Your email address is verified' })).toBeVisible()
    await madeElsewhere(email)

    // The account has none for here, and says so. It still shows the other,
    // which whoever it belongs to might not know of.
    await phone.goto('/')
    await expect(phone.getByText('Add a passkey.')).toBeVisible()
    await phone.goto('/account/passkeys')
    await expect(phone.getByText('No passkeys yet.')).toBeVisible()
    const elsewhere = phone.locator('section', { has: phone.getByRole('heading', { name: 'Added Elsewhere' }) })
    await expect(elsewhere.getByRole('listitem')).toHaveCount(1)
    await expect(elsewhere.getByText('elsewhere.example')).toBeVisible()

    // The address is enough for a code: nobody is asked for what cannot work.
    await startSignIn(page)
    await giveEmail(page, email)
    await giveCode(page, request, email)
    await skipPasskey(page)
    expect(await mockClaims(page)).toMatchObject({ email, name: 'From Elsewhere' })

    // And can be taken away from here.
    await elsewhere.getByRole('button', { name: 'Remove' }).click()
    await phone.getByRole('button', { name: 'Remove Passkey' }).click()
    await expect(elsewhere).toHaveCount(0)
    await expect(phone.getByText('No passkeys yet.')).toBeVisible()
    await first.close()
  })

  test('are asked for where the first was added after the page was opened', async ({ page, request, browser }) => {
    const email = uniqueEmail('since')
    const first = await browser.newContext()
    const phone = await first.newPage()
    await VirtualAuthenticator.attach(phone)
    await startSignIn(phone)
    await giveEmail(phone, email)
    await introduce(phone, 'Added Since')
    await first.close()

    // As the page was told when nobody had one.
    await page.route(/\/interactions\/[^/]+$/, async (route) => {
      if (route.request().resourceType() === 'document') return route.continue()
      const response = await route.fetch()
      const body = await response.json()
      body.status.passkeySignIn = false
      await route.fulfill({ response, json: body })
    })
    await startSignIn(page)
    await expectSignInPage(page)
    await expect(page.getByRole('button', { name: 'Sign In With a Passkey' })).toHaveCount(0)
    await giveEmail(page, email)
    await expect(page.getByRole('heading', { name: 'Use your passkey' })).toBeVisible()
    // Only the one that asks to verify the address: no code was sent.
    expect(await emailsTo(request, email)).toBe(1)
  })

  test('are not suggested on a preview, and asked for once one is added by hand', async ({ page }) => {
    let challenges = 0
    page.on('request', (sent) => {
      if (/passkeychallenges?$/.test(sent.url())) challenges += 1
    })
    const authenticator = await VirtualAuthenticator.attach(page)
    await onPreview(page)
    await startSignIn(page)
    await expectSignInPage(page)
    await expect(page.getByLabel('Email Address')).toHaveAttribute('autocomplete', 'username')
    await expect(page.getByRole('button', { name: 'Sign In With a Passkey' })).toHaveCount(0)

    // Straight on to who they are, though this device can keep one.
    await giveEmail(page, uniqueEmail('preview'))
    await introduce(page, 'On A Preview')
    await page.getByRole('button', { name: 'Allow' }).click()
    const { sub } = await mockClaims(page)
    await page.goto('/')
    await expect(page.getByRole('button', { name: 'Verify Address' })).toBeVisible()
    await expect(page.getByText('Add a passkey.')).toHaveCount(0)
    expect(challenges).toBe(0)

    // Someone testing them can still add one.
    await page.goto('/account/passkeys')
    await expect(page.getByText('A passkey you add here works only here.')).toBeVisible()
    const lost = page.getByText('If a device was lost or stolen, remove its passkey here as well.')
    await expect(lost).toHaveCount(0)
    await page.getByRole('button', { name: 'Add a Passkey' }).click()
    await expect(page.getByText('not used yet')).toBeVisible()
    // From then on signing out everywhere is not all there is to do about a phone that is gone.
    await expect(lost).toHaveCount(1)
    expect(await authenticator.credentials()).toHaveLength(1)

    // And then it is the way in: from autofill, or the button.
    await page.context().clearCookies()
    await startSignIn(page)
    await expect(async () => {
      if (page.url().startsWith(MOCK)) return
      await page.getByRole('button', { name: 'Sign In With a Passkey' }).click({ timeout: 1_000 })
    }).toPass()
    expect(await mockClaims(page)).toMatchObject({ sub, amr: expect.arrayContaining(['pop']) })
  })

  test('are no hold on an address someone never proved was theirs', async ({ page, request, browser }) => {
    const email = uniqueEmail('squatted')
    // Someone signs up with another person's address, and keeps a passkey for later.
    const elsewhere = await browser.newContext()
    const squatter = await elsewhere.newPage()
    await VirtualAuthenticator.attach(squatter)
    await startSignIn(squatter)
    await giveEmail(squatter, email)
    await introduce(squatter, 'Somebody Else')
    await squatter.getByRole('button', { name: 'Allow' }).click()
    const theirs = await mockClaims(squatter)
    expect(theirs).toMatchObject({ email: null })

    // Its owner turns up, and proves it. The account is theirs, as it stands.
    await startSignIn(page)
    await giveEmail(page, email)
    await page.getByRole('button', { name: 'Email Me a Code Instead' }).click()
    await giveCode(page, request, email)
    await expect(page.getByRole('heading', { name: 'Add a new passkey' })).toBeVisible()
    await page.getByRole('button', { name: 'Not Now' }).click()
    expect(await mockClaims(page)).toMatchObject({
      sub: theirs.sub,
      email,
      email_verified: true,
      name: 'Somebody Else',
    })

    // The other is signed out, here and at the service, and has no way back.
    expect(await (await squatter.request.get(`${MOCK}/userinfo`)).json()).toMatchObject({ status: 401 })
    await squatter.goto('/account')
    await expect(squatter.getByRole('heading', { name: 'Sign in to Test Garden' })).toBeVisible()
    await refusedPasskey(squatter)
    await startSignIn(squatter)
    await expect(squatter.getByRole('heading', { name: 'Sign in to Mock Service' })).toBeVisible()
    await elsewhere.close()
  })

  test('start again once an address is proven on another device, and nothing else does', async ({ page, request, browser }) => {
    const email = uniqueEmail('two-devices')
    // The first device: signed up with a passkey, and a service let in.
    const first = await browser.newContext()
    const phone = await first.newPage()
    const authenticator = await VirtualAuthenticator.attach(phone)
    await startSignIn(phone)
    await giveEmail(phone, email)
    await introduce(phone, 'Two Devices', 'Female')
    await phone.getByRole('button', { name: 'Allow' }).click()
    const before = await mockClaims(phone)
    expect(before).toMatchObject({ email: null, email_verified: false })

    // The second, where the email is read. Nobody is signed in there.
    const { link } = await emailFor(request, email, 'verify')
    await inEnglish(page)
    await page.goto(link)
    await expect(page.getByRole('heading', { name: 'Sign in to finish' })).toBeVisible()
    await page.getByRole('link', { name: 'Sign In' }).click()
    await giveEmail(page, email)
    await page.getByRole('button', { name: 'Email Me a Code Instead' }).click()
    await giveCode(page, request, email)
    // Why it asks for another, even after the page is loaded again.
    await expect(page.getByRole('heading', { name: 'Add a new passkey' })).toBeVisible()
    await page.reload()
    await expect(page.getByText('we removed the passkeys added before', { exact: false })).toBeVisible()
    await page.getByRole('button', { name: 'Not Now' }).click()
    await expect(page.getByLabel('Legal Name')).toHaveValue('Two Devices')
    await expect(page.getByRole('button', { name: 'Verify Address' })).toHaveCount(0)
    await page.goto(`${MOCK}/login`)
    // Straight back to the service: what it was allowed is still allowed.
    await expect(page).toHaveURL(`${MOCK}/`)
    expect(await mockClaims(page)).toMatchObject({ sub: before.sub, email, email_verified: true, name: 'Two Devices', gender: 'female' })

    // The first again: its passkey opens nothing now, so a code, and a new one.
    await startSignIn(phone)
    await refusedPasskey(phone)
    await giveEmail(phone, email)
    await giveCode(phone, request, email)
    await expect(phone.getByRole('heading', { name: 'Sign in faster next time' })).toBeVisible()
    await phone.getByRole('button', { name: 'Add a Passkey' }).click()
    expect(await mockClaims(phone)).toMatchObject({ sub: before.sub, amr: ['otp'] })
    expect(await authenticator.credentials()).not.toHaveLength(0)
    await first.close()
  })

  test('answered too late are asked for again, and still known to the browser', async ({ page, browser }) => {
    const email = uniqueEmail('too-late')
    const first = await browser.newContext()
    const phone = await first.newPage()
    const authenticator = await VirtualAuthenticator.attach(phone)
    await startSignIn(phone)
    await giveEmail(phone, email)
    await introduce(phone, 'Too Late')
    await phone.getByRole('button', { name: 'Allow' }).click()
    await mockClaims(phone)
    const [credential] = await authenticator.credentials()
    await first.close()

    // They answer once the challenge has run out: it does as the answer is on
    // its way, however the passkey was asked for.
    const told = await unknownPasskeys(page)
    await (await VirtualAuthenticator.attach(page)).add(credential)
    let late = true
    await page.route(/\/interactions\/[^/]+\/login$/, async (route) => {
      if (late) await expireChallenge(new URL(route.request().url()).pathname.split('/').at(-2)!)
      late = false
      await route.continue()
    })
    // Not the first answer whatever it is: autofill may give the passkey just as the button is pressed, which asks
    // anew. That one is then refused for a challenge that was replaced, and nobody hears of it.
    const refused = page.waitForResponse((response) => /\/interactions\/[^/]+\/login$/.test(response.url()) && response.status() === 410)
    await startSignIn(page)
    await expect(async () => {
      if (!late) return
      await page.getByRole('button', { name: 'Sign In With a Passkey' }).click({ timeout: 1_000 })
    }).toPass()
    await refused

    // The passkey is fine: the next try signs in, from autofill or the button.
    await expect(async () => {
      if (page.url().startsWith(MOCK)) return
      await page.getByRole('button', { name: 'Sign In With a Passkey' }).click({ timeout: 1_000 })
    }).toPass()
    expect(await mockClaims(page)).toMatchObject({ name: 'Too Late', amr: expect.arrayContaining(['pop']) })
    expect(told).toEqual([])
  })

  test('stay on offer in the email field for as long as the page is open', async ({ page }) => {
    await page.clock.install()
    let challenges = 0
    page.on('response', (response) => {
      if (response.url().endsWith('/passkeychallenge')) challenges += 1
    })
    await startSignIn(page)
    await expectSignInPage(page)
    // Each is good for five minutes, and replaced before it runs out.
    const wait = async (time: string) => {
      // The page has had its answer, and knows when to ask again.
      await page.waitForTimeout(500)
      await page.clock.fastForward(time)
    }
    await expect.poll(() => challenges).toBe(1)
    await wait('03:00')
    await page.waitForTimeout(500)
    expect(challenges).toBe(1)
    await wait('01:30')
    await expect.poll(() => challenges).toBe(2)
    await wait('04:30')
    await expect.poll(() => challenges).toBe(3)
  })

  test('come first in a browser that has used one', async ({ page }) => {
    const passkeyAboveEmail = async (on: Page) => {
      await expectSignInPage(on)
      const [passkey, email] = await Promise.all([
        on.getByRole('button', { name: 'Sign In With a Passkey' }).boundingBox(),
        on.getByLabel('Email Address').boundingBox(),
      ])
      return passkey!.y < email!.y
    }
    await VirtualAuthenticator.attach(page)
    await startSignIn(page)
    // A new person has none yet.
    expect(await passkeyAboveEmail(page)).toBe(false)
    await giveEmail(page, uniqueEmail('here-before'))
    await introduce(page, 'Here Before')
    await page.getByRole('button', { name: 'Allow' }).click()
    await mockClaims(page)

    // Signed out, with no authenticator to take the offer by itself.
    await page.context().clearCookies()
    const later = await page.context().newPage()
    await startSignIn(later)
    expect(await passkeyAboveEmail(later)).toBe(true)
  })

  test('nobody registered are refused, and email still works', async ({ page }) => {
    const told = await unknownPasskeys(page)
    const stranger = await VirtualAuthenticator.attach(page)
    const { privateKey } = generateKeyPairSync('ec', { namedCurve: 'P-256' })
    await stranger.add({
      credentialId: Buffer.from('never-registered').toString('base64'),
      isResidentCredential: true,
      rpId: 'localhost',
      privateKey: privateKey.export({ format: 'der', type: 'pkcs8' }).toString('base64'),
      userHandle: Buffer.from('nobody').toString('base64'),
      signCount: 0,
    })
    await startSignIn(page)
    await refusedPasskey(page)
    // This one really is unknown, so the browser can stop offering it.
    await expect.poll(() => told).toContain(Buffer.from('never-registered').toString('base64url'))

    await giveEmail(page, uniqueEmail('fallback'))
    await expect(page.getByRole('heading', { name: 'Welcome' })).toBeVisible()
  })
})
