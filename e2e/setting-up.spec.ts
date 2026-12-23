import { expect, test, type Page } from '@playwright/test'
import { giveEmail, inEnglish, introduce, MOCK, skipPasskey } from './fixtures'

const NEW = 'http://localhost:3112'
const KEY = 'the-key-to-the-new-garden-gate'

/** The sign-in page of a site's own account pages. */
const startAtAccount = async (page: Page) => {
  await inEnglish(page)
  await page.goto('/account')
  await page.getByRole('link', { name: 'Sign In' }).click()
  await expect(page.getByRole('heading', { name: /^Sign in to / })).toBeVisible()
}

test.describe('a site nobody has opened', () => {
  test.use({ baseURL: NEW })

  // From nobody to anybody, on one server: each step is from where the last left it.
  test('is opened with its key, and to everybody else once the first member is invited', async ({ page, browser, request }) => {
    const invite = (email: string, locale?: string) => request.post(`${MOCK}/invite`, { data: { to: NEW, email, locale } })
    // There is nobody yet to have said who the members are.
    expect((await invite('early@example.com')).status()).toBe(409)

    await startAtAccount(page)
    const key = page.getByLabel('Set-Up Key')
    await key.fill('not-the-key-to-the-garden-gate')
    await giveEmail(page, 'opener@example.com')
    await expect(page.getByText('That is not the key for this site.')).toBeVisible()
    await key.fill(KEY)
    await giveEmail(page, 'opener@example.com')
    await skipPasskey(page)
    await introduce(page, 'Ada Opener')
    await expect(page).toHaveURL(/\/account/)

    // Nobody else has an account.
    const other = await (await browser.newContext()).newPage()
    await startAtAccount(other)
    await expect(other.getByText('This site is still being set up.', { exact: false })).toBeVisible()
    await giveEmail(other, 'neighbor@example.com')
    await expect(other.getByText('There is no account with that address, and new ones open once this site is set up.')).toBeVisible()
    await expect(other.getByRole('heading', { name: 'Sign in faster next time' })).toHaveCount(0)

    // But whoever opened it, whose address nobody has proven yet, where they have lost their way in: with the key, once more.
    const again = await (await browser.newContext()).newPage()
    await startAtAccount(again)
    await again.getByLabel('Set-Up Key').fill('not-the-key-to-the-garden-gate')
    await giveEmail(again, 'ada@example.com')
    await expect(again.getByText('That is not the key for this site.')).toBeVisible()
    await again.getByLabel('Set-Up Key').fill(KEY)
    await giveEmail(again, 'ada@example.com')
    await skipPasskey(again)
    await introduce(again, 'Ada Opener')
    await expect(again).toHaveURL(/\/account/)

    expect((await invite('neighbor@example.com', 'es')).status()).toBe(201)
    const { items } = await (await request.get('/api/v1alpha1/mockmessages')).json()
    const [message] = items.filter(({ spec }: { spec: { to: string } }) => spec.to === 'neighbor@example.com')
    expect(message.spec.subject).toContain('New Garden')
    expect(message.spec.text).toContain(MOCK)

    await startAtAccount(other)
    await giveEmail(other, 'neighbor@example.com')
    await skipPasskey(other)
  })
})
