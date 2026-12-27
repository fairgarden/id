import { expect, test, type Browser, type Page } from '@playwright/test'
import { ask, emailFor, emailsTo, existingPerson, expectSignInPage, giveCode, giveEmail, introduce, MOCK, mockClaims, signUp, skipPasskey, startSignIn, uniqueEmail, verifyEmail, VirtualAuthenticator } from './fixtures'

/**
 * What the service did, and its answer never came: the signal was weak, or the
 * train went into a tunnel. Then to do the same again is refused, as it is
 * done, so nobody is told to try what can't work: each page looks where things
 * are, and goes on from there.
 */

/** A browser that waits for two seconds, and not half a minute. */
const impatient = async (browser: Browser) => {
  const context = await browser.newContext()
  await context.addInitScript(() => {
    const real = AbortSignal.timeout.bind(AbortSignal)
    AbortSignal.timeout = (ms: number) => real(Math.min(ms, 2000))
  })
  return context.newPage()
}
/** Lose the answer to what is sent there next, `times` over, once it was done. Says how many were. */
const lose = async (page: Page, path: RegExp, method = 'POST', times = 1) => {
  const lost: number[] = []
  await page.route(path, async (route) => {
    if (lost.length >= times || route.request().method() !== method) return route.fallback()
    // Before it is done: nothing else may be lost for it.
    const at = lost.push(0) - 1
    lost[at] = (await route.fetch()).status()
  })
  return lost
}
/** What a page says where somebody has to do something again. */
const nothingIsWrong = (page: Page) => expect(page.getByRole('main').getByRole('alert')).toHaveCount(0)

