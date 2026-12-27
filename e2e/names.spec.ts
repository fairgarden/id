import { expect, test, type Page } from '@playwright/test'
import { calledBefore, checked, giveEmail, mockClaims, MOCK, scope, signUp, skipPasskey, startSignIn, uniqueEmail } from './fixtures'

const allow = (page: Page) => page.getByRole('button', { name: 'Allow' }).click()
const preferred = (page: Page) => page.getByLabel('Preferred Name')

/** Everything the mock service was told, at every way it is told. */
const everything = async (page: Page) => {
  const claims = await mockClaims(page)
  return { claims, told: JSON.stringify([claims, await page.locator('#userinfo').textContent(), await (await page.request.get(`${MOCK}/userinfo`)).json()]) }
}

/** Sign in to the service again, as whoever is signed in here. */
const again = async (page: Page, asked: string, prompt?: 'consent') =>
  page.goto(`${MOCK}/login?scope=${encodeURIComponent(asked)}${prompt ? `&prompt=${prompt}` : ''}`)

/** Say more about themselves, as their account page would. */
const tell = async (page: Page, spec: Record<string, unknown>) =>
  expect((await page.request.patch('/api/v1alpha1/accounts/me', { data: { spec } })).status()).toBe(200)

test.describe('a legal name, and a preferred one', () => {
  test('are asked for apart, and a service is told the preferred one alone', async ({ page }) => {
    await signUp(page, { email: uniqueEmail('prefers-name'), name: 'Maya Ortiz', preferredName: 'Maya O.' })
    await expect(page.getByText('Your legal name is not shared.')).toBeVisible()
    await expect(page.getByText('Maya O.', { exact: true })).toBeVisible()
    await expect(preferred(page)).toHaveCount(0)
    expect(await page.locator('main').innerText()).not.toContain('Ortiz')
    await allow(page)
    const { claims, told } = await everything(page)
    expect(claims).toMatchObject({ name: 'Maya O.', nickname: 'Maya O.' })
    expect(claims).not.toHaveProperty('legal_name')
    expect(told).not.toContain('Ortiz')
  })

  test('need only the legal one, which is then what a service is told', async ({ page }) => {
    await signUp(page, { email: uniqueEmail('one-name'), name: 'Maya Ortiz' })
    await expect(page.getByText('This is your legal name.', { exact: false })).toBeVisible()
    await allow(page)
    const claims = await mockClaims(page)
    expect(claims).toMatchObject({ name: 'Maya Ortiz' })
    expect(claims).not.toHaveProperty('nickname')
  })

  test('are marked where something is wrong with either, with what they typed still there', async ({ page }) => {
    await startSignIn(page)
    await giveEmail(page, uniqueEmail('wrong-names'))
    await skipPasskey(page)
    await expect(page.getByText('Add a few details to set up your account.')).toBeVisible()
    await page.getByRole('radio', { name: 'I prefer not to share' }).click()
    const go = page.getByRole('button', { name: 'Continue' })
    const legal = page.getByLabel('Legal Name')
    await go.click()
    await expect(page.getByText('Enter your legal name.')).toHaveCount(1)
    await expect(legal).toBeFocused()
    await legal.fill('L'.repeat(201))
    await preferred(page).fill('Maya O.')
    await go.click()
    await expect(page.getByText('Use 200 characters or fewer.')).toHaveCount(1)
    await expect(legal).toBeFocused()
    await expect(legal).toHaveAttribute('aria-invalid', 'true')
    // The same twice is one name, whichever of the two they then change.
    await legal.fill('Maya  O.')
    await go.click()
    await expect(page.getByText('That is your legal name. Enter another name, or leave this empty.')).toHaveCount(1)
    await expect(preferred(page)).toBeFocused()
    // A legal name is never looked at like a preferred one.
    await legal.fill('M')
    await go.click()
    await expect(page.getByRole('heading', { name: 'Share with Mock Service?' })).toBeVisible()
    await expect(page.getByText('Maya O.', { exact: true })).toBeVisible()
  })
})

