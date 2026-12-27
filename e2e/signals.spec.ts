import { expect, test, type Page } from '@playwright/test'
import { giveCode, giveEmail, inEnglish, MOCK, mockClaims, scope, signUp, skipPasskey, startSignIn, uniqueEmail, verifyEmail } from './fixtures'

/**
 * What a service is told as it happens, and does not have to wait for somebody
 * to sign in to it again to hear: see `test/signals.test.ts` for all of it.
 */

const main = (page: Page) => page.getByRole('main')

/** What the service says of them once it was told: it hears of it soon after the page has its answer. */
const soon = async (page: Page, isSo: () => Promise<void>) =>
  expect(async () => {
    await page.goto(MOCK)
    await isSo()
  }).toPass({ timeout: 20_000 })

/** Ask to be signed out everywhere, in the question that comes before it. */
const signOutEverywhere = async (page: Page, stay: boolean) => {
  await page.goto('/account/passkeys')
  await main(page).getByRole('button', { name: 'Sign Out Everywhere' }).click()
  const question = page.getByRole('alertdialog', { name: 'Sign out everywhere?' })
  const choice = question.getByRole('checkbox', { name: 'Stay signed in to this account on this device' })
  // Whatever is not known to be theirs is what they came for: staying is for them to choose.
  await expect(choice).not.toBeChecked()
  if (stay) await choice.click()
  await question.getByRole('button', { name: 'Sign Out Everywhere' }).click()
}

test('a service hears of a change once it is saved', async ({ page, request }) => {
  const email = uniqueEmail('hears')
  await signUp(page, { email, name: 'Test Person', preferredName: 'Tess' })
  await page.getByRole('button', { name: 'Allow' }).click()
  expect(await mockClaims(page)).toMatchObject({ name: 'Tess', email_verified: false })

  await verifyEmail(page, request, email)
  await soon(page, async () => expect(await mockClaims(page)).toMatchObject({ email, email_verified: true }))

  await page.goto('/account')
  await page.getByLabel('Preferred Name').fill('Tessa')
  await page.getByLabel('Phone Number').fill('+64 21 555 0100')
  await page.getByRole('button', { name: 'Save Details' }).click()
  await expect(page.getByRole('region', { name: 'Notifications' }).getByText('Saved.')).toBeVisible()
  await soon(page, async () => expect(await mockClaims(page)).toMatchObject({ name: 'Tessa' }))
  // And of nothing that it was never allowed.
  expect(JSON.stringify(await mockClaims(page))).not.toContain('phone')
})

test('signing out everywhere ends every session there is, by choice but this one, and each of the services', async ({ page, browser, request, context }) => {
  test.setTimeout(120_000)
  const email = uniqueEmail('everywhere')
  await signUp(page, { email, gender: 'Other' })
  await page.getByRole('button', { name: 'Allow' }).click()
  await mockClaims(page)
  await verifyEmail(page, request, email)
  const elsewhere = await (await browser.newContext()).newPage()
  const comeIn = async () => {
    await startSignIn(elsewhere)
    await giveEmail(elsewhere, email)
    await giveCode(elsewhere, request, email)
    await skipPasskey(elsewhere)
    // What they share is as it was: they are not asked for it again.
    await mockClaims(elsewhere)
  }
  await comeIn()

  await signOutEverywhere(page, true)
  await expect(main(page).getByText('You are signed out everywhere else. Each service is told to sign you out.')).toBeVisible()
  await expect(page).toHaveURL('/account/passkeys')
  for (const there of [page, elsewhere]) await soon(there, () => expect(there.locator('#signed-out')).toBeVisible({ timeout: 100 }))
  await elsewhere.goto('/account/passkeys')
  await expect(elsewhere.getByRole('heading', { name: 'Sign in to your account' })).toBeVisible()
  await page.goto('/account/passkeys')
  await expect(main(page).getByRole('button', { name: 'Sign Out Everywhere' })).toBeVisible()
  // Still signed in here, so the service has them back without a word.
  await startSignIn(page)
  await mockClaims(page)

  await comeIn()
  const gender = async () => (await context.cookies()).find(({ name }) => name === 'gender')?.value
  expect(await gender()).toBe('other')
  await signOutEverywhere(page, false)
  await expect(page).toHaveURL('/signed-out/everywhere')
  await expect(page.getByRole('heading', { name: 'You are signed out' })).toBeVisible()
  await expect(main(page).getByText('You signed out on every device. Each service is told to sign you out.')).toBeVisible()
  await expect(main(page).getByText('If a device was lost or stolen, remove its passkey here as well.').getByRole('link', { name: 'Passkeys' })).toHaveAttribute('href', /\/account\/passkeys$/)
  expect(await gender()).toBeUndefined()
  for (const there of [page, elsewhere]) {
    await soon(there, () => expect(there.locator('#signed-out')).toBeVisible({ timeout: 100 }))
    await there.goto('/account/passkeys')
    await expect(there.getByRole('heading', { name: 'Sign in to your account' })).toBeVisible()
  }
  await elsewhere.context().close()
})