test.describe('where only the answer was lost', () => {
  test('signing up goes on from each step, pressed once', async ({ browser }) => {
    test.setTimeout(90_000)
    const page = await impatient(browser)
    const email = uniqueEmail('lost-up')
    await startSignIn(page)
    await expectSignInPage(page)
    const lost = await lose(page, /\/interactions\/[^/]+\/identification$/)
    await giveEmail(page, email)
    // The account is made, once: it is offered a passkey as it would have been.
    await skipPasskey(page)
    expect(lost).toEqual([201])

    const named = await lose(page, /\/interactions\/[^/]+\/account$/, 'PATCH')
    await introduce(page, 'Lost Lostova', 'Female', 'Lost L.')
    await expect(page.getByRole('heading', { name: 'Share with Mock Service?' })).toBeVisible()
    await nothingIsWrong(page)
    expect(named).toEqual([200])

    const allowed = await lose(page, /\/interactions\/[^/]+\/consent$/)
    await page.getByRole('button', { name: 'Allow' }).click()
    expect(await mockClaims(page)).toMatchObject({ name: 'Lost L.', gender: 'female' })
    expect(allowed).toHaveLength(1)
    expect(await emailsTo(page.request, email)).toBe(1)
  })

  test('a connection that breaks, and an answer that is cut short, are no answer either', async ({ browser }) => {
    const page = await impatient(browser)
    const broken = async (path: RegExp, method: string, how: 'breaks' | 'cut') => {
      let done = false
      await page.route(path, async (route) => {
        if (done || route.request().method() !== method) return route.fallback()
        done = true
        const response = await route.fetch()
        if (how === 'breaks') return route.abort('connectionreset')
        return route.fulfill({ response, body: (await response.text()).slice(0, 40) })
      })
    }
    await startSignIn(page)
    await broken(/\/identification$/, 'POST', 'breaks')
    await giveEmail(page, uniqueEmail('lost-cut'))
    await skipPasskey(page)
    await broken(/\/account$/, 'PATCH', 'cut')
    await introduce(page, 'Cut Short')
    await broken(/\/consent$/, 'POST', 'breaks')
    await page.getByRole('button', { name: 'Allow' }).click()
    expect(await mockClaims(page)).toMatchObject({ name: 'Cut Short' })

    // And where it can't be found out: nobody is told that nothing was saved.
    await page.goto('/account')
    await expect(page.locator('main [aria-busy=true]')).toHaveCount(0)
    let off = true
    await page.route(/\/accounts\/me$/, (route) => (off ? route.abort('internetdisconnected') : route.fallback()))
    await page.getByLabel('Preferred Name').fill('Cut S.')
    await page.getByRole('button', { name: 'Save Details' }).click()
    const alert = page.getByRole('main').getByRole('alert')
    await expect(alert).toContainText('No answer came, so it is not known whether this got through.')
    await expect(alert).not.toContainText('Couldn\'t save')
    off = false
    await page.getByRole('button', { name: 'Save Details' }).click()
    await expect(alert).toHaveCount(0)
    await expect(page.getByLabel('Preferred Name')).toHaveValue('Cut S.')
  })

  test('signing in goes on: to the code that is on its way, by it or by the link, and to the service', async ({ browser, request }) => {
    test.setTimeout(120_000)
    const email = uniqueEmail('lost-in')
    await existingPerson(browser, request, { email, name: 'Back Again' })
    const page = await impatient(browser)
    await startSignIn(page)
    await lose(page, /\/identification$/)
    await giveEmail(page, email)
    // One email, and a field for what is in it.
    await expect(page.getByRole('heading', { name: 'Check your email' })).toBeVisible()
    await expect(page.getByRole('main')).toContainText(email)
    await nothingIsWrong(page)
    expect(await emailsTo(request, email)).toBe(2)
    await lose(page, /\/login$/)
    await giveCode(page, request, email)
    await skipPasskey(page)
    expect(await mockClaims(page)).toMatchObject({ email })

    // By the link in it.
    const other = await impatient(browser)
    await startSignIn(other)
    await giveEmail(other, email)
    await expect(other.getByRole('heading', { name: 'Check your email' })).toBeVisible()
    const { link } = await emailFor(request, email)
    const opened = await lose(other, /\/login$/)
    await other.goto(link)
    await expect(other.getByRole('main')).toContainText(`Signed in as ${email}.`)
    await skipPasskey(other)
    expect(opened).toHaveLength(1)
    expect(await mockClaims(other)).toMatchObject({ email })
  })

  test('another code is sent once, and they are told so', async ({ browser, request }) => {
    test.setTimeout(120_000)
    const email = uniqueEmail('lost-code')
    await existingPerson(browser, request, { email, name: 'Back Again' })
    const page = await impatient(browser)
    await startSignIn(page)
    await giveEmail(page, email)
    const again = page.getByRole('button', { name: 'Send Again', exact: true })
    await expect(again).toBeEnabled({ timeout: 40_000 })
    await lose(page, /\/emailchallenge$/)
    await again.click()
    await expect(page.getByText('Sent. The code in the new email replaces the old one.').first()).toBeVisible()
    await nothingIsWrong(page)
    expect(await emailsTo(request, email)).toBe(3)
    await giveCode(page, request, email)
    await skipPasskey(page)
    expect(await mockClaims(page)).toMatchObject({ email })
  })

  test('a passkey made as they sign up is theirs, and the next page comes', async ({ browser }) => {
    const page = await impatient(browser)
    await VirtualAuthenticator.attach(page)
    await startSignIn(page)
    await lose(page, /\/passkeys$/)
    await giveEmail(page, uniqueEmail('lost-key'))
    // By itself, or by the button for it, as the browser would have it.
    const add = page.getByRole('button', { name: 'Add a Passkey' })
    await expect(page.getByRole('heading', { name: /Welcome|Sign in faster next time/ })).toBeVisible()
    if (await add.isVisible()) await add.click()
    await introduce(page, 'Kay Lost')
    await page.getByRole('button', { name: 'Allow' }).click()
    await mockClaims(page)
    await page.goto('/account/passkeys')
    await expect(page.getByRole('main').getByRole('listitem')).toHaveCount(1)
  })

  test('no is a no, though nobody heard it', async ({ browser }) => {
    const page = await impatient(browser)
    await signUp(page, { email: uniqueEmail('lost-no') })
    const lost = await lose(page, /\/interactions\/[^/]+$/, 'DELETE')
    await page.getByRole('button', { name: 'Cancel' }).click()
    await expect(page.locator('#error')).toHaveText('access_denied')
    expect(lost).toEqual([200])
  })

  test('the link that proves an address says that it is proven, also when it is opened again', async ({ browser }) => {
    const page = await impatient(browser)
    const email = uniqueEmail('lost-proof')
    await signUp(page, { email })
    await page.getByRole('button', { name: 'Allow' }).click()
    await mockClaims(page)
    const { link } = await emailFor(page.request, email, 'verify')
    const verified = page.getByRole('heading', { name: 'Your email address is verified' })
    const lost = await lose(page, /\/emailproof$/)
    await page.goto(link)
    await expect(verified).toBeVisible()
    expect(lost).toEqual([201])
    // From the address without its link, as history has it, and by the link in the email.
    await page.reload()
    await expect(verified).toBeVisible()
    await page.goto(link)
    await expect(verified).toBeVisible()
  })

  test('with no signal at all there is a button to try again, which does', async ({ browser }) => {
    const page = await impatient(browser)
    const email = uniqueEmail('lost-all')
    await signUp(page, { email })
    await page.getByRole('button', { name: 'Allow' }).click()
    await mockClaims(page)
    const { link } = await emailFor(page.request, email, 'verify')
    // Neither done nor heard.
    let off = true
    await page.route(/\/(emailproof|accounts\/me)$/, (route) => (off ? new Promise<void>(() => undefined) : route.fallback()))
    await page.goto(link)
    await expect(page.getByRole('heading', { name: 'We could not finish verifying your address' })).toBeVisible()
    await expect(page.getByRole('main')).toContainText('No answer came, so it is not known whether this got through.')
    await expect(page.getByRole('main')).not.toContainText('We could not verify your address')
    off = false
    await page.getByRole('button', { name: 'Try Again' }).click()
    await expect(page.getByRole('heading', { name: 'Your email address is verified' })).toBeVisible()
  })

  test('a link that is not whole, or none, is said to be no good, in words', async ({ browser }) => {
    const page = await impatient(browser)
    const email = uniqueEmail('lost-part')
    await signUp(page, { email })
    await page.getByRole('button', { name: 'Allow' }).click()
    await mockClaims(page)
    for (const path of ['/verify-email?token=abc', '/verify-email']) {
      await page.goto(path)
      await expect(page.getByRole('heading', { name: 'We could not verify your address' })).toBeVisible()
      await expect(page.getByRole('main')).toContainText('You can send a new link from your account.')
      await expect(page.getByRole('main')).not.toContainText(/expected|characters/)
    }
    // Which they opened before they signed in here is another's by then, or theirs: the account says how it stands.
    await page.getByRole('main').getByText('Go to Your Account').click()
    await expect(page.getByRole('button', { name: 'Verify Address' })).toBeVisible()
  })

  test('the sign-in link with no signal can be tried again, and works then', async ({ browser, request }) => {
    test.setTimeout(90_000)
    const email = uniqueEmail('lost-link')
    await existingPerson(browser, request, { email, name: 'Back Again' })
    const page = await impatient(browser)
    await startSignIn(page)
    await giveEmail(page, email)
    await expect(page.getByRole('heading', { name: 'Check your email' })).toBeVisible()
    const { link } = await emailFor(request, email)
    let off = true
    await page.route(/\/interactions\/[^/]+\/login$/, (route) => (off ? new Promise<void>(() => undefined) : route.fallback()))
    await page.goto(link)
    await expect(page.getByRole('main')).toContainText('No answer came')
    off = false
    await page.getByRole('button', { name: 'Try Again' }).click()
    await skipPasskey(page)
    expect(await mockClaims(page)).toMatchObject({ email })
  })

  test('a step that was done in another tab is gone on from', async ({ browser, request }) => {
    test.setTimeout(90_000)
    const email = uniqueEmail('two-codes')
    await existingPerson(browser, request, { email, name: 'Two Tabs' })
    const page = await impatient(browser)
    await startSignIn(page)
    await giveEmail(page, email)
    await expect(page.getByRole('heading', { name: 'Check your email' })).toBeVisible()
    const other = await page.context().newPage()
    await other.goto(page.url())
    await giveCode(other, request, email)
    await expect(other.getByRole('heading', { name: 'Sign in faster next time' })).toBeVisible()
    // The same code, which worked there and so is used up.
    await giveCode(page, request, email)
    await nothingIsWrong(page)
    await skipPasskey(page)
    expect(await mockClaims(page)).toMatchObject({ email })
  })

  test('a sign-in that was finished in another tab is said to be over', async ({ browser }) => {
    const page = await impatient(browser)
    await startSignIn(page)
    await giveEmail(page, uniqueEmail('two-tabs'))
    await skipPasskey(page)
    const other = await page.context().newPage()
    await other.goto(page.url())
    await skipPasskey(other)
    await introduce(other, 'Two Tabs')
    await expect(other.getByRole('heading', { name: 'Share with Mock Service?' })).toBeVisible()
    // The same form is still open here.
    await introduce(page, 'Two Tabs')
    await expect(page.getByRole('heading', { name: 'This sign-in has ended' })).toBeVisible()
    // Which stops nothing there.
    await other.getByRole('button', { name: 'Allow' }).click()
    await mockClaims(other)
  })
})

