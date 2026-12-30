import { expect, test, type Page } from '@playwright/test'
import { ACCOUNT_PAGES } from '@fairgarden/id/lib/pages'
import { giveEmail, inEnglish, introduce, MOCK, mockClaims, signUp, skipPasskey, uniqueEmail, VirtualAuthenticator } from './fixtures'

/** Straight to signing in, with no page before it that only says so; and out again, to where they came from. */

const signIn = (page: Page) => page.getByRole('heading', { name: 'Sign in to Test Garden' })
const NAME = '0b0f3c5e-1111-4222-8333-444455556666'

test('whoever has no session is sent to sign in before a page of the account is anything to look at', async ({ request }) => {
  for (const [path, page] of [...ACCOUNT_PAGES.map((one) => [one, one]), [`/checks/${NAME}`, '/checks'], [`/tags/${NAME}`, `/tags/${NAME}`], [`/tags/trays/canon-mp/for/${NAME}`, `/tags/trays/canon-mp/for/${NAME}`]]) {
    for (const locale of ['', '/fr', '/zh-Hans']) {
      const answer = await request.get(`${locale}${path}`.replace(/(.)\/$/, '$1'), { maxRedirects: 0 })
      expect(answer.status(), `${locale}${path}`).toBe(307)
      const to = new URL(answer.headers().location, 'http://localhost')
      expect([to.pathname, to.searchParams.get('page')], `${locale}${path}`).toEqual(['/auth/signin', page])
    }
  }
  // What is for everybody stays so, and what somebody is on the way through.
  for (const path of ['/policy', '/fr/policy', '/sign-out', '/signed-out', '/signed-out/everywhere', '/sign-in-ended', '/verify-email', '/error', '/login?error=expired']) {
    expect((await request.get(path, { maxRedirects: 0 })).status(), path).toBe(200)
  }
  // A form that somebody sends once they are signed out is not sent on: it answers as ever, and leads to a page, which is.
  const sent = await request.post('/tags/trays/canon-mp/count', { form: { left: '4' }, maxRedirects: 0 })
  expect([sent.status(), sent.headers().location]).toEqual([303, 'print'])
  // A page that a script asks for, or the browser ahead of time, begins nothing.
  for (const headers of [{ 'sec-fetch-mode': 'cors' }, { purpose: 'prefetch' }] as Record<string, string>[]) {
    expect((await request.get('/auth/signin?page=/account', { headers, maxRedirects: 0 })).status()).toBe(204)
  }
})

test('a session that is over is noticed by the page, which goes to sign in for itself, and is come back to', async ({ page, context }) => {
  await inEnglish(page)
  await context.addCookies([{ name: 'fg_id_session', value: 'over', domain: 'localhost', path: '/' }])
  await page.goto('/account/sharing')
  await expect(signIn(page)).toBeVisible()
  await giveEmail(page, uniqueEmail('over'))
  await skipPasskey(page)
  await introduce(page, 'Over And In')
  await expect(page).toHaveURL('/account/sharing')
  await expect(page.getByRole('heading', { name: 'What you share' })).toBeVisible()
  // Back from there is no way into a sign-in that is done with.
  await page.goto('/login')
  await expect(page).toHaveURL('/')
})

test('several tabs that open at once each come back to their own page', async ({ page, context }) => {
  await inEnglish(page)
  const other = await context.newPage()
  await Promise.all([page.goto('/account/passkeys'), other.goto('/account/decisions')])
  await expect(signIn(page)).toBeVisible()
  await expect(signIn(other)).toBeVisible()
  await giveEmail(page, uniqueEmail('tabs'))
  await skipPasskey(page)
  await introduce(page, 'Two Tabs')
  await expect(page).toHaveURL('/account/passkeys')
  // The one that is still open is of no use by now; a page opened again is there at once.
  await other.goto('/account/decisions')
  await expect(other).toHaveURL('/account/decisions')
  await expect(other.getByRole('heading', { name: 'What policy decided' })).toBeVisible()
})