test.describe('a preferred name people do not read as one', () => {
  const INITIALS = 'Write at least one name in full, like “Maya O.”'
  const LETTERS = 'Write a name in letters, without emoji, symbols, @, _ or /.'
  const DOTTED = 'Do people call you by these letters? If they do, write them without dots, like “TJ”. If they don’t, write at least one name in full, like “Maya O.”'
  const REFUSED = [['M.', INITIALS], ['M. O.', INITIALS], ['M.O.', DOTTED], ['T.J.', DOTTED], ['M-O', INITIALS], ['ㅈㅁ', INITIALS], ['Maya ★', LETTERS], ['123', LETTERS], ['maya@home', LETTERS], ['maya_o', LETTERS], ['Maya/Max', LETTERS], ['Maya 🌻', LETTERS]]
  const ASKED = ['MO', 'TJ', 'Maya 2']
  const FINE = ['Bo', 'Al', 'Ng', 'Maya O.', "O'Neill", 'Jean-Luc', 'María José', 'Ñ. Ruiz', '李', 'ليلى']

  /** Try each, by a button, with nothing getting through: what was sent is what the page took. */
  const tries = async (page: Page, action: string) => {
    const sent: string[] = []
    await page.route(/\/api\/v1alpha1\/(accounts\/|interactions\/[^/]+\/account$)/, async (route) => {
      if (route.request().method() !== 'PATCH') return route.continue()
      sent.push(route.request().postDataJSON().spec.preferredName)
      return route.abort()
    })
    const press = () => page.getByRole('button', { name: action, exact: true }).click()
    const question = page.getByText('Do people call you')
    for (const [name, message] of REFUSED) {
      await preferred(page).fill(name)
      await press()
      await expect(page.getByText(message, { exact: true }), name).toHaveCount(1)
      await expect(preferred(page), name).toBeFocused()
      await expect(preferred(page), name).toHaveValue(name)
    }
    expect(sent).toEqual([])
    for (const name of ASKED) {
      await preferred(page).fill(name)
      await expect(question).toHaveCount(0)
      await press()
      await expect(page.getByRole('alert').filter({ hasText: `Do people call you “${name}”? If they do, choose “${action}” again.` }), name).toBeInViewport()
      await expect(preferred(page)).toHaveValue(name)
      expect(sent, name).not.toContain(name)
      // Another, and back: asked anew.
      await preferred(page).fill(`${name}x`)
      await expect(question).toHaveCount(0)
      await preferred(page).fill(name)
      await press()
      await expect(question, name).toBeVisible()
      expect(sent, name).not.toContain(name)
      await press()
      await expect.poll(() => sent, name).toContain(name)
      await expect(question).toHaveCount(0)
    }
    for (const name of FINE) {
      await preferred(page).fill(name)
      await press()
      await expect.poll(() => sent, name).toContain(name)
      await expect(page.getByRole('button', { name: action, exact: true })).toBeEnabled()
    }
    expect(sent).toEqual([...ASKED, ...FINE])
    await page.unrouteAll({ behavior: 'wait' })
  }

  test('is refused or asked about as they sign up', async ({ page }) => {
    await startSignIn(page)
    await giveEmail(page, uniqueEmail('rules-sign-up'))
    await skipPasskey(page)
    await page.getByLabel('Legal Name').fill('Maya Ortiz')
    await page.getByRole('radio', { name: 'I prefer not to share' }).click()
    await tries(page, 'Continue')
  })

  for (const action of ['Use This Name', 'Allow']) {
    test(`is refused or asked about on the page that asks what to share, by “${action}”, with the legal name kept back meanwhile`, async ({ page }) => {
      await signUp(page, { email: uniqueEmail('rules-share'), name: 'Maya Ortiz' })
      await tries(page, action)
      await preferred(page).fill('TJ')
      const go = page.getByRole('button', { name: action, exact: true })
      await go.click()
      await expect(page.getByRole('heading', { name: 'Share with Mock Service?' })).toBeVisible()
      await go.click()
      if (action !== 'Allow') {
        await expect(page.getByText('TJ', { exact: true })).toBeVisible()
        await allow(page)
      }
      const { claims, told } = await everything(page)
      expect(claims).toMatchObject({ name: 'TJ', nickname: 'TJ' })
      expect(told).not.toContain('Ortiz')
    })
  }

  test('is refused or asked about on the account page, and one from before is left as it is', async ({ page }) => {
    const email = uniqueEmail('rules-account')
    await signUp(page, { email, name: 'Maya Ortiz' })
    await allow(page)
    await mockClaims(page)
    await page.goto('/account')
    await tries(page, 'Save Details')
    // What is refused, or in question, is not what anybody will see.
    const seen = page.getByText('Other people will see', { exact: false })
    for (const [name, press] of [['M.', true], ['MO', true], ['Maya O.', false]] as const) {
      await preferred(page).fill(name)
      await expect(seen).toContainText(`“${name}”`)
      if (!press) continue
      await page.getByRole('button', { name: 'Save Details' }).click()
      await expect(seen, name).toHaveCount(0)
    }
    await page.reload()

    await calledBefore(email, 'M.O.')
    await page.goto('/account')
    await expect(preferred(page)).toHaveValue('M.O.')
    await page.getByLabel('Phone Number').fill('+64 21 555 0100')
    await page.getByRole('button', { name: 'Save Details' }).click()
    await expect(page.getByRole('region', { name: 'Notifications' }).getByText('Saved.')).toBeVisible()
    await again(page, 'openid email profile')
    expect(await mockClaims(page)).toMatchObject({ name: 'M.O.' })

    // Their legal name can be another, and not none.
    await page.goto('/account')
    await page.getByLabel('Legal Name').fill(' ')
    await page.getByRole('button', { name: 'Save Details' }).click()
    await expect(page.getByText('Enter your legal name.')).toHaveCount(1)
    await expect(page.getByLabel('Legal Name')).toBeFocused()
  })
})

