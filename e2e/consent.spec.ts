import { expect, test } from '@playwright/test'
import { giveRoles, mockClaims, MOCK, refusedBefore, scope, signUp, uniqueEmail } from './fixtures'

interface Review {
  purpose: string
  subject: string
  client: { id: string }
  scopes: string[]
}

const reviewsFor = async (request: import('@playwright/test').APIRequestContext, subject: string) =>
  (await (await request.get(`${MOCK}/training/reviews?subject=${subject}`)).json()) as Review[]

test.describe('claims another service keeps', () => {
  test('are shown before anything is shared, and not shared unless chosen', async ({ page, request }) => {
    await signUp(page, { email: uniqueEmail('training-no'), scope: 'openid training' })

    const training = scope(page, 'Training')
    await expect(training).not.toBeChecked()
    const details = page.getByText('level: gold')
    await expect(details).toBeVisible()
    await expect(page.getByText('Not shared: Scores stay with whoever taught them.')).toBeVisible()
    await expect(page.getByText('From Training')).toBeVisible()

    await page.getByRole('button', { name: 'Allow' }).click()
    const claims = await mockClaims(page)
    expect(claims).not.toHaveProperty('training')

    // Asked for a preview while deciding, and never for the real thing.
    const reviews = await reviewsFor(request, String(claims.sub))
    expect(reviews.map((review) => review.purpose)).toEqual(['Preview'])
    expect(reviews[0]).toMatchObject({ client: { id: 'mock' }, scopes: ['training'] })
  })

  test('are passed on, fresh from the service that keeps them, once chosen', async ({ page, request }) => {
    await signUp(page, { email: uniqueEmail('training-yes'), scope: 'openid training' })
    await scope(page, 'Training').check()
    await page.getByRole('button', { name: 'Allow' }).click()

    const claims = await mockClaims(page)
    expect(claims.training).toEqual({ level: 'gold', since: '2020-01-01' })
    const userinfo = JSON.parse((await page.locator('#userinfo').textContent())!)
    expect(userinfo.training).toEqual({ level: 'gold', since: '2020-01-01' })

    const purposes = (await reviewsFor(request, String(claims.sub))).map((review) => review.purpose)
    expect(purposes[0]).toBe('Preview')
    expect(purposes.slice(1).every((purpose) => purpose === 'Release')).toBe(true)
    expect(purposes.length).toBeGreaterThan(1)
  })

  test('are always shared with a service that is no use without them, which is said first, and asked again of who refused', async ({ page }) => {
    const email = uniqueEmail('gate')
    await signUp(page, { email, scope: 'openid email training' })
    await page.getByRole('button', { name: 'Allow' }).click()
    expect(await mockClaims(page)).not.toHaveProperty('training')

    const gate = `${MOCK}/login?as=gate&scope=${encodeURIComponent('openid email training')}`
    await page.goto(gate)
    await expect(page.getByRole('heading', { name: 'Share with Gate?' })).toBeVisible()
    // As the account ID is: shown, with what it says, and not to be unticked.
    await expect(scope(page, 'Training')).toBeChecked()
    await expect(scope(page, 'Training')).toBeDisabled()
    await expect(page.getByText('level: gold')).toBeVisible()
    await expect(page.getByText('Always Shared')).toHaveCount(2)
    // The way not to is not to sign in.
    await page.getByRole('button', { name: 'Cancel' }).click()
    await expect(page.locator('#error')).toHaveText('access_denied')

    await page.goto(gate)
    await scope(page, 'Email address').uncheck()
    await page.getByRole('button', { name: 'Allow' }).click()
    expect((await mockClaims(page)).training).toEqual({ level: 'gold', since: '2020-01-01' })

    // Not asked again of somebody who shared it; and of somebody who had refused, for that alone.
    await page.goto(gate)
    expect((await mockClaims(page)).training).toEqual({ level: 'gold', since: '2020-01-01' })
    await refusedBefore(email, 'gate', 'training')
    await page.goto(gate)
    await expect(page.getByRole('heading', { name: 'Share with Gate?' })).toBeVisible()
    await expect(scope(page, 'Training')).toBeChecked()
    await expect(page.getByRole('checkbox')).toHaveCount(1)
    await page.getByRole('button', { name: 'Allow' }).click()
    const claims = await mockClaims(page)
    expect(claims.training).toEqual({ level: 'gold', since: '2020-01-01' })
    expect(claims).not.toHaveProperty('email')
  })

  test('are not said to be nothing where that service does not answer, as they are shared all the same', async ({ page }) => {
    await signUp(page, { email: uniqueEmail('silent'), scope: 'openid' })
    await page.getByRole('button', { name: 'Allow' }).click()
    await mockClaims(page)
    await giveRoles(page, [], 'silent')
    await page.goto(`${MOCK}/login?scope=${encodeURIComponent('openid membership phone')}`)
    await expect(page.getByText('Members did not answer, so this page can\'t show what it has about you. That is shared all the same if you allow it.')).toBeVisible()
    // Said of the phone number alone, which is known not to be there.
    await expect(page.getByText('Nothing added yet.')).toHaveCount(1)
    await scope(page, 'Membership').check()
    await giveRoles(page, ['Compost'], 'suspended', { dues: { owed: 120 } })
    await page.getByRole('button', { name: 'Allow' }).click()
    expect((await mockClaims(page)).membership).toMatchObject({ status: 'suspended', roles: ['Compost'], dues: { owed: 120 } })
  })

  for (const as of ['mock', 'gate'] as const) {
    test(`can be asked for again where that service did not answer, with all that was selected kept, ${as === 'gate' ? 'and where they are always shared' : 'and where they are not'}`, async ({ page }) => {
      await signUp(page, { email: uniqueEmail(`silent-${as}`), scope: 'openid' })
      await page.getByRole('button', { name: 'Allow' }).click()
      await mockClaims(page)
      await giveRoles(page, [], 'silent')
      await page.goto(`${MOCK}/login?as=${as}&prompt=consent&scope=${encodeURIComponent('openid email phone training')}`)
      const again = page.getByRole('button', { name: 'Ask Training Again' })
      await expect(page.getByText('Training did not answer', { exact: false })).toBeVisible()
      await scope(page, 'Email address').uncheck()
      await scope(page, 'Phone number').check()
      await again.press('Enter')
      await expect(page.getByText('Training still does not answer. Try again in a while.')).toBeVisible()
      await expect(again).toBeFocused()
      await expect(again).toBeEnabled()

      await giveRoles(page, [])
      await again.press('Enter')
      await expect(page.getByText('level: gold')).toBeVisible()
      await expect(page.getByText('Training did not answer', { exact: false })).toHaveCount(0)
      await expect(page.getByText('Training still does not answer', { exact: false })).toHaveCount(0)
      await expect(again).toHaveCount(0)
      // The button is gone, and what it was for is where they go on from.
      await expect(scope(page, 'Training')).toBeFocused()
      await expect(scope(page, 'Email address')).not.toBeChecked()
      await expect(scope(page, 'Phone number')).toBeChecked()
      await expect(scope(page, 'Training')).toBeChecked({ checked: as === 'gate' })
      await page.getByRole('button', { name: 'Allow' }).click()
      const claims = await mockClaims(page)
      expect(claims).not.toHaveProperty('email')
      expect(claims.training).toEqual(as === 'gate' ? { level: 'gold', since: '2020-01-01' } : undefined)
    })
  }

  test('a sensitive scope ticked is shared, with what was on file', async ({ page, request }) => {
    await signUp(page, { email: uniqueEmail('phone'), scope: 'openid phone address' })
    await expect(scope(page, 'Mailing address')).not.toBeChecked()
    await scope(page, 'Phone number').check()
    await page.getByRole('button', { name: 'Allow' }).click()
    // Nothing on file yet, so there is nothing to release, only the right to.
    const claims = await mockClaims(page)
    expect(claims).not.toHaveProperty('phone_number')
    expect(claims).not.toHaveProperty('address')
  })

  test('asked again, a scope refused before can be shared after all', async ({ page, request }) => {
    const asked = 'openid email phone'
    await signUp(page, { email: uniqueEmail('again'), scope: asked })
    await expect(scope(page, 'Phone number')).not.toBeChecked()
    await page.getByRole('button', { name: 'Allow' }).click()
    await mockClaims(page)

    // The service asks again: everything it asks for, ticked as answered last time.
    await page.goto(`${MOCK}/login?scope=${encodeURIComponent(asked)}&prompt=consent`)
    await expect(page.getByRole('heading', { name: 'Share with Mock Service?' })).toBeVisible()
    await expect(scope(page, 'Email address')).toBeChecked()
    await expect(scope(page, 'Phone number')).not.toBeChecked()
    await scope(page, 'Phone number').check()
    await page.getByRole('button', { name: 'Allow' }).click()
    await mockClaims(page)

    await page.goto('/account/sharing')
    const service = page.getByRole('main').getByRole('listitem').filter({ hasText: 'Mock Service' })
    await expect(service.getByText('Phone number')).toBeVisible()
    await expect(service.getByText(/You declined/)).toHaveCount(0)
  })
})

