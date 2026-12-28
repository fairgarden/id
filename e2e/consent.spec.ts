import { expect, test } from '@playwright/test'
import { mockClaims, MOCK, refusedBefore, scope, signUp, uniqueEmail } from './fixtures'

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