test.describe('on the page that asks what to share', () => {
  test('a preferred name can be added, is what is shared from then on, and changes nothing that was ticked', async ({ page }) => {
    await signUp(page, { email: uniqueEmail('adds-name'), name: 'Maya Ortiz', scope: 'openid email profile phone' })
    await scope(page, 'Email address').uncheck()
    await scope(page, 'Phone number').check()
    const ticked = async () => {
      await expect(scope(page, 'Email address')).not.toBeChecked()
      await expect(scope(page, 'Profile')).toBeChecked()
      await expect(scope(page, 'Phone number')).toBeChecked()
    }
    await expect(page.getByText('Maya Ortiz', { exact: true })).toBeVisible()

    // Refused, it is where they were, with what they typed, and said once.
    const use = page.getByRole('button', { name: 'Use This Name' })
    await use.click()
    await expect(page.getByText('Enter the name you prefer.')).toHaveCount(1)
    await expect(preferred(page)).toBeFocused()
    const long = 'Maya '.repeat(50).trim()
    await preferred(page).fill(long)
    await use.click()
    await expect(page.getByText('Use 200 characters or fewer.')).toHaveCount(1)
    await expect(preferred(page)).toBeFocused()
    await expect(preferred(page)).toHaveValue(long)
    await ticked()

    await preferred(page).fill('Maya O.')
    await page.keyboard.press('Enter')
    const kept = page.getByText('Your legal name is not shared.')
    await expect(kept).toBeFocused()
    await expect(page.getByText('Maya O.', { exact: true })).toBeVisible()
    await expect(page.getByText('Maya Ortiz')).toHaveCount(0)
    await expect(preferred(page)).toHaveCount(0)
    await ticked()

    await allow(page)
    const { claims, told } = await everything(page)
    expect(claims).toMatchObject({ name: 'Maya O.', nickname: 'Maya O.' })
    expect(claims).not.toHaveProperty('email')
    expect(told).not.toContain('Ortiz')
    // Kept, for every other service, and to change.
    await page.goto('/account')
    await expect(preferred(page)).toHaveValue('Maya O.')
    await expect(page.getByLabel('Legal Name')).toHaveValue('Maya Ortiz')
  })

  test('a name typed there counts, whether or not it was saved first; and one refused stops the rest', async ({ page }) => {
    await signUp(page, { email: uniqueEmail('types-name'), name: 'Maya Ortiz' })
    await preferred(page).fill('M'.repeat(201))
    await allow(page)
    await expect(page.getByText('Use 200 characters or fewer.')).toHaveCount(1)
    await expect(preferred(page)).toBeFocused()
    await expect(page.getByRole('heading', { name: 'Share with Mock Service?' })).toBeVisible()
    await preferred(page).fill('Maya O.')
    await allow(page)
    expect((await everything(page)).told).not.toContain('Ortiz')
    expect(await mockClaims(page)).toMatchObject({ name: 'Maya O.' })
  })

  test('the legal name typed again is no other name', async ({ page }) => {
    await signUp(page, { email: uniqueEmail('same-again'), name: 'Maya Ortiz' })
    await preferred(page).fill('Maya  Ortiz')
    for (const button of ['Use This Name', 'Allow']) {
      await page.getByRole('button', { name: button }).click()
      await expect(page.getByText('That is your legal name. Enter another name, or leave this empty.')).toHaveCount(1)
      await expect(preferred(page)).toBeFocused()
      await expect(preferred(page)).toHaveValue('Maya  Ortiz')
    }
    // In another order it is, and it still tells the legal one, which is not said to be kept.
    await preferred(page).fill('Ortiz Maya')
    await page.getByRole('button', { name: 'Use This Name' }).click()
    await expect(page.getByText('Ortiz Maya', { exact: true })).toBeVisible()
    await expect(page.getByText('This is your legal name.', { exact: false })).toBeFocused()
    await expect(page.getByText('Your legal name is not shared.')).toHaveCount(0)
    await allow(page)
    expect(await mockClaims(page)).toMatchObject({ name: 'Ortiz Maya', nickname: 'Ortiz Maya' })
  })

  test('a service that always gets the legal name is said to, before they have another and after', async ({ page }) => {
    await signUp(page, { email: uniqueEmail('bank'), name: 'Maya Ortiz' })
    await allow(page)
    await mockClaims(page)
    await page.goto(`${MOCK}/login?as=bank&scope=${encodeURIComponent('openid profile legal_name')}`)
    await expect(page.getByRole('heading', { name: 'Share with Bank?' })).toBeVisible()
    await expect(scope(page, 'Legal name')).toBeChecked()
    await expect(scope(page, 'Legal name')).toBeDisabled()
    const needed = page.getByText('Bank needs your legal name and will get it. Other people see your preferred name, once you have one.')
    await expect(needed).toBeVisible()
    await expect(page.getByText('You can share a preferred name instead.', { exact: false })).toHaveCount(0)
    await preferred(page).fill('Maya O.')
    await page.getByRole('button', { name: 'Use This Name' }).click()
    await expect(needed).toBeFocused()
    await expect(page.getByText('Your legal name is not shared.')).toHaveCount(0)
    await allow(page)
    expect(await mockClaims(page)).toMatchObject({ name: 'Maya O.', legal_name: 'Maya Ortiz' })
  })

  test('a legal name they let a service have before is not said to be kept from it', async ({ page }) => {
    await signUp(page, { email: uniqueEmail('allowed'), name: 'Maya Ortiz', preferredName: 'Maya O.', scope: 'openid legal_name' })
    await scope(page, 'Legal name').check()
    await allow(page)
    expect(await mockClaims(page)).toMatchObject({ legal_name: 'Maya Ortiz' })
    await again(page, 'openid profile')
    await expect(page.getByText('You already allowed Mock Service to get your legal name.')).toBeVisible()
    await expect(page.getByText('Your legal name is not shared.')).toHaveCount(0)
  })

  test('a legal name is never ticked for them, and goes only where they tick it', async ({ page }) => {
    const asked = 'openid profile legal_name'
    await signUp(page, { email: uniqueEmail('legal'), name: 'Maya Ortiz', preferredName: 'Maya O.', scope: asked })
    await expect(scope(page, 'Legal name')).not.toBeChecked()
    await expect(page.getByText('Your legal name is shared only if you select it.')).toBeVisible()
    await allow(page)
    expect((await everything(page)).told).not.toContain('Ortiz')

    await again(page, asked, 'consent')
    await expect(scope(page, 'Legal name')).not.toBeChecked()
    await scope(page, 'Legal name').check()
    await allow(page)
    expect(await mockClaims(page)).toMatchObject({ name: 'Maya O.', nickname: 'Maya O.', legal_name: 'Maya Ortiz', legal_name_verified: false })
  })
})

