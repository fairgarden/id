import { expect, test, type Browser, type BrowserContext, type Page } from '@playwright/test'
import { ACCOUNT_PAGES } from '@fairgarden/id/lib/pages'
import { emailFor, giveEmail, inEnglish, mockClaims, signUp, uniqueEmail } from './fixtures'

/**
 * What the pages that scripts make say where a browser runs none: what to do
 * about it, and not that something is on its way. Those that do without are in
 * `straight-in.spec.ts`, `positions.spec.ts` and `tags.spec.ts`.
 */

const NEEDS = ['This page needs JavaScript', 'JavaScript is turned off in this browser. Turn it on in the browser’s settings, then load this page again.']

/** All that can be read of a page. What is in a `noscript` is not found by its words or role. */
const read = (page: Page) => page.getByRole('main').innerText()
/** The same browser, with scripts or without. */
const same = async (browser: Browser, context: BrowserContext, javaScriptEnabled: boolean) =>
  (await browser.newContext({ storageState: await context.storageState(), javaScriptEnabled })).newPage()

const expectNeeds = async (page: Page, words = NEEDS) => {
  const said = await read(page)
  for (const one of words) expect(said, page.url()).toContain(one)
}

test('signing in says that it needs scripts, and goes on once they are on', async ({ browser }) => {
  const page = await (await browser.newContext({ javaScriptEnabled: false })).newPage()
  await inEnglish(page)
  await page.goto('/account')
  await expect(page).toHaveURL(/\/interaction\//)
  await expectNeeds(page)
  expect(await read(page)).not.toContain('Signing in')

  // In the language of whoever reads it.
  const arabic = await (await browser.newContext({ javaScriptEnabled: false })).newPage()
  await arabic.context().addCookies([{ name: 'locale', value: 'ar', domain: 'localhost', path: '/' }])
  await arabic.goto('/account')
  await expect(arabic.locator('html')).toHaveAttribute('dir', 'rtl')
  await expectNeeds(arabic, ['تحتاج هذه الصفحة إلى JavaScript', 'يرجى تفعيله من إعدادات المتصفح'])
  await arabic.context().close()

  // The same page loaded again, as it says to.
  const scripted = await same(browser, page.context(), true)
  await scripted.goto(page.url())
  await expect(scripted.getByRole('heading', { name: 'Sign in to Test Garden' })).toBeVisible()
  expect(await read(scripted)).not.toContain(NEEDS[0])
  await giveEmail(scripted, uniqueEmail('scripts-on'))
  await expect(scripted.getByRole('heading', { name: 'Sign in faster next time' })).toBeVisible()
  for (const one of [page, scripted]) await one.context().close()
})

test('the link of an email that verifies an address says so too, and is still good for it after', async ({ page, browser, request }) => {
  const email = uniqueEmail('scripts-off')
  await signUp(page, { email })
  await page.getByRole('button', { name: 'Allow' }).click()
  await mockClaims(page)
  const { link } = await emailFor(request, email, 'verify')
  const without = await same(browser, page.context(), false)
  await without.goto(link)
  await expectNeeds(without)
  expect(await read(without)).not.toContain('Verifying')
  await without.context().close()
  await page.goto(link)
  await expect(page.getByRole('heading', { name: 'Your email address is verified' })).toBeVisible()
})

test('every page of the account says so under its title, with nothing that seems to be on its way', async ({ page, browser }) => {
  await signUp(page, { email: uniqueEmail('no-scripts') })
  await page.getByRole('button', { name: 'Allow' }).click()
  await mockClaims(page)
  const without = await same(browser, page.context(), false)
  // The privacy policy too: what it says is each organization's own, and asked for by the page. And who holds which position, for whoever has their address to verify first.
  for (const path of [...ACCOUNT_PAGES, '/checks/0b0f3c5e-1111-4222-8333-444455556666', '/policy', '/positions']) {
    await without.goto(path)
    await expect(without).toHaveURL(path)
    await expect(without.getByRole('heading', { level: 1 }), path).toBeVisible()
    await expectNeeds(without)
    await expect(without.locator('main [aria-busy=true]:visible'), path).toHaveCount(0)
    await expect(without.getByRole('main').getByRole('button'), path).toHaveCount(0)
  }
  await without.context().close()
})
