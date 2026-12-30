import { expect, test, type Page } from '@playwright/test'
import { ACCOUNT_PAGES } from '@fairgarden/id/lib/pages'
import {
  emailFor,
  expectSignInPage,
  giveEmail,
  inEnglish,
  madeElsewhere,
  MOCK,
  mockClaims,
  openAddress,
  openAccount,
  signUp,
  skipPasskey,
  startSignIn,
  uniqueEmail,
  verifyEmail,
  VirtualAuthenticator,
} from './fixtures'

/** What holds for every page of the account, so that a new one is held to it too. */

const signedUp = async (page: Page, label: string) => {
  const email = uniqueEmail(label)
  await signUp(page, { email })
  await page.getByRole('button', { name: 'Allow' }).click()
  await mockClaims(page)
  return email
}

const sidebar = (page: Page) => page.getByRole('navigation', { name: 'Your account' })

test('no page can be framed, says where someone came from, or is for a browser to guess at', async ({ request }) => {
  const sure = { 'x-content-type-options': 'nosniff' }
  const guarded = {
    ...sure,
    'content-security-policy': "frame-ancestors 'none'",
    'x-frame-options': 'DENY',
    'referrer-policy': 'no-referrer',
  }
  for (const page of [...ACCOUNT_PAGES, '/policy', '/login', '/interaction/any', '/sign-out', '/sign-in-ended', '/verify-email', '/error', '/not-a-page']) {
    for (const locale of ['', '/fr']) {
      const path = `${locale}${page}`.replace(/(.)\/$/, '$1')
      // As they are for whoever has a session: anybody else is only sent on to sign in.
      expect((await request.get(path, { headers: { cookie: 'fg_id_session=some' } })).headers(), path).toMatchObject(guarded)
    }
  }
  for (const path of ['/auth/signin', '/api/v1alpha1/sessions/current']) {
    expect((await request.get(path, { maxRedirects: 0 })).headers(), path).toMatchObject(guarded)
  }
  // A service's page may frame this, to renew a sign-in.
  for (const path of ['/.well-known/openid-configuration', '/oidc/jwks']) {
    const headers = (await request.get(path)).headers()
    expect(headers, path).toMatchObject(sure)
    expect(headers, path).not.toHaveProperty('x-frame-options')
  }
})