test('signing out everywhere is found from where they sign out, and a page left open elsewhere has the way back in', async ({ page, context, request }) => {
  const email = uniqueEmail('left-open')
  await signUp(page, { email, name: 'Test Person', preferredName: 'Lena' })
  await page.getByRole('button', { name: 'Allow' }).click()
  await mockClaims(page)
  await verifyEmail(page, request, email)
  // Open since before, with something typed in it, and a list whose access they could take away.
  await page.goto('/account')
  await page.getByLabel('Preferred Name').fill('Lena Typed')
  const sharing = await context.newPage()
  await sharing.goto('/account/sharing')
  await expect(main(sharing).getByRole('button', { name: 'Remove Access' })).toBeVisible()

  const other = await context.newPage()
  await other.setViewportSize({ width: 360, height: 480 })
  await other.goto('/account')
  await other.getByRole('button', { name: 'Account', exact: true }).click()
  await other.getByRole('link', { name: 'Sign Out' }).click()
  await expect(other.getByRole('heading', { name: 'Sign out?' })).toBeVisible()
  await main(other).getByRole('link', { name: 'Sign out everywhere' }).click()
  await expect(other).toHaveURL('/account/passkeys#sign-out-everywhere')
  await expect(main(other).getByRole('button', { name: 'Sign Out Everywhere' })).toBeInViewport()
  await main(other).getByRole('button', { name: 'Sign Out Everywhere' }).click()
  await other.getByRole('alertdialog').getByRole('button', { name: 'Sign Out Everywhere' }).click()
  await expect(other).toHaveURL('/signed-out/everywhere')

  const said = 'You have been signed out. Sign in again in another tab, then come back here and try again.'
  await main(sharing).getByRole('button', { name: 'Remove Access' }).click()
  await sharing.getByRole('alertdialog').getByRole('button', { name: 'Remove Access' }).click()
  await expect(main(sharing).getByRole('alert')).toContainText(said)
  await expect(main(sharing).getByRole('link', { name: 'Open another tab to sign in' })).toBeVisible()

  const save = page.getByRole('button', { name: 'Save Details' })
  await save.click()
  await expect(main(page).getByRole('alert')).toContainText(said)
  const [tab] = await Promise.all([context.waitForEvent('page'), main(page).getByRole('link', { name: 'Open another tab to sign in' }).click()])
  await giveEmail(tab, email)
  await giveCode(tab, request, email)
  await skipPasskey(tab)
  await expect(tab).toHaveURL('/account')
  // What they typed is still there, and saved by pressing again.
  await expect(page.getByLabel('Preferred Name')).toHaveValue('Lena Typed')
  await save.click()
  await expect(page.getByRole('region', { name: 'Notifications' }).getByText('Saved.')).toBeVisible()
  await expect(main(page).getByRole('alert')).toHaveCount(0)
  await tab.reload()
  await expect(tab.getByLabel('Preferred Name')).toHaveValue('Lena Typed')
})

test('whoever takes back sharing their name is told that it stays on what they did, where it does', async ({ page }) => {
  await inEnglish(page)
  await signUp(page, { email: uniqueEmail('stays') })
  await page.getByRole('button', { name: 'Allow' }).click()
  await mockClaims(page)
  const again = `${MOCK}/login?prompt=consent&scope=${encodeURIComponent('openid email profile')}`

  // A service of somebody else's: what it does with a name is not for this one to say.
  await page.goto(again)
  await expect(scope(page, 'Profile')).toBeChecked()
  await expect(main(page)).not.toContainText('your name stays')
  await page.goto('/account/sharing')
  const question = page.getByRole('alertdialog')
  await main(page).getByRole('button', { name: 'Remove Access' }).click()
  await expect(question).toContainText('It gets nothing more from your account.')
  await expect(question).not.toContainText('Your name stays')

  // One of the organization's own, which there is none of on this computer.
  await page.route(/\/api\/v1alpha1\/(grants|interactions\/[^/]+)$/, async (route) => {
    const response = await route.fetch()
    await route.fulfill({ response, body: (await response.text()).replaceAll('"ours":false', '"ours":true') })
  })
  await page.goto('/account/sharing')
  await main(page).getByRole('button', { name: 'Remove Access' }).click()
  await expect(question).toContainText('Your name stays on what you did there.')
  await page.goto(again)
  await expect(main(page)).toContainText('Even if you stop sharing this, your name stays on what you did there.')
})
