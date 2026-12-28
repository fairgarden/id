import { expect, test, type Page } from '@playwright/test'
import { emailsTo, giveCode, giveEmail, mockClaims, MOCK, scope, signUp, skipPasskey, startSignIn, uniqueEmail, verifyEmail } from './fixtures'

/** What a service that shows people to each other asks for at every sign-in. */
const EVERYTHING = 'openid email profile email_shown phone_shown'
const go = (page: Page, asked: string, prompt?: 'consent') => page.goto(`${MOCK}/login?scope=${encodeURIComponent(asked)}${prompt ? `&prompt=${prompt}` : ''}`)
/** They set out to show something, from the service. */
const setOut = async (page: Page, asked = 'openid email_shown phone_shown') => {
  await go(page, asked, 'consent')
  await expect(page.getByRole('heading', { name: 'What others in Mock Service can see' })).toBeVisible()
}
const save = (page: Page) => page.getByRole('button', { name: 'Save Choices' }).click()
const email = (page: Page) => scope(page, 'Email address others can see')
const phone = (page: Page) => scope(page, 'Phone number others can see')
const tell = async (page: Page, spec: Record<string, unknown>) =>
  expect((await page.request.patch('/api/v1alpha1/accounts/me', { data: { spec } })).status()).toBe(200)
const userinfo = async (page: Page) => JSON.parse((await page.locator('#userinfo').textContent())!) as Record<string, unknown>
const answers = async (page: Page) => (await (await page.request.get('/api/v1alpha1/grants')).json()).items[0].spec as { scopes: string[]; rejectedScopes: string[] }

/** In a service that lists both, and told nothing of either. */
const signedIn = async (page: Page, label: string) => {
  const address = uniqueEmail(label)
  await signUp(page, { email: address, scope: EVERYTHING })
  return address
}