test('each page says which it is, for its tab and for history', async ({ page }) => {
  await signedUp(page, 'titles')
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
    await signedUp(page, 'menu')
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

test.describe('every page', () => {
  test('has one margin, the same at both sides, and nothing past it, beside the sidebar and in a step alone', async ({ page }) => {
    await inEnglish(page)
    for (const [width, margin] of [[390, 24], [768, 32], [1100, 40], [1500, 40]]) {
      await page.setViewportSize({ width, height: 900 })
      for (const [path, step] of [['/policy', false], ['/signed-out', true]] as const) {
        await page.goto(path)
        await expect(page.locator('main [aria-busy=true]')).toHaveCount(0)
        const { window, main, words, over } = await page.evaluate(() => {
          const root = document.documentElement
          const sides = (element: Element) => (({ left, right }) => ({ left, right }))(element.getBoundingClientRect())
          // Not the window: the scrollbar has room of its own there.
          return { window: sides(document.body).right, main: sides(document.querySelector('main')!), words: sides(document.querySelector('main h1')!.closest('header')!), over: root.scrollWidth - root.clientWidth }
        })
        expect(over, `${path} at ${width} px runs past the window`).toBeLessThanOrEqual(0)
        // From 1360 px on the columns stay as wide, in the middle.
        const end = Math.round(window - main.right)
        if (width < 1360) expect(end, `${path} at ${width} px`).toBe(margin)
        if (width < 1024 || step) expect(Math.round(main.left), `${path} at ${width} px`).toBe(end)
        if (step) {
          expect(Math.abs(words.left - (window - words.right)), `${path} at ${width} px is in the middle`).toBeLessThanOrEqual(1)
          await expect(page.getByRole('button', { name: 'Menu' })).toHaveCount(0)
        }
      }
    }
  })
})

test.describe('while a page loads', () => {
  /** Keep back what a page asks for once it knows who is signed in, or that as well, until told to let go. */
  const holdBack = async (page: Page, everything = false) => {
    let letGo = () => {}
    const held = new Promise<void>((resolve) => (letGo = resolve))
    const asked = everything
      ? /\/api\/v1alpha1\//
      : /\/api\/v1alpha1\/(accounts|detail\w+|passkeys|grants|policydecisions|policies)\b/
    await page.route(asked, async (route) => {
      await held
      await route.continue()
    })
    return letGo
  }

  /** Where each part of the page is, down it. */
  const places = (page: Page, parts: string) =>
    page
      .getByRole('main')
      .locator(parts)
      .evaluateAll((elements) => elements.map((element) => Math.round(element.getBoundingClientRect().top)))

  const parts: Record<(typeof ACCOUNT_PAGES)[number], string> = {
    '/': 'h1, h1 + p, noscript + div > :first-child, li:first-child, li:first-child h2',
    '/account': 'h1, noscript + div > *, label, legend, input:not([type=radio], [aria-hidden=true]), textarea',
    '/account/checks': 'h1, h1 + p',
    '/checks': 'h1, h1 + p',
    '/checks/person': 'h1, h1 + p',
    '/checks/locked': 'h1, h1 + p',
    '/tags': 'h1, h1 + p',
    '/account/passkeys': 'h1, li',
    '/account/sharing': 'h1, li:first-child, li:first-child h2',
    '/account/decisions': 'h1, li:first-child',
  }

  for (const width of [1280, 390]) {
    test(`nothing on it moves, at ${width} px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 })
      await signedUp(page, `still-${width}`)
      for (const path of ACCOUNT_PAGES) {
        const letGo = await holdBack(page)
        const session = page.waitForResponse('**/sessions/current')
        await page.goto(path)
        await session
        await expect(page.locator('main [aria-busy=true]'), path).toHaveCount(path === '/account/passkeys' ? 0 : 1)
        await page.evaluate(() => document.fonts.ready)
        const before = await places(page, parts[path])
        letGo()
        await expect(page.locator('main [aria-busy=true]'), path).toHaveCount(0)
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
        const after = await places(page, parts[path])
        // More of it may have come, but what was there is where it was.
        const both = Math.min(before.length, after.length)
        expect(both, path).toBeGreaterThan(0)
        expect(after.slice(0, both), path).toEqual(before.slice(0, both))
        await page.unrouteAll({ behavior: 'wait' })
      }
    })
  }

  test('nothing moves over passkeys for other domains, with or without one for here', async ({ page }) => {
    const email = await signedUp(page, 'apart')
    await VirtualAuthenticator.attach(page)
    const add = async (listed: number) => {
      await page.goto('/account/passkeys')
      await page.getByRole('button', { name: 'Add a Passkey' }).click()
      await expect(page.getByRole('main').getByRole('listitem')).toHaveCount(listed)
    }
    await add(1)
    await madeElsewhere(email)
    const all = 'h1, h2, h3, li, button'
    for (const here of [0, 1]) {
      if (here) await add(2)
      for (const width of [1280, 390]) {
        await page.setViewportSize({ width, height: 900 })
        const letGo = await holdBack(page)
        const session = page.waitForResponse('**/sessions/current')
        await page.goto('/account/passkeys')
        await session
        await expect(page.getByText('Added Elsewhere')).toBeAttached()
        await page.evaluate(() => document.fonts.ready)
        const before = await places(page, all)
        letGo()
        await expect(page.locator('main [aria-busy=true]')).toHaveCount(0)
        await expect(page.getByText('elsewhere.example')).toBeVisible()
        expect(before.length).toBeGreaterThan(3)
        expect(await places(page, all), `${here} for here, at ${width} px`).toEqual(before)
        await page.unrouteAll({ behavior: 'wait' })
      }
    }
  })

  test('nothing moves from the first paint on, for an account with nothing missing', async ({ page, request }) => {
    const email = await signedUp(page, 'whole')
    await verifyEmail(page, request, email)
    await VirtualAuthenticator.attach(page)
    await page.goto('/')
    await expect(page.getByRole('main').getByRole('link', { name: 'Mock Service' })).toBeVisible()
    const told = page.waitForResponse('**/sessions/current')
    await page.getByRole('button', { name: 'Add a Passkey' }).click()
    await told

    for (const path of ACCOUNT_PAGES) {
      const letGo = await holdBack(page, true)
      await page.goto(path)
      await page.evaluate(() => document.fonts.ready)
      const before = await places(page, parts[path])
      letGo()
      await expect(page.locator('main [aria-busy=true]'), path).toHaveCount(0)
      const after = await places(page, parts[path])
      const both = Math.min(before.length, after.length)
      expect(both, path).toBeGreaterThan(1)
      expect(after.slice(0, both), path).toEqual(before.slice(0, both))
      await page.unrouteAll({ behavior: 'wait' })
    }
  })

  test('what is left to do about an address is there before the services are', async ({ page }) => {
    await signedUp(page, 'notices')
    const letGo = await holdBack(page)
    await page.goto('/')
    await openAddress(page)
    await page.getByRole('button', { name: 'Use a Different Address' }).click()
    await page.getByLabel('Email Address').fill('half@typed')
    letGo()
    await expect(page.getByRole('main').getByRole('link', { name: 'Mock Service' })).toBeVisible()
    await expect(page.getByLabel('Email Address')).toHaveValue('half@typed')
  })

  test('there is a row for each passkey someone has, as tall as it will be', async ({ page }) => {
    await signedUp(page, 'rows')
    await VirtualAuthenticator.attach(page)
    await page.goto('/')
    await expect(page.getByRole('main').getByRole('link', { name: 'Mock Service' })).toBeVisible()
    const told = page.waitForResponse('**/sessions/current')
    await page.getByRole('button', { name: 'Add a Passkey' }).click()
    await expect(page.getByRole('button', { name: 'Add a Passkey' })).toHaveCount(0)
    await told

    const rows = () =>
      page
        .locator('main li')
        .evaluateAll((elements) =>
          elements.map((element) => element.getBoundingClientRect()).map(({ top, height }) => [top, height].map(Math.round))
        )
    const letGo = await holdBack(page)
    // By the sidebar, so the next page goes by what the first was told.
    await sidebar(page).getByRole('link', { name: 'Passkeys' }).click()
    await expect(page.locator('main [aria-busy=true]')).toHaveCount(1)
    const before = await rows()
    expect(before).toHaveLength(1)
    letGo()
    await expect(page.getByRole('button', { name: 'Rename' })).toBeVisible()
    expect(await rows()).toEqual(before)
  })

  test('a passkey they just added is not asked for again, and its notice comes after the services', async ({ page }) => {
    await signedUp(page, 'early')
    await VirtualAuthenticator.attach(page)
    const letGrantsGo = await holdBack(page)
    await page.goto('/')
    const notice = page.getByText('Sign in with your fingerprint, face or screen lock', { exact: false })
    const service = page.getByRole('main').getByRole('link', { name: 'Mock Service' })
    await expect(page.locator('main [aria-busy=true]')).toHaveCount(1)
    // It would be in the way of what is still to come.
    await expect(notice).toHaveCount(0)
    letGrantsGo()
    await expect(notice).toBeVisible()
    expect((await notice.boundingBox())!.y).toBeGreaterThan((await service.boundingBox())!.y)
    await page.unrouteAll({ behavior: 'wait' })

    // Nor is it waited for: the session still says there is none.
    let letGo = () => {}
    const held = new Promise<void>((resolve) => (letGo = resolve))
    await page.route('**/sessions/current', async (route) => {
      await held
      await route.continue()
    })
    await page.getByRole('button', { name: 'Add a Passkey' }).click()
    // The notice, not its button, which says something else while one is added.
    await expect(notice).toHaveCount(0)
    const told = page.waitForResponse('**/sessions/current')
    letGo()
    await told
    await expect(service).toBeVisible()
    await expect(notice).toHaveCount(0)
  })

  for (const width of [1280, 390]) {
    test(`the privacy policy loads without moving what it says of every site, at ${width} px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 })
      await inEnglish(page)
      const letGo = await holdBack(page)
      await page.goto('/policy')
      await expect(page.locator('main [aria-busy=true]')).toHaveCount(1)
      await page.evaluate(() => document.fonts.ready)
      // As far as what the rules behind it are, which are each site's own.
      const top = async () => (await places(page, 'h1, h1 + p, :not([aria-busy=true]) > section:nth-of-type(-n + 4) :is(h2, dt)')).join()
      const before = await top()
      letGo()
      await expect(page.locator('main [aria-busy=true]')).toHaveCount(0)
      await expect(page.getByRole('heading', { level: 2 }).first()).toBeVisible()
      expect(await top()).toBe(before)
    })
  }

  test('someone who proves their address on the way in is not asked to again', async ({ page, context, request }) => {
    const email = await signedUp(page, 'proving')
    // By passkey, which proves nothing of the address: a code sent to it would have.
    await VirtualAuthenticator.attach(page)
    await page.goto('/')
    await expect(page.getByRole('main').getByRole('link', { name: 'Mock Service' })).toBeVisible()
    // Kept, and not only being added, which renames the button as well.
    const kept = page.waitForResponse((response) => response.url().endsWith('/passkeys') && response.request().method() === 'POST')
    await page.getByRole('button', { name: 'Add a Passkey' }).click()
    await expect(page.getByRole('button', { name: 'Add a Passkey' })).toHaveCount(0)
    await kept
    const { link } = await emailFor(request, email, 'verify')
    await context.clearCookies({ name: /^fg_id_session/ })
    await page.goto(link)
    await expect(page.getByRole('link', { name: 'Sign In' })).toBeVisible()

    // Whether they were ever asked, however briefly.
    await page.evaluate(() => sessionStorage.removeItem('asked'))
    await page.addInitScript(() => {
      const look = () => {
        if (document.querySelector('main')?.textContent?.includes('Verify Address')) {
          sessionStorage.setItem('asked', location.pathname)
        }
      }
      new MutationObserver(look).observe(document, { childList: true, subtree: true, characterData: true })
    })
    await page.getByRole('link', { name: 'Sign In' }).click()
    // A virtual authenticator may take the offer in the email field by itself; otherwise the address is enough.
    await expect(async () => {
      if (new URL(page.url()).pathname === '/account') return
      await page.getByLabel('Email Address').fill(email, { timeout: 1_000 })
      await page.getByRole('button', { name: 'Continue' }).click({ timeout: 1_000 })
    }).toPass()
    await expect(page.getByLabel('Phone Number')).toBeVisible()
    for (const name of ['Your services', 'Your details']) {
      await sidebar(page).getByRole('link', { name }).click()
      await expect(page.getByRole('heading', { name, level: 1 })).toBeVisible()
      await expect(page.locator('main [aria-busy=true]')).toHaveCount(0)
    }
    expect(await page.evaluate(() => sessionStorage.getItem('asked'))).toBeNull()
  })

  test('nothing is shown before it has loaded', async ({ page }) => {
    const email = uniqueEmail('guess')
    await startSignIn(page)
    await expectSignInPage(page)
    await giveEmail(page, email)
    await skipPasskey(page)
    await page.getByLabel('Legal Name').fill('Test Person')
    await page.getByRole('radio', { name: 'Other', exact: true }).click()
    await page.getByRole('combobox', { name: 'Pronouns' }).fill('ze / zir / zir / zirself')
    // Its list of suggestions is over the rest of the page until it is closed.
    await page.keyboard.press('Escape')
    await page.getByRole('button', { name: 'Continue' }).click()
    await page.getByRole('button', { name: 'Allow' }).click()
    await mockClaims(page)

    const letGo = await holdBack(page)
    await page.goto('/account')
    await expect(page.locator('main [aria-busy=true]')).toHaveCount(1)
    await expect(page.getByLabel('Pronouns')).toBeHidden()
    await expect(page.getByText('Same as my mailing address')).toBeHidden()
    letGo()
    await expect(page.getByRole('combobox', { name: 'Pronouns' })).toHaveValue('ze / zir / zir / zirself')
    await expect(page.getByText('Same as my mailing address')).toBeVisible()
  })

  test('someone with no passkey is told so as soon as that is known', async ({ page }) => {
    await signedUp(page, 'none')
    await holdBack(page)
    await page.goto('/account/passkeys')
    await expect(page.getByText('No passkeys yet.', { exact: false })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Add a Passkey' })).toBeVisible()
    await expect(page.locator('main [aria-busy=true]')).toHaveCount(0)
  })

  test('the account menu does not wait for an address that is not coming', async ({ page }) => {
    await signedUp(page, 'held')
    let giveUp = () => {}
    const held = new Promise<void>((resolve) => (giveUp = resolve))
    await page.route('**/sessions/current', async (route) => {
      await held
      await route.abort()
    })
    await page.goto('/')
    const account = await openAccount(page)
    const marks = account.locator('[style*="--skeleton-width"]')
    // The way home, and who they are.
    await expect(marks).toHaveCount(2)
    giveUp()
    await expect(marks).toHaveCount(0)
    await expect(account.getByRole('link', { name: 'Your details' })).toBeVisible()
  })

  test('a page read from its address has its title before that', async ({ request }) => {
    for (const [path, title] of Object.entries({
      '/en/policy': 'Privacy policy',
      '/en/sign-out': 'Sign out',
      '/en/signed-out': 'You are signed out',
      '/en/signed-out/everywhere': 'You are signed out',
      '/en/sign-in-ended': 'This sign-in has ended',
      '/fr/sign-in-ended': 'Cette demande de connexion n’est plus valable',
      '/en/error': 'Something went wrong',
      '/en/verify-email': 'Verifying',
    })) {
      const html = await (await request.get(path)).text()
      expect(/<h1[^>]*>(.*?)<\/h1>/.exec(html)?.[1], path).toContain(title)
    }
  })
})

