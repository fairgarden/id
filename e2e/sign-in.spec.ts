import { expect, test, type Locator } from '@playwright/test'
import { LANGUAGES } from '@fairgarden/id/lib/languages'
import {
  emailFor,
  emailsTo,
  existingPerson,
  expectSignInPage,
  giveCode,
  giveEmail,
  mockClaims,
  MOCK,
  scope,
  signUp,
  skipPasskey,
  startSignIn,
  uniqueEmail,
  verifyEmail,
} from './fixtures'

test.describe('which language to go on in', () => {
  test('is asked first, in every language at once, and kept for everything after', async ({ page, context, request }) => {
    const email = uniqueEmail('spanish')
    await page.goto(`${MOCK}/login`)
    const choices = page.getByRole('listitem')
    await expect(choices).toHaveCount(LANGUAGES.length)
    await expect(choices.first()).toHaveText('I prefer to communicate in English')
    await expect(page.locator('li[lang="ar"]')).toHaveAttribute('dir', 'rtl')

    await page.locator('li[lang="es"]').getByRole('button').click()
    await expect(page).toHaveURL(/\/es\/interaction\//)
    await expect(page.locator('html')).toHaveAttribute('lang', 'es')
    expect((await context.cookies()).find(({ name }) => name === 'locale')?.value).toBe('es')

    // The rest of signing up, in Spanish: found by what each control is.
    await page.getByRole('textbox').fill(email)
    await page.locator('button[type=submit]').click()
    // The passkey step: the second button is not now.
    await expect(page.getByRole('textbox')).toHaveCount(0)
    // After a different address, and a passkey: not now.
    await page.getByRole('main').getByRole('button').nth(2).click()
    await page.locator('input[name=legalName]').fill('Ada Jardinera')
    await page.getByRole('radio').nth(1).click()
    await page.locator('button[type=submit]').click()
    await expect(page.getByRole('checkbox').first()).toBeVisible()
    await expect(page.locator('html')).toHaveAttribute('lang', 'es')
    await page.getByRole('button', { name: 'Permitir' }).click()

    expect(await mockClaims(page)).toMatchObject({ name: 'Ada Jardinera', locale: 'es', gender: 'female' })
    expect((await context.cookies()).find(({ name }) => name === 'gender')?.value).toBe('female')

    // The email to verify the address is in Spanish too, and so is where it leads.
    const list = await (await request.get('/api/v1alpha1/mockmessages')).json()
    const message = list.items.find((item: { spec: { to: string } }) => item.spec.to === email)
    expect(message.spec.html).toMatch(/<html [^>]*lang="es"/)
    expect(message.spec.text).toContain('/es/verify-email?token=')

    // Never asked again on this device.
    await page.goto(`${MOCK}/login`)
    await expect(page).toHaveURL(`${MOCK}/`)
  })

  test('is asked on a page made while building, whose title stays as one is picked', async ({ page, request }) => {
    // How long the tab has had no title, at most: a page that is made when it is
    // asked for has its title sent after it, and shown later still.
    await page.addInitScript(() => {
      const seen = { longest: 0, since: 0 }
      Object.assign(window, { untitled: seen })
      const look = () => {
        if (document.title || document.readyState === 'loading') seen.since = performance.now()
        else seen.longest = Math.max(seen.longest, performance.now() - seen.since)
        requestAnimationFrame(look)
      }
      look()
    })
    await page.goto(`${MOCK}/login`)
    const answer = await request.get(page.url())
    // Made already, though it may be over a minute old and due to be made again.
    expect(answer.headers()['x-nextjs-cache']).toMatch(/^(HIT|STALE)$/)
    expect((await answer.text()).split('</head>')[0]).toContain('<title>Test Garden Account</title>')

    await page.locator('li[lang="en"]').getByRole('button').click()
    await expectSignInPage(page)
    await page.waitForTimeout(500)
    const untitled = () => page.evaluate(() => (window as unknown as { untitled: { longest: number } }).untitled.longest)
    expect(await untitled()).toBeLessThan(100)
  })

  test('is offered in the browser’s own language before English', async ({ browser }) => {
    const context = await browser.newContext({ locale: 'zh-TW' })
    const page = await context.newPage()
    await page.goto(`${MOCK}/login`)
    const choices = page.getByRole('listitem')
    await expect(choices).toHaveCount(LANGUAGES.length)
    await expect(choices.nth(0)).toHaveAttribute('lang', 'zh-Hant')
    await expect(choices.nth(1)).toHaveAttribute('lang', 'en')
    await context.close()
  })

  test('is kept in the account of someone signed in already, who is only asked what to share', async ({ page, context }) => {
    await signUp(page, { email: uniqueEmail('session'), scope: 'openid' })
    await page.getByRole('button', { name: 'Allow' }).click()
    await mockClaims(page)

    // The browser forgets the language, not who they are.
    await context.clearCookies({ name: 'locale' })
    await page.goto(`${MOCK}/login?scope=${encodeURIComponent('openid profile')}`)
    await page.locator('li[lang="ht"]').getByRole('button').click()
    await expect(page.locator('html')).toHaveAttribute('lang', 'ht')
    await expect(page.getByRole('checkbox').first()).toBeVisible()
    await page.getByRole('button', { name: 'Bay pèmisyon' }).click()
    expect(await mockClaims(page)).toMatchObject({ locale: 'ht' })
  })

  test('can be changed from the sign-in page, by whoever picked one they cannot read', async ({ page }) => {
    await page.goto(`${MOCK}/login`)
    await page.locator('li[lang="ko"]').getByRole('button').click()
    await expect(page.locator('html')).toHaveAttribute('lang', 'ko')
    await page.getByRole('combobox').click()
    await page.getByRole('option', { name: 'English' }).click()
    await expectSignInPage(page)
    await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  })
})

test.describe('a new person', () => {
  test('starts with an address alone, and no service is told it until it is proven', async ({ page, request }) => {
    const email = uniqueEmail('signup')
    await signUp(page, { email, name: 'Ada Gardener', gender: 'Female', scope: 'openid email profile phone' })

    await expect(page.getByText(`Signed in as ${email}.`)).toBeVisible()
    await expect(scope(page, 'Your account ID')).toBeChecked()
    await expect(scope(page, 'Your account ID')).toBeDisabled()
    await expect(scope(page, 'Email address')).toBeChecked()
    await expect(page.getByText(`Not shared until you open the link we sent to ${email}.`)).toBeVisible()
    await expect(scope(page, 'Profile')).toBeChecked()
    // Sensitive, so never agreed to for them.
    await expect(scope(page, 'Phone number')).not.toBeChecked()
    await expect(page.getByText('Nothing added yet.')).toBeVisible()

    await page.getByRole('button', { name: 'Allow' }).click()
    await expect(page).toHaveURL(`${MOCK}/`)
    const claims = await mockClaims(page)
    expect(claims).toMatchObject({
      email: null,
      email_verified: false,
      name: 'Ada Gardener',
      gender: 'female',
      pronouns: 'she / her / her / herself',
      locale: 'en',
    })
    expect(claims).not.toHaveProperty('phone_number')
    // Nothing was proven, and nothing says it was.
    expect(claims).not.toHaveProperty('amr')

    // Later, from the one email they were sent. The service hears of it the next time they sign in.
    expect(await emailsTo(request, email)).toBe(1)
    await verifyEmail(page, request, email)
    await page.goto(`${MOCK}/login`)
    expect(await mockClaims(page)).toMatchObject({ email, email_verified: true, sub: claims.sub })
  })

  test('is asked how to address them, with nothing chosen for them', async ({ page }) => {
    await startSignIn(page)
    await giveEmail(page, uniqueEmail('address-me'))
    await skipPasskey(page)
    await page.getByLabel('Legal Name').fill('Ze Gardener')
    const options = page.getByRole('radio')
    await expect(options).toHaveCount(4)
    for (const option of await options.all()) await expect(option).not.toBeChecked()
    await expect(options.last()).toHaveAccessibleName('I prefer not to share')
    await page.getByRole('button', { name: 'Continue' }).click()
    await expect(page.getByText('Choose one.')).toBeVisible()
    await page.getByRole('button', { name: 'Why we ask for your gender' }).click()
    await expect(page.getByText('Many languages change their words', { exact: false })).toBeVisible()
    await page.keyboard.press('Escape')

    // Only “Other” goes on to ask for pronouns.
    const pronouns = page.getByRole('combobox', { name: /^Your Pronouns/ })
    await page.getByRole('radio', { name: 'Female', exact: true }).click()
    await expect(page.getByText('Choose one.')).toHaveCount(0)
    await expect(pronouns).toHaveCount(0)
    await page.getByRole('radio', { name: 'Other', exact: true }).click()
    // What most would pick, there to leave or to change.
    await expect(pronouns).toHaveValue('they / them / their / themself')
    // Right under the answer that asks for them, before the next.
    const top = async (locator: Locator) => (await locator.boundingBox())!.y
    expect(await top(page.getByRole('radio', { name: 'Other', exact: true }))).toBeLessThan(await top(pronouns))
    expect(await top(pronouns)).toBeLessThan(await top(options.last()))
    // A click opens the list, and the arrow keys in it leave the answer alone.
    await pronouns.click()
    await expect(page.getByRole('option')).toHaveCount(5)
    await pronouns.press('ArrowDown')
    await pronouns.press('ArrowDown')
    await pronouns.press('Enter')
    await expect(pronouns).toHaveValue(/^ze /)
    await expect(page.getByRole('radio', { name: 'Other', exact: true })).toBeChecked()
    await pronouns.fill('ze/zir')
    await page.keyboard.press('Escape')
    await page.getByRole('button', { name: 'Continue' }).click()
    await expect(page.getByText('Write four forms with “ / ” between them', { exact: false })).toBeVisible()
    // Their own, however they space it.
    await pronouns.fill('Ze/zem/zes/zemself')
    await page.keyboard.press('Escape')
    await page.getByRole('button', { name: 'Continue' }).click()
    await expect(page.getByText('ze / zem / zes / zemself')).toBeVisible()
    await page.getByRole('button', { name: 'Allow' }).click()
    expect(await mockClaims(page)).toMatchObject({ gender: 'other', pronouns: 'ze / zem / zes / zemself' })
  })

  test('may keep their gender to themselves', async ({ page, context }) => {
    await signUp(page, { email: uniqueEmail('unshared') })
    await page.getByRole('button', { name: 'Allow' }).click()
    const claims = await mockClaims(page)
    expect(claims).not.toHaveProperty('gender')
    // What English uses for someone who has not said.
    expect(claims).toMatchObject({ pronouns: 'they / them / their / themself' })
    expect((await context.cookies()).some(({ name }) => name === 'gender')).toBe(false)
    // Their answer, not a question still open.
    await page.goto('/account')
    await expect(page.getByRole('radio', { name: 'I prefer not to share' })).toBeChecked()
  })

  test('proves their address only in an account of theirs: the link alone does nothing', async ({ page, request, browser }) => {
    const email = uniqueEmail('link-elsewhere')
    await signUp(page, { email })
    const { link } = await emailFor(request, email, 'verify')

    // Opened by whoever reads that mail, who may not have made the account.
    const elsewhere = await browser.newContext()
    const other = await elsewhere.newPage()
    await other.goto(link)
    await expect(other.getByRole('heading', { name: 'Sign in to finish' })).toBeVisible()
    await elsewhere.close()

    await page.goto('/account')
    await expect(page.getByRole('button', { name: 'Verify Address' })).toBeVisible()
  })

  test('is not told a link worked when it is for another account', async ({ page, request, browser }) => {
    const email = uniqueEmail('unproven')
    const elsewhere = await browser.newContext()
    const theirs = await elsewhere.newPage()
    await signUp(theirs, { email })
    const { link } = await emailFor(request, email, 'verify')

    // Opened in a browser signed in to another, whose own address is proven.
    const proven = uniqueEmail('proven')
    await signUp(page, { email: proven })
    await page.getByRole('button', { name: 'Allow' }).click()
    await mockClaims(page)
    const { link: own } = await emailFor(request, proven, 'verify')
    await page.goto(own)
    await expect(page.getByRole('heading', { name: 'Your email address is verified' })).toBeVisible()
    await page.goto(link)
    await expect(page.getByRole('heading', { name: 'This link is for another account' })).toBeVisible()
    // Its own, opened again, has nothing left to do.
    await page.goto(own)
    await expect(page.getByRole('heading', { name: 'Your email address is verified' })).toBeVisible()

    await theirs.goto('/account')
    await expect(theirs.getByRole('heading', { name: 'Share with Mock Service?' }).or(theirs.getByRole('button', { name: 'Verify Address' }))).toBeVisible()
    await elsewhere.close()
  })

  test('cancelling tells the service no', async ({ page }) => {
    await signUp(page, { email: uniqueEmail('cancel') })
    await page.getByRole('button', { name: 'Cancel' }).click()
    await expect(page.locator('#error')).toHaveText('access_denied')
  })
})

test.describe('someone with an account and no passkey', () => {
  test('is sent a code, and known already', async ({ page, request, browser }) => {
    const email = uniqueEmail('returning')
    await existingPerson(browser, request, { email, name: 'Returning Person' })

    await startSignIn(page)
    await expectSignInPage(page)
    await giveEmail(page, email)
    await giveCode(page, request, email)
    await skipPasskey(page)
    // No name to give, and the service was already allowed.
    expect(await mockClaims(page)).toMatchObject({ email, email_verified: true, name: 'Returning Person', amr: ['otp'] })

    // Already signed in: not asked again.
    await startSignIn(page)
    await expect(page).toHaveURL(`${MOCK}/`)
  })

  test('can open the emailed link instead, in the browser that asked', async ({ page, request, browser }) => {
    const email = uniqueEmail('link')
    await existingPerson(browser, request, { email })
    await startSignIn(page)
    await giveEmail(page, email)
    await expect(page.getByRole('heading', { name: 'Check your email' })).toBeVisible()
    const { link, code } = await emailFor(request, email)

    const elsewhere = await browser.newContext()
    const other = await elsewhere.newPage()
    await other.goto(link)
    await expect(other.getByRole('heading', { name: 'Continue in your other browser' })).toBeVisible()
    await elsewhere.close()

    // Nothing was used up there.
    expect(code).toMatch(/^\d{6}$/)
    await page.goto(link)
    await skipPasskey(page)
    expect(await mockClaims(page)).toMatchObject({ email })
  })

  test('is told of a wrong code, with the tries left', async ({ page, request, browser }) => {
    const email = uniqueEmail('wrong')
    await existingPerson(browser, request, { email })
    await startSignIn(page)
    await giveEmail(page, email)
    const { code } = await emailFor(request, email)
    await page.getByLabel('Code').fill(code === '000000' ? '111111' : '000000')
    await page.getByRole('button', { name: 'Continue' }).click()
    await expect(page.getByText(/That code is not right. 4 tries left./)).toBeVisible()
  })

  test('proves their address by signing in with it, if they had not yet', async ({ page, request, browser }) => {
    const email = uniqueEmail('late-proof')
    const first = await browser.newContext()
    const before = await first.newPage()
    await signUp(before, { email, name: 'Late Proof' })
    await before.getByRole('button', { name: 'Allow' }).click()
    const { sub } = await mockClaims(before)
    await first.close()

    await startSignIn(page)
    await giveEmail(page, email)
    await giveCode(page, request, email)
    await skipPasskey(page)
    // The same account: what they told us is there, and what they shared still is.
    expect(await mockClaims(page)).toMatchObject({ sub, email, email_verified: true, name: 'Late Proof' })
  })
})