/**
 * The sign-in is one for the whole browser, and an answer that was lost may
 * have signed somebody in: whoever goes on is told whose it is by then.
 */
test.describe('whose sign-in it is', () => {
  const whose = (page: Page) => page.getByRole('heading', { name: 'Who is signing in?' })
  const main = (page: Page) => page.getByRole('main')
  /** From now on what is sent is done, and nothing is heard of it or of anything else. Gives the way back. */
  const noSignal = async (page: Page) => {
    let off = true
    await page.route(/\/interactions\//, async (route) => {
      if (!off) return route.fallback()
      if (route.request().method() !== 'GET') await route.fetch()
      await new Promise<void>(() => undefined)
    })
    return () => (off = false)
  }
  /** Signs up with a mistake in the address, and hears nothing of it. */
  const mistyped = async (browser: Browser) => {
    const page = await impatient(browser)
    await startSignIn(page)
    await expectSignInPage(page)
    const slip = uniqueEmail('adda')
    const back = await noSignal(page)
    await giveEmail(page, slip)
    await expect(main(page)).toContainText('No answer came')
    back()
    return { page, slip }
  }
  /** Signs up with a passkey, as far as the page that asks for a name. Gives what the device keeps of it. */
  const signUpWithPasskey = async (browser: Browser, email: string) => {
    const page = await (await browser.newContext()).newPage()
    const device = await VirtualAuthenticator.attach(page)
    await startSignIn(page)
    await giveEmail(page, email)
    const add = page.getByRole('button', { name: 'Add a Passkey' })
    await expect(page.getByRole('heading', { name: /Welcome|Sign in faster next time/ })).toBeVisible()
    if (await add.isVisible()) await add.click()
    await expect(page.getByRole('heading', { name: 'Welcome' })).toBeVisible()
    const [credential] = await device.credentials()
    return { page, credential }
  }
  /** Somebody with an account and a passkey, and what their device keeps of it. */
  const withPasskey = async (browser: Browser, email: string) => {
    const { page, credential } = await signUpWithPasskey(browser, email)
    await introduce(page, 'Ben Bee')
    await page.getByRole('button', { name: 'Allow' }).click()
    await mockClaims(page)
    await page.context().close()
    return credential
  }
  /** This device would give a passkey to the email field with nobody asking. */
  const onlyWhenAsked = (page: Page) =>
    page.addInitScript(() => Object.defineProperty(PublicKeyCredential, 'isConditionalMediationAvailable', { value: async () => false }))

  test('a mistake in the address is told of, and starting again leaves nothing to whoever has that one', async ({ browser, request }) => {
    test.setTimeout(120_000)
    const { page, slip } = await mistyped(browser)
    const before = page.url()
    const email = uniqueEmail('ada')
    await giveEmail(page, email)
    await expect(whose(page)).toBeVisible()
    await expect(main(page)).toContainText(`You entered ${email}, but this sign-in is for ${slip}.`)
    await expect(page).toHaveTitle(/^(?!.*@)/)
    await page.getByRole('button', { name: 'Start Again' }).click()
    await expectSignInPage(page)
    expect(page.url()).not.toBe(before)
    expect(await ask(`select id from id_accounts where email = '${slip}'`)).toEqual([])

    await giveEmail(page, email)
    await expect(page.getByRole('heading', { name: 'Sign in faster next time' })).toBeVisible()
    await expect(main(page)).toContainText(`Signed in as ${email}.`)
    await skipPasskey(page)
    await expect(page.getByRole('heading', { name: 'Welcome' })).toBeVisible()
    await expect(main(page)).toContainText(`Signed in as ${email}.`)
    await introduce(page, 'Ada Real Lovelace')
    await page.getByRole('button', { name: 'Allow' }).click()
    // The address is told once it is proven, as ever.
    expect(await mockClaims(page)).toMatchObject({ email: null, name: 'Ada Real Lovelace' })
    expect(await ask(`select legal_name from id_accounts where email = '${email}'`)).toEqual([{ legal_name: 'Ada Real Lovelace' }])

    // Whoever has the other address is nobody here.
    const other = await (await browser.newContext()).newPage()
    await startSignIn(other)
    await giveEmail(other, slip)
    await skipPasskey(other)
    await expect(other.getByLabel('Legal Name')).toHaveValue('')
    expect(await emailsTo(request, slip)).toBe(0)
  })

  test('going on is for them to say, and so is another address on each page after that', async ({ browser }) => {
    test.setTimeout(90_000)
    const { page, slip } = await mistyped(browser)
    await giveEmail(page, uniqueEmail('ada'))
    await page.getByRole('button', { name: `Go On as ${slip}` }).click()
    await expect(main(page)).toContainText(`Signed in as ${slip}.`)
    // The question comes once.
    await skipPasskey(page)
    await expect(page.getByRole('heading', { name: 'Welcome' })).toBeVisible()
    await expect(main(page)).toContainText(`Signed in as ${slip}.`)

    // Its answer is lost as well, which is no reason to be stuck.
    await lose(page, /\/interactions\/[^/]+\/login$/, 'DELETE')
    await page.getByRole('button', { name: 'Use a Different Email' }).click()
    await expectSignInPage(page)
    expect(await ask(`select id from id_accounts where email = '${slip}'`)).toEqual([])

    // And from the page before that.
    const email = uniqueEmail('ada')
    await giveEmail(page, email)
    await expect(page.getByRole('heading', { name: 'Sign in faster next time' })).toBeVisible()
    await page.getByRole('button', { name: 'Use a Different Email' }).click()
    await expectSignInPage(page)
    await giveEmail(page, email)
    await skipPasskey(page)
    await introduce(page, 'Ada Lovelace')
    await page.getByRole('button', { name: 'Allow' }).click()
    expect(await mockClaims(page)).toMatchObject({ name: 'Ada Lovelace' })
  })

  test('nobody goes on as whoever signed in to it in another tab, which can do nothing for them after', async ({ browser, request }) => {
    test.setTimeout(120_000)
    const ben = uniqueEmail('ben')
    await existingPerson(browser, request, { email: ben, name: 'Ben Bee' })
    const his = await impatient(browser)
    await startSignIn(his)
    await expectSignInPage(his)
    const hers = await his.context().newPage()
    await hers.goto(his.url())
    await expectSignInPage(hers)
    await giveEmail(his, ben)
    await giveCode(his, request, ben)
    await expect(his.getByRole('heading', { name: 'Sign in faster next time' })).toBeVisible()

    const ada = uniqueEmail('ada')
    await giveEmail(hers, ada)
    await expect(whose(hers)).toBeVisible()
    await expect(main(hers)).toContainText(`You entered ${ada}, but this sign-in is for ${ben}.`)
    await hers.getByRole('button', { name: 'Start Again' }).click()
    await expectSignInPage(hers)
    await giveEmail(hers, ada)
    await skipPasskey(hers)
    await expect(main(hers)).toContainText(`Signed in as ${ada}.`)

    // What is still open in his is neither his any more nor hers.
    await his.getByRole('button', { name: 'Use a Different Email' }).click()
    await expect(his.getByRole('heading', { name: 'This sign-in has ended' })).toBeVisible()
    await introduce(hers, 'Ada Lovelace')
    await hers.getByRole('button', { name: 'Allow' }).click()
    expect(await mockClaims(hers)).toMatchObject({ name: 'Ada Lovelace' })
    expect(await ask(`select email, legal_name from id_accounts where email in ('${ada}', '${ben}') order by email`)).toEqual([
      { email: ada, legal_name: 'Ada Lovelace' },
      { email: ben, legal_name: 'Ben Bee' },
    ])
  })

  test('an account that somebody came in to since stays, also once they have signed out, on the same device and on another', async ({ browser }) => {
    test.setTimeout(150_000)
    for (const same of [true, false]) {
      const email = uniqueEmail('since')
      const { page, credential } = await signUpWithPasskey(browser, email)
      const there = await (same ? page.context() : await browser.newContext()).newPage()
      await (await VirtualAuthenticator.attach(there)).add(credential)
      await onlyWhenAsked(there)
      const comeIn = async () => {
        await startSignIn(there)
        await there.getByRole('button', { name: 'Sign In With a Passkey' }).click()
      }
      await comeIn()
      await introduce(there, 'Syd Since')
      await there.getByRole('button', { name: 'Allow' }).click()
      const { sub } = await mockClaims(there)
      // What they share goes on when they sign out, so that is taken back before it.
      await there.goto('/account/sharing')
      await there.getByRole('main').getByRole('button', { name: 'Remove Access' }).click()
      await there.getByRole('alertdialog').getByRole('button', { name: 'Remove Access' }).click()
      await expect(there.getByText('You have not signed in to any services yet.')).toBeVisible()
      await there.goto(`${MOCK}/logout`)
      await there.getByRole('button', { name: 'Sign Out' }).click()
      await expect(there.locator('#signed-out')).toBeVisible()
      // Nothing but the passkey says so any more.
      expect(await ask(`select id from id_sessions where account_id = '${sub}' union all select id from id_grants where account_id = '${sub}'`)).toEqual([])

      await expect(main(page)).toContainText(`Signed in as ${email}.`)
      await page.getByRole('button', { name: 'Use a Different Email' }).click()
      await expectSignInPage(page)
      expect(await ask(`select legal_name from id_accounts where id = '${sub}'`)).toEqual([{ legal_name: 'Syd Since' }])
      await comeIn()
      await there.getByRole('button', { name: 'Allow' }).click()
      expect(await mockClaims(there)).toMatchObject({ sub, name: 'Syd Since' })
      await page.context().close()
    }
  })

  test('nobody is asked who opened the link after they typed the code, or opened it twice; and an old tab says that it has ended', async ({ browser, request }) => {
    test.setTimeout(120_000)
    const email = uniqueEmail('twice')
    await existingPerson(browser, request, { email, name: 'Tia Twice' })
    const page = await impatient(browser)
    const again = async (link: string) => {
      const tab = await page.context().newPage()
      await tab.goto(link)
      await expect(tab.getByRole('heading', { name: 'Sign in faster next time' })).toBeVisible()
      await expect(main(tab)).toContainText(`Signed in as ${email}.`)
      return tab
    }
    const ended = async (tab: Page) => {
      await tab.getByRole('button', { name: 'Not Now' }).click()
      await expect(tab.getByRole('heading', { name: 'This sign-in has ended' })).toBeVisible()
      await expect(tab.locator('body')).not.toContainText(/went wrong|invalid_request/)
      expect(new URL(tab.url()).search).toBe('')
    }
    await startSignIn(page)
    await giveEmail(page, email)
    const first = await emailFor(request, email)
    await giveCode(page, request, email)
    await expect(main(page)).toContainText(`Signed in as ${email}.`)
    const tab = await again(first.link)
    // Started again in one tab: there is nothing to go on with in the other.
    await tab.getByRole('button', { name: 'Use a Different Email' }).click()
    await expectSignInPage(tab)
    await ended(page)

    await giveEmail(tab, email)
    await expect(tab.getByRole('heading', { name: 'Check your email' })).toBeVisible()
    await expect.poll(async () => (await emailFor(request, email)).link).not.toBe(first.link)
    const { link } = await emailFor(request, email)
    const [one, two] = [await again(link), await again(link)]
    await skipPasskey(two)
    expect(await mockClaims(two)).toMatchObject({ email })
    // Finished in one tab: the same.
    await ended(one)
  })

  test('nor as whoever’s passkey was used before, or whose link was opened', async ({ browser, request }) => {
    test.setTimeout(120_000)
    const ben = uniqueEmail('ben')
    const page = await impatient(browser)
    await (await VirtualAuthenticator.attach(page)).add(await withPasskey(browser, ben))
    await onlyWhenAsked(page)
    const usePasskey = async () => {
      await startSignIn(page)
      await expectSignInPage(page)
      const back = await noSignal(page)
      // The answer to the question before it is needed: only the one to signing in is lost.
      await page.route(/\/passkeychallenge$/, async (route) => route.fulfill({ response: await route.fetch() }))
      await page.getByRole('button', { name: 'Sign In With a Passkey' }).click()
      await expect(main(page)).toContainText('No answer came')
      back()
    }
    await usePasskey()
    const ada = uniqueEmail('ada')
    await giveEmail(page, ada)
    await expect(main(page)).toContainText(`You entered ${ada}, but this sign-in is for ${ben}.`)
    await page.getByRole('button', { name: 'Start Again' }).click()
    await expectSignInPage(page)

    // With nothing entered, there is nothing to say that it isn't theirs; but they are told.
    await usePasskey()
    await page.getByRole('button', { name: 'Sign In With a Passkey' }).click()
    await expect(whose(page)).toBeVisible()
    await expect(main(page)).toContainText(`This sign-in is for ${ben}.`)
    await expect(main(page)).not.toContainText('You entered')
    // Also where the page is opened anew, as there would be no other to say it.
    await page.reload()
    await expect(main(page)).toContainText(`This sign-in is for ${ben}.`)
    await page.getByRole('button', { name: `Go On as ${ben}` }).click()
    expect(await mockClaims(page)).toMatchObject({ name: 'Ben Bee' })

    // By a link in an email to somebody else than who is signed in by now.
    const cleo = uniqueEmail('cleo')
    await existingPerson(browser, request, { email: cleo, name: 'Cleo Cee' })
    const other = await impatient(browser)
    await startSignIn(other)
    await giveEmail(other, cleo)
    await expect(other.getByRole('heading', { name: 'Check your email' })).toBeVisible()
    const { link } = await emailFor(request, cleo)
    const tab = await other.context().newPage()
    await tab.goto(other.url())
    await tab.getByRole('button', { name: 'Use a Different Email' }).click()
    const dora = uniqueEmail('dora')
    await giveEmail(tab, dora)
    await expect(main(tab)).toContainText(`Signed in as ${dora}.`)
    await other.goto(link)
    await expect(main(other)).toContainText(`Signed in as ${dora}.`)
  })

  test('another code that was sent meanwhile is said to be, and takes the place of the one they typed', async ({ browser, request }) => {
    test.setTimeout(120_000)
    const email = uniqueEmail('lost-again')
    await existingPerson(browser, request, { email, name: 'Back Again' })
    const page = await impatient(browser)
    await startSignIn(page)
    await giveEmail(page, email)
    await expect(page.getByRole('heading', { name: 'Check your email' })).toBeVisible()
    const other = await page.context().newPage()
    await other.goto(page.url())
    const again = other.getByRole('button', { name: 'Send Again', exact: true })
    await expect(again).toBeEnabled({ timeout: 40_000 })
    await again.click()
    await expect(other.getByText('Sent. The code in the new email replaces the old one.').first()).toBeVisible()

    // Neither done nor heard, once.
    let off = true
    await page.route(/\/login$/, (route) => (off ? new Promise<void>(() => undefined) : route.fallback()))
    await giveCode(page, request, email)
    await expect(page.getByText('Sent. The code in the new email replaces the old one.').first()).toBeVisible()
    await expect(page.getByRole('button', { name: 'Continue' })).toBeEnabled()
    off = false
    await giveCode(page, request, email)
    await skipPasskey(page)
    expect(await mockClaims(page)).toMatchObject({ email })
  })

  test('a Cancel that comes after they said yes changes nothing, and they are taken on', async ({ browser }) => {
    const page = await impatient(browser)
    await signUp(page, { email: uniqueEmail('lost-late'), name: 'Late No' })
    const back = await noSignal(page)
    await page.getByRole('button', { name: 'Allow' }).click()
    await expect(main(page)).toContainText('No answer came')
    back()
    await page.getByRole('button', { name: 'Cancel' }).click()
    expect(await mockClaims(page)).toMatchObject({ name: 'Late No' })
  })
})