test.describe('the account menu', () => {
  test('starts with the way home: the first page of the members, for whoever has an account', async ({ page }) => {
    await inEnglish(page)
    await page.goto('/policy')
    const menu = await openAccount(page)
    await expect(menu.getByRole('link', { name: 'Sign In' })).toBeVisible()
    await expect(menu.getByRole('link', { name: 'Home' })).toHaveCount(0)

    await signedUp(page, 'way-home')
    for (const path of ['/', '/account/passkeys']) {
      await page.goto(path)
      await openAccount(page)
      await expect(menu.getByRole('link').first()).toHaveAccessibleName('Home')
      await expect(menu.getByRole('link').first()).toHaveAttribute('href', `${MOCK}/members`)
    }
  })

  test('closes as a page is picked from it', async ({ page }) => {
    await signedUp(page, 'picked')
    await page.goto('/')
    const account = await openAccount(page)
    await account.getByRole('link', { name: 'Passkeys' }).click()
    await expect(page.getByRole('heading', { name: 'Passkeys', level: 1 })).toBeVisible()
    await expect(account).toHaveCount(0)
  })

  test('changes how this browser shows the site, signed in or not', async ({ page, context }) => {
    await inEnglish(page)
    await page.goto('/policy')
    const html = page.locator('html')
    await expect(html).not.toHaveAttribute('data-theme')
    const account = await openAccount(page)
    await expect(account.getByRole('group', { name: 'Theme' }).getByRole('button', { name: 'Auto' })).toHaveAttribute(
      'aria-pressed',
      'true'
    )
    await account.getByRole('button', { name: 'Dark' }).click()
    await expect(html).toHaveAttribute('data-theme', 'dark')
    await expect(account).toBeVisible()
    expect((await context.cookies()).find(({ name }) => name === 'theme')?.value).toBe('dark')

    await page.goto('/policy')
    await expect(html).toHaveAttribute('data-theme', 'dark')
    await (await openAccount(page)).getByRole('button', { name: 'Auto' }).click()
    await expect(html).not.toHaveAttribute('data-theme')
  })
})