test.describe('what a service may show others', () => {
  test('is no part of signing in: nobody is asked, and it is not taken for a no', async ({ page }) => {
    await signedIn(page, 'no-word')
    await expect(page.getByRole('checkbox')).toHaveCount(3)
    await expect(page.getByText(/others can see/)).toHaveCount(0)
    await page.getByRole('button', { name: 'Allow' }).click()
    const claims = await mockClaims(page)
    for (const claim of ['email_shown', 'phone_number_shown']) expect(claims).not.toHaveProperty(claim)
    const spec = await answers(page)
    expect([...spec.scopes, ...spec.rejectedScopes]).not.toContain('email_shown')
    expect(spec.rejectedScopes).toEqual([])

    // Nor is it what brings the page up again, or on it when the service has everything asked again.
    await go(page, EVERYTHING)
    await mockClaims(page)
    await go(page, EVERYTHING, 'consent')
    await expect(page.getByRole('heading', { name: 'Share with Mock Service?' })).toBeVisible()
    await expect(page.getByText(/others can see/)).toHaveCount(0)
  })

  test('is asked by itself when they set out to show it, adds to what they share, and holds at every sign-in after', async ({ page, request }) => {
    const address = await signedIn(page, 'sets-out')
    await page.getByRole('button', { name: 'Allow' }).click()
    await mockClaims(page)
    await verifyEmail(page, request, address)
    await tell(page, { phoneNumber: '+64 21 555 0100' })

    await setOut(page)
    await expect(page.getByText('Other people who use Mock Service will see what you select. You can change this later from Mock Service.')).toBeVisible()
    await expect(page.getByRole('checkbox')).toHaveCount(2)
    await expect(email(page)).not.toBeChecked()
    await expect(phone(page)).not.toBeChecked()
    await expect(phone(page)).toHaveAccessibleDescription(/Other people who use Mock Service will see it\..*\+64 21 555 0100/)
    await email(page).check()
    await phone(page).check()
    await save(page)
    // This request asked for no more than that.
    expect(await mockClaims(page)).toMatchObject({ email_shown: address, phone_number_shown: '+64 21 555 0100' })
    expect(await userinfo(page)).not.toHaveProperty('name')

    // Everything from before is still shared, and nobody is asked.
    await go(page, EVERYTHING)
    expect(await mockClaims(page)).toMatchObject({ email: address, name: 'Test Person', email_shown: address, phone_number_shown: '+64 21 555 0100' })

    // One withdrawn is that one alone.
    await setOut(page)
    await expect(email(page)).toBeChecked()
    await expect(phone(page)).toBeChecked()
    await phone(page).uncheck()
    await save(page)
    expect(await mockClaims(page)).not.toHaveProperty('phone_number_shown')
    await go(page, EVERYTHING)
    const claims = await mockClaims(page)
    expect(claims).toMatchObject({ email: address, name: 'Test Person', email_shown: address })
    expect(claims).not.toHaveProperty('phone_number_shown')

    // And what is given up by cancelling is only the asking.
    const before = await answers(page)
    await setOut(page)
    await email(page).uncheck()
    await page.getByRole('button', { name: 'Cancel' }).click()
    await expect(page.locator('#error')).toHaveText('access_denied')
    expect(await answers(page)).toEqual(before)
    await go(page, EVERYTHING)
    expect(await mockClaims(page)).toMatchObject({ email_shown: address })
  })

  test('can be given a number there and then, which their account keeps', async ({ page }) => {
    await signedIn(page, 'no-number')
    await page.getByRole('button', { name: 'Allow' }).click()
    await mockClaims(page)

    await setOut(page, 'openid phone_shown')
    const number = page.getByLabel('Phone Number', { exact: true })
    const wrong = page.getByText('Enter a phone number with its country code, like +1 555 010 0000.')
    await page.getByRole('button', { name: 'Add This Number' }).click()
    await expect(wrong).toHaveCount(1)
    await expect(number).toBeFocused()
    await number.fill('call me')
    await page.getByRole('button', { name: 'Add This Number' }).click()
    await expect(wrong).toHaveCount(1)
    await expect(number).toHaveValue('call me')
    // Ticked, with none to show.
    await number.fill('')
    await phone(page).check()
    await save(page)
    await expect(wrong).toHaveCount(1)
    await expect(number).toBeFocused()

    await number.fill('+64 21 555 0100')
    await page.keyboard.press('Enter')
    await expect(number).toHaveCount(0)
    await expect(phone(page)).toBeFocused()
    await expect(phone(page)).toBeChecked()
    await expect(page.getByText('+64 21 555 0100', { exact: true })).toBeVisible()
    await save(page)
    const claims = await mockClaims(page)
    expect(claims).toMatchObject({ phone_number_shown: '+64 21 555 0100' })
    expect(claims).not.toHaveProperty('phone_number')
    await page.goto('/account')
    await expect(page.getByLabel('Phone Number')).toHaveValue('+64 21 555 0100')
  })

  test('counts a number typed and not added, and goes nowhere where the box is left', async ({ page }) => {
    await signedIn(page, 'typed-number')
    await page.getByRole('button', { name: 'Allow' }).click()
    await mockClaims(page)
    await setOut(page, 'openid phone_shown')
    await page.getByLabel('Phone Number', { exact: true }).fill('+64 21 555 0100')
    await save(page)
    expect(JSON.stringify([await mockClaims(page), await userinfo(page)])).not.toContain('555 0100')
    await page.goto('/account')
    await expect(page.getByLabel('Phone Number')).toHaveValue('+64 21 555 0100')
  })

  test('waits for an address to be verified, with the way to do it there', async ({ page, request }) => {
    const address = await signedIn(page, 'unverified')
    await page.getByRole('button', { name: 'Allow' }).click()
    await mockClaims(page)
    await setOut(page, 'openid email_shown')
    await expect(page.getByText(`Not shared until you open the link we sent to ${address}.`)).toHaveCount(1)
    const sent = await emailsTo(request, address)
    await expect(async () => {
      await page.getByRole('button', { name: 'Send the Link Again' }).click()
      await expect(page.getByText(`Sent to ${address}.`, { exact: true })).toBeVisible({ timeout: 2_000 })
    }).toPass({ timeout: 40_000 })
    expect(await emailsTo(request, address)).toBe(sent + 1)
    await email(page).check()
    await save(page)
    expect(await mockClaims(page)).not.toHaveProperty('email_shown')
    // As they said, from when it is.
    await verifyEmail(page, request, address)
    await go(page, EVERYTHING)
    expect(await mockClaims(page)).toMatchObject({ email_shown: address })
  })

  test('is no yes of whoever the account passes to: he is asked for everything sensitive himself', async ({ page, browser, request }) => {
    const address = uniqueEmail('passes-on')
    // Somebody who mistyped, or meant to: they say yes to all of it.
    const asked = 'openid email profile legal_name phone address training'
    await signUp(page, { email: address, name: 'Mallory Mistype', scope: asked })
    for (const title of ['Legal name', 'Phone number', 'Mailing address', 'Training']) await scope(page, title).check()
    await page.getByRole('button', { name: 'Allow' }).click()
    await mockClaims(page)
    await tell(page, { phoneNumber: '+64 21 555 0100', mailingAddress: { country: 'NZ' } })
    await setOut(page)
    await email(page).check()
    await phone(page).check()
    await save(page)
    expect(await mockClaims(page)).toMatchObject({ phone_number_shown: '+64 21 555 0100' })

    // Whose address it is signs in, with a code.
    const his = await (await browser.newContext()).newPage()
    await startSignIn(his, `${asked} email_shown phone_shown`)
    await giveEmail(his, address)
    await giveCode(his, request, address)
    await skipPasskey(his)
    await expect(his.getByRole('heading', { name: 'Share with Mock Service?' })).toBeVisible()
    await expect(his.getByRole('checkbox')).toHaveCount(4)
    for (const title of ['Legal name', 'Phone number', 'Mailing address', 'Training']) await expect(scope(his, title)).not.toBeChecked()
    await his.getByRole('button', { name: 'Allow' }).click()
    const claims = await mockClaims(his)
    // What everybody is taken to share is, and so are the details: those are his now.
    expect(claims).toMatchObject({ email: address, name: 'Mallory Mistype' })
    for (const claim of ['legal_name', 'phone_number', 'address', 'training', 'email_shown', 'phone_number_shown']) expect(claims).not.toHaveProperty(claim)
    await setOut(his)
    await expect(email(his)).not.toBeChecked()
    await expect(phone(his)).not.toBeChecked()
    await his.context().close()
  })

  test('knows an address verified in another tab', async ({ page, request, context }) => {
    const address = await signedIn(page, 'other-tab')
    await page.getByRole('button', { name: 'Allow' }).click()
    await mockClaims(page)
    await setOut(page, 'openid email_shown')
    await email(page).check()
    const other = await context.newPage()
    await verifyEmail(other, request, address)
    await other.close()
    await page.bringToFront()
    await page.evaluate(() => window.dispatchEvent(new Event('focus')))
    await expect(page.getByText('Not shared until', { exact: false })).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Send the Link Again' })).toHaveCount(0)
    await expect(page.getByText(address, { exact: true })).toBeVisible()
    await expect(email(page)).toBeChecked()
    await save(page)
    expect(await mockClaims(page)).toMatchObject({ email_shown: address })
  })

  test('asks who it is first of somebody signed in to the service alone', async ({ page, request }) => {
    const address = await signedIn(page, 'signed-out')
    await page.getByRole('button', { name: 'Allow' }).click()
    const { sub } = await mockClaims(page)
    await verifyEmail(page, request, address)
    await page.context().clearCookies({ name: /^fg_id_session/ })

    await go(page, 'openid email_shown phone_shown', 'consent')
    await expect(page.getByRole('heading', { name: 'Sign in to Mock Service' })).toBeVisible()
    await giveEmail(page, address)
    await giveCode(page, request, address)
    await skipPasskey(page)
    await expect(page.getByRole('heading', { name: 'What others in Mock Service can see' })).toBeVisible()
    await expect(page.getByRole('checkbox')).toHaveCount(2)
    await email(page).check()
    await save(page)
    expect(await mockClaims(page)).toMatchObject({ sub, email_shown: address })
    await go(page, EVERYTHING)
    expect(await mockClaims(page)).toMatchObject({ sub, name: 'Test Person', email_shown: address })
  })
})