test.describe('where signing in did not work', () => {
  for (const javaScriptEnabled of [true, false]) {
    test.describe(javaScriptEnabled ? 'with JavaScript' : 'without JavaScript', () => {
      test.use({ javaScriptEnabled })

      test('one page says why, and tries again for the page they were after', async ({ page }) => {
        await inEnglish(page)
        // Back from a sign-in that this browser knows nothing of, for that page, an hour and more ago.
        const state = `${(Date.now() - 2 * 60 * 60 * 1000).toString(36).padStart(8, '0')}abcdefghijkl.${Buffer.from('/account/checks').toString('base64url')}`
        await page.goto(`/auth/callback?code=x&state=${state}`)
        await expect(page).toHaveURL('/login?error=expired')
        await expect(page).toHaveTitle('You are not signed in · Test Garden Account')
        await expect(page.getByRole('heading', { name: 'You are not signed in' })).toBeVisible()
        await expect(page.getByText('Signing in took too long.')).toBeVisible()
        const again = page.getByRole('link', { name: 'Try Again' })
        await expect(again).toHaveAttribute('href', /\/auth\/signin\?page=%2Faccount%2Fchecks$/)
        await page.goto('/login?error=not_kept')
        await expect(page.getByText('Your browser did not keep the sign-in.', { exact: false })).toBeVisible()
        await page.goto('/login?error=anything')
        await expect(page.getByText('Signing in did not work.')).toBeVisible()
        await expect(page.getByRole('main')).not.toContainText('anything')
        if (!javaScriptEnabled) return
        await again.click()
        await expect(signIn(page)).toBeVisible()
      })
    })
  }

  test('a page that was open says so, and leaves it to them', async ({ page }) => {
    await signUp(page, { email: uniqueEmail('since') })
    await page.getByRole('button', { name: 'Allow' }).click()
    await mockClaims(page)
    await VirtualAuthenticator.attach(page)
    await page.goto('/')
    await expect(page.getByRole('main').getByRole('link', { name: 'Mock Service' })).toBeVisible()
    await page.route('**/sessions/current', async (route) => {
      const answer = await route.fetch()
      const session = await answer.json()
      await route.fulfill({ response: answer, json: { ...session, status: { ...session.status, authenticated: false, account: null } } })
    })
    await page.getByRole('button', { name: 'Add a Passkey' }).click()
    await expect(page.getByRole('heading', { name: 'You are not signed in' })).toBeVisible()
    await expect(page.getByText('You signed out since this page was opened.')).toBeVisible()
    await expect(page).toHaveURL('/')
    await page.unrouteAll({ behavior: 'wait' })
    await page.getByRole('main').getByRole('link', { name: 'Sign In' }).click()
    // They are signed in after all, so nothing is asked.
    await expect(page.getByRole('main').getByRole('link', { name: 'Mock Service' })).toBeVisible()
  })
})

test.describe('signing out of a service of the site', () => {
  for (const javaScriptEnabled of [true, false]) {
    test(`ends here, with the way back to it, ${javaScriptEnabled ? 'with' : 'without'} JavaScript`, async ({ page: signing, browser }) => {
      await signUp(signing, { email: uniqueEmail('leaving') })
      await signing.getByRole('button', { name: 'Allow' }).click()
      await mockClaims(signing)
      const context = await browser.newContext({ storageState: await signing.context().storageState(), javaScriptEnabled })
      const page = await context.newPage()

      await page.goto(`${MOCK}/leave`)
      await expect(page.getByRole('heading', { name: 'Sign out?' })).toBeVisible()
      await expect(page.getByText('Mock Service asked to sign you out.')).toBeVisible()
      await page.getByRole('button', { name: 'Stay Signed In' }).click()
      // Back where they were, which has them in again without a word, as each of the site's own does by itself.
      await expect(page).toHaveURL(`${MOCK}/`)
      await page.getByRole('link', { name: 'Sign in' }).click()
      await expect(page.locator('#signed-in')).toBeVisible()

      await page.goto(`${MOCK}/leave`)
      await page.getByRole('button', { name: 'Sign Out' }).click()
      await expect(page.getByRole('heading', { name: 'You are signed out' })).toBeVisible()
      await expect(page).toHaveURL(/\/signed-out\?client=mock$/)
      await expect(page.getByText('You signed out of Mock Service and this account on this device.')).toBeVisible()
      await expect(page.getByRole('link', { name: 'Sign In Again' })).toHaveAttribute('href', MOCK)
      // Nothing that an address says of its own is shown, nor led to.
      await page.goto('/signed-out?client=https://elsewhere.example')
      await expect(page.getByText('You signed out on this device.')).toBeVisible()
      await expect(page.getByRole('link', { name: 'Sign In Again' })).toHaveAttribute('href', /\/account$/)
      await context.close()
    })
  }
})