test('the account page says what others see, a preferred name can be taken away again, and a service hears of it the next time', async ({ page }) => {
  await signUp(page, { email: uniqueEmail('changes-name'), name: 'Maya Ortiz' })
  await allow(page)
  expect(await mockClaims(page)).toMatchObject({ name: 'Maya Ortiz' })

  const save = async () => {
    await page.getByRole('button', { name: 'Save Details' }).click()
    await expect(page.getByRole('region', { name: 'Notifications' }).getByText('Saved.')).toBeVisible()
  }
  await page.goto('/account')
  await expect(page.getByText('Other people will see your legal name.', { exact: false })).toBeVisible()
  await preferred(page).fill('Maya O.')
  await expect(page.getByText('Other people will see “Maya O.”, and not your legal name.', { exact: false })).toBeVisible()
  await save()
  await again(page, 'openid email profile')
  expect(await mockClaims(page)).toMatchObject({ name: 'Maya O.', nickname: 'Maya O.' })

  await page.goto('/account')
  await expect(preferred(page)).toHaveValue('Maya O.')
  await preferred(page).fill('')
  await expect(page.getByText('Other people will see your legal name.', { exact: false })).toBeVisible()
  await save()
  await page.reload()
  await expect(preferred(page)).toHaveValue('')
  await again(page, 'openid email profile')
  const claims = await mockClaims(page)
  expect(claims).toMatchObject({ name: 'Maya Ortiz' })
  expect(claims).not.toHaveProperty('nickname')
})