test.describe('the theme', () => {
  test('changes the page someone is on, and nothing they have typed in it', async ({ page }) => {
    await signedUp(page, 'typing')
    await page.goto('/account')
    await page.getByLabel('Phone Number').fill('+64 21 555 0')
    const account = await openAccount(page)
    await account.getByRole('button', { name: 'Dark' }).click()
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
    await page.keyboard.press('Escape')
    await expect(page.getByLabel('Phone Number')).toHaveValue('+64 21 555 0')
    // The pages already here were made before it was chosen.
    await sidebar(page).getByRole('link', { name: 'Passkeys' }).click()
    await expect(page.getByRole('heading', { name: 'Passkeys', level: 1 })).toBeVisible()
    await expect(page).toHaveURL('/account/passkeys')
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
    await page.goBack()
    await expect(page.getByRole('heading', { name: 'Your details', level: 1 })).toBeVisible()
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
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
    await expect(page.getByRole('heading', { name: 'Sign in to Test Garden' })).toBeVisible()
  })

  test('stays as it was when asking again fails, and what was typed with it', async ({ page }) => {
    const mistyped = await signedUp(page, 'mistyped-again')
    await page.goto('/account')
    await page.getByLabel('Phone Number').fill('+64 21 555 0199')
    await page.route('**/sessions/current', (route) => route.abort())
    await openAddress(page)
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
    await openAddress(page)
    await page.getByRole('button', { name: 'Use a Different Address' }).click()
    await page.getByLabel('Email Address').fill(email)
    // They were emailed moments ago, so it takes a while to be let.
    await expect(async () => {
      await page.getByRole('button', { name: 'Send Me a Link' }).click()
      await expect(page.getByText(`Sent to ${email}.`, { exact: true })).toBeVisible({ timeout: 2_000 })
    }).toPass({ timeout: 40_000 })
    const account = await openAccount(page)
    await expect(account.getByText(email)).toBeVisible()
    await expect(account.getByText(mistyped)).toHaveCount(0)
    expect(await emailFor(request, email, 'verify')).toBeTruthy()
  })
})