test.describe('a membership another service keeps', () => {
  // Where it is still the day before by the clock that the service writes.
  test.use({ timezoneId: 'America/Los_Angeles' })
  const since = '2026-03-02T02:30:00.000Z'
  const again = `${MOCK}/login?scope=${encodeURIComponent('openid membership')}`
  const member = async (page: import('@playwright/test').Page, more: Record<string, unknown> = {}) => {
    await signUp(page, { email: uniqueEmail('member'), scope: 'openid' })
    await page.getByRole('button', { name: 'Allow' }).click()
    await mockClaims(page)
    await giveRoles(page, ['Tool Committee', 'Compost'], 'active', { since, ...more })
  }

  test('is said as a person would, in their language and on the day it was where they are', async ({ page }) => {
    await member(page)
    const SAID = {
      en: ['Member since March 1, 2026', 'Positions and committees: Tool Committee, Compost'],
      es: ['Miembro desde el 1 de marzo de 2026', 'Cargos y comités: Tool Committee, Compost'],
      ar: ['عضوية منذ 1 مارس 2026', 'المناصب واللجان: Tool Committee، Compost'],
    }
    for (const [language, lines] of Object.entries(SAID)) {
      await page.context().addCookies([{ name: 'locale', value: language, domain: 'localhost', path: '/' }])
      await page.goto(again)
      await expect(page.getByRole('checkbox')).toHaveCount(1)
      await expect(page.locator('html')).toHaveAttribute('dir', language === 'ar' ? 'rtl' : 'ltr')
      // Without the marks that keep each part in its own direction.
      const words = async () => (await page.getByRole('main').innerText()).replace(/[\u2066-\u2069]/g, '')
      for (const line of lines) await expect.poll(words).toContain(line)
      expect(await words()).not.toMatch(/status|since:|roles|T02:30|active/)
      await expect(page.getByText('Tool Committee', { exact: true })).toHaveAttribute('lang', '')
    }
  })

  test('has all that is said of it, where that is much, under what there is to select', async ({ page }) => {
    await member(page, { courses: Object.fromEntries(Array.from({ length: 30 }, (_, index) => [`course ${index + 1}`, 'passed'])) })
    await page.goto(again)
    const box = page.getByRole('checkbox')
    await expect(box).not.toBeChecked()
    await expect(page.getByText('And 24 more')).toBeVisible()
    await expect(page.getByText('courses: course 30: passed')).toBeHidden()

    await page.getByRole('button', { name: 'Show everything from Members' }).click()
    await expect(page.getByRole('region', { name: 'From Members' })).toBeVisible()
    await page.getByText('courses: course 30: passed').scrollIntoViewIfNeeded()
    await expect(page.getByText('courses: course 30: passed')).toBeInViewport()
    // It is to be read, and is no yes to anything.
    await expect(box).not.toBeChecked()
    await expect(box).toHaveAccessibleDescription(/Member since March 1, 2026.*And 24 more/)
    await page.getByRole('button', { name: 'Show less from Members' }).click()
    await expect(page.getByText('courses: course 30: passed')).toBeHidden()
  })
})