test.describe('in their account, where only the answer was lost', () => {
  const inAccount = async (browser: Browser, path: string) => {
    const page = await impatient(browser)
    const email = uniqueEmail('lost-own')
    await signUp(page, { email, name: 'Kay Lost' })
    await page.getByRole('button', { name: 'Allow' }).click()
    await mockClaims(page)
    await verifyEmail(page, page.request, email)
    await VirtualAuthenticator.attach(page)
    await page.goto(path)
    await expect(page.locator('main [aria-busy=true]')).toHaveCount(0)
    return page
  }
  const says = (page: Page, text: string | RegExp) => expect(page.getByRole('region', { name: 'Notifications' }).getByText(text).first()).toBeVisible()

  test('a passkey that was added is in the list, and one that was removed is not', async ({ browser }) => {
    test.setTimeout(90_000)
    const page = await inAccount(browser, '/account/passkeys')
    const main = page.getByRole('main')
    const lost = await lose(page, /\/passkeys$/)
    await main.getByRole('button', { name: 'Add a Passkey' }).click()
    await expect(main.getByRole('listitem')).toHaveCount(1)
    expect(lost).toEqual([201])
    await nothingIsWrong(page)
    await expect(main).not.toContainText('No passkeys yet')

    // Added again on the same device, it is said in words of ours that there is one.
    await main.getByRole('button', { name: 'Add a Passkey' }).click()
    await expect(main).toContainText('This device already has a passkey for your account.')
    await expect(main.getByRole('listitem')).toHaveCount(1)

    await lose(page, /\/passkeys\/[^/]+$/, 'DELETE')
    await main.getByRole('button', { name: 'Remove' }).click()
    const sure = page.getByRole('alertdialog')
    await sure.getByRole('button', { name: 'Remove Passkey' }).click()
    await expect(page.getByText('No answer came').first()).toBeVisible()
    // They answered the question, so its window closes by itself once the time is up. What is known is said beside the passkey.
    await expect(sure).toBeHidden()
    await main.getByRole('button', { name: 'Remove' }).click()
    await sure.getByRole('button', { name: 'Remove Passkey' }).click()
    await expect(main).toContainText('No passkeys yet')
  })

  test('details that were saved are said to be, and never that nothing was', async ({ browser }) => {
    const page = await inAccount(browser, '/account')
    const save = page.getByRole('button', { name: 'Save Details' })
    const lost = await lose(page, /\/accounts\/me$/, 'PATCH')
    await page.getByLabel('Preferred Name').fill('Kay L.')
    await page.getByLabel('Phone Number').fill('+1 555 010 0000')
    await save.click()
    await says(page, 'Saved.')
    expect(lost).toEqual([200])
    await nothingIsWrong(page)
    await expect(page.getByLabel('Preferred Name')).toHaveValue('Kay L.')

    // Nor where even that can't be looked up: saved again, it is.
    let off = true
    await page.route(/\/accounts\/me$/, async (route) => {
      if (!off) return route.fallback()
      await route.fetch()
    })
    await page.getByLabel('Preferred Name').fill('Kay Lo.')
    await save.click()
    const alert = page.getByRole('main').getByRole('alert')
    await expect(alert).toContainText('No answer came, so it is not known whether this got through.', { timeout: 10_000 })
    await expect(alert).not.toContainText('Couldn\'t save')
    off = false
    await save.click()
    await expect(alert).toHaveCount(0)
    await expect(page.getByLabel('Preferred Name')).toHaveValue('Kay Lo.')
    expect((await (await page.request.get('/api/v1alpha1/accounts/me')).json()).spec).toMatchObject({ preferredName: 'Kay Lo.', phoneNumber: '+1 555 010 0000' })
  })
})