test('what somebody checked is said beside it, to the person and with it to a service, and ends as they change it', async ({ page }) => {
  await signUp(page, { email: uniqueEmail('verified'), name: 'Maya Ortiz' })
  await allow(page)
  const sub = String((await mockClaims(page)).sub)
  const home = { streetAddress: '1 Garden Way', country: 'NZ' }
  const says = { legalNameVerified: true, mailingAddressVerified: true, residentialAddressVerified: true }
  // Saying so themselves changes nothing.
  await expect(async () => tell(page, says)).rejects.toThrow()
  const answer = await page.request.patch('/api/v1alpha1/accounts/me', { data: { spec: { mailingAddress: home, residentialAddress: home }, status: says } })
  expect((await answer.json()).status).toMatchObject({ legalNameVerified: false, mailingAddressVerified: false, residentialAddressVerified: false })
  await checked(sub, 'legal_name', 'Maya Ortiz')
  await checked(sub, 'mailing_address', { street_address: '1 Garden Way', country: 'NZ' })

  await page.goto('/account')
  // The two that were, and of each that was not, that it can be.
  const main = page.getByRole('main')
  await expect(main.getByText('Verified', { exact: true })).toHaveCount(2)
  await expect(page.getByRole('button', { name: 'Get This Verified' })).toHaveCount(1)

  const asked = 'openid profile legal_name address'
  await again(page, asked)
  await expect(scope(page, 'Legal name')).toHaveAccessibleDescription(/Verified/)
  await expect(scope(page, 'Mailing address')).toHaveAccessibleDescription(/Verified/)
  for (const title of ['Legal name', 'Mailing address']) await scope(page, title).check()
  await allow(page)
  const { claims, told } = await everything(page)
  expect(claims).toMatchObject({ legal_name: 'Maya Ortiz', legal_name_verified: true, address_verified: true })
  // Yes or no, of what it was given, and nothing of how, by whom or when.
  expect(told).not.toMatch(/letter|somebody|residential/)

  await page.goto('/account')
  await page.getByLabel('Legal Name').fill('Maya Ortiz Reyes')
  await page.getByRole('button', { name: 'Save Details' }).click()
  await expect(page.getByRole('region', { name: 'Notifications' }).getByText('Saved.')).toBeVisible()
  await expect(main.getByText('Verified', { exact: true })).toHaveCount(1)
  await expect(page.getByRole('button', { name: 'Get This Verified' })).toHaveCount(2)
  await again(page, asked)
  expect(await mockClaims(page)).toMatchObject({ legal_name: 'Maya Ortiz Reyes', legal_name_verified: false, address_verified: true })
})
