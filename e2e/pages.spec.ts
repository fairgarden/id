import { expect, test, type Page } from '@playwright/test'
import { ACCOUNT_PAGES } from '@fairgarden/id/lib/pages'
import { emailFor, inEnglish, mockClaims, signUp, uniqueEmail } from './fixtures'

/** What holds for every page of the account, so that a new one is held to it too. */

const signedUp = async (page: Page, label: string) => {
  const email = uniqueEmail(label)
  await signUp(page, { email })
  await page.getByRole('button', { name: 'Allow' }).click()
  await mockClaims(page)
  return email
}

const sidebar = (page: Page) => page.getByRole('navigation', { name: 'Your account' })

test('no page can be framed, or says where someone came from', async ({ request }) => {
  const guarded = { 'content-security-policy': "frame-ancestors 'none'", 'x-frame-options': 'DENY', 'referrer-policy': 'no-referrer' }
  for (const page of [...ACCOUNT_PAGES, '/policy', '/login', '/sign-out', '/verify-email', '/error', '/not-a-page']) {
    for (const locale of ['', '/fr']) {
      const path = `${locale}${page}`.replace(/(.)\/$/, '$1')
      expect((await request.get(path)).headers(), path).toMatchObject(guarded)
    }
  }
  expect((await request.get('/api/v1alpha1/sessions/current')).headers()).toMatchObject(guarded)
  // A service's page may frame this, to renew a sign-in.
  expect((await request.get('/.well-known/openid-configuration')).headers()).not.toHaveProperty('x-frame-options')
  expect((await request.get('/oidc/jwks')).headers()).not.toHaveProperty('x-frame-options')
})

test('each page says which it is, for its tab and for history', async ({ page }) => {
  await inEnglish(page)
  const titles = new Map<string, string>()
  for (const path of [...ACCOUNT_PAGES, '/policy']) {
    await page.goto(path)
    titles.set(path, await page.title())
  }
  expect(titles.get('/')).toBe('Test Garden Account')
  expect(titles.get('/account/passkeys')).toBe('Passkeys · Test Garden Account')
  expect(new Set(titles.values()).size).toBe(titles.size)
})

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 800 } })

  test('the menu closes as a page is picked from it', async ({ page }) => {
    await inEnglish(page)
    await page.goto('/policy')
    const menu = page.getByRole('dialog', { name: 'Menu' })
    const open = async () => {
      await page.getByRole('button', { name: 'Menu' }).click()
      await expect(menu).toBeVisible()
    }
    await open()
    await menu.getByRole('link', { name: 'Passkeys' }).click()
    await expect(page).toHaveURL('/account/passkeys')
    await expect(menu).toHaveCount(0)

    // The page they are on already, which goes nowhere; and home, by the logo.
    await open()
    await menu.getByRole('link', { name: 'Passkeys' }).click()
    await expect(menu).toHaveCount(0)
    await open()
    await menu.getByRole('link', { name: 'Test Garden Account home' }).click()
    await expect(page).toHaveURL('/')
    await expect(menu).toHaveCount(0)
  })
})

test.describe('who is signed in', () => {
  test('is asked again after it could not be told', async ({ page }) => {
    await signedUp(page, 'unreachable')
    let down = true
    await page.route('**/sessions/current', (route) => (down ? route.abort() : route.continue()))
    await page.goto('/account')
    await expect(page.getByText('Could not reach the server.', { exact: false })).toBeVisible()
    down = false
    await sidebar(page).getByRole('link', { name: 'What you share' }).click()
    await expect(page.getByRole('main').getByRole('link', { name: 'Mock Service' })).toBeVisible()
  })

  test('is noticed to be nobody, when they signed out in another tab', async ({ page, context }) => {
    await signedUp(page, 'elsewhere')
    await page.goto('/')
    await expect(page.getByRole('main').getByRole('link', { name: 'Mock Service' })).toBeVisible()
    await context.clearCookies({ name: /^fg_id_session/ })
    await sidebar(page).getByRole('link', { name: 'What you share' }).click()
    await expect(page.getByRole('heading', { name: 'Sign in to your account' })).toBeVisible()
  })

  test('stays as it was when asking again fails, and what was typed with it', async ({ page }) => {
    const mistyped = await signedUp(page, 'mistyped-again')
    await page.goto('/account')
    await page.getByLabel('Phone Number').fill('+64 21 555 0199')
    await page.route('**/sessions/current', (route) => route.abort())
    await page.getByRole('button', { name: 'Use a Different Address' }).click()
    await page.getByLabel('Email Address').fill(uniqueEmail('right'))
    // Sent or not yet, the session is asked for again, and cannot be had.
    const asked = page.waitForRequest('**/sessions/current')
    await page.getByRole('button', { name: 'Send Me a Link' }).click()
    await asked
    await expect(page.getByLabel('Phone Number')).toHaveValue('+64 21 555 0199')
    await expect(page.getByText('Could not reach the server.', { exact: false })).toHaveCount(0)
    expect(mistyped).toBeTruthy()
  })

  test('goes by the address they put right on the first page, in the menu too', async ({ page, request }) => {
    const mistyped = await signedUp(page, 'home-mistyped')
    const email = uniqueEmail('home-right')
    await page.goto('/')
    await page.getByRole('button', { name: 'Use a Different Address' }).click()
    await page.getByLabel('Email Address').fill(email)
    // They were emailed moments ago, so it takes a while to be let.
    await expect(async () => {
      await page.getByRole('button', { name: 'Send Me a Link' }).click()
      await expect(page.getByText(`Sent to ${email}.`, { exact: true })).toBeVisible({ timeout: 2_000 })
    }).toPass({ timeout: 40_000 })
    await page.getByRole('button', { name: 'Account', exact: true }).click()
    await expect(page.getByRole('menu').getByText(email)).toBeVisible()
    await expect(page.getByRole('menu').getByText(mistyped)).toHaveCount(0)
    expect(await emailFor(request, email, 'verify')).toBeTruthy()
  })
})
