import { expect, test, type Browser, type Page } from '@playwright/test'
import type { Account, MockMessageList } from '@fairgarden/id/lib/api/schemas'
import { giveRoles, inEnglish, lockedBy, mockClaims, MOCK, scope, signUp, startJoining, uniqueEmail, verifyEmail } from './fixtures'

/**
 * What the address of somebody's page has for them: made of the name they go
 * by once they start to join with an address that is theirs, never of their
 * legal name without their yes, and never somebody else's.
 * The names here are nobody else's in the run: a username is for good.
 */

/** Some letters that nobody has had: “Maya Qwkzvb” is one person's. */
const letters = (count = 7) => Array.from({ length: count }, () => 'bcdfghjklmnpqrstvwxz'[Math.floor(Math.random() * 20)]).join('')
const capital = (word: string) => word[0].toUpperCase() + word.slice(1)

/** Somebody new, signed in, in a browser of their own, with an account and its first service. */
const newcomer = async (browser: Browser, name: string, preferredName?: string) => {
  const page = await (await browser.newContext()).newPage()
  const email = uniqueEmail('named')
  await signUp(page, { email, name, preferredName })
  await page.getByRole('button', { name: 'Allow' }).click()
  return { page, email, claims: await mockClaims(page) }
}
/** One who has proven their address since, and started to join. */
const somebody = async (browser: Browser, name: string, preferredName?: string) => {
  const { page, email } = await newcomer(browser, name, preferredName)
  await startJoining(page)
  await verifyEmail(page, page.request, email)
  return { page, email, claims: await claimsNow(page) }
}
/** Whoever may check a name here, and so may give somebody a username. */
const officer = async (browser: Browser, name = 'Olu Officer') => {
  const one = await somebody(browser, name)
  await giveRoles(one.page, ['officers'])
  return one
}
/** What a service is told the next time. */
const claimsNow = async (page: Page) => {
  await page.goto(`${MOCK}/login?scope=${encodeURIComponent('openid email profile')}`)
  return mockClaims(page)
}
const api = async (page: Page, method: 'get' | 'post' | 'patch' | 'delete', path: string, data?: unknown) => {
  const answer = await page.request[method](`/api/v1alpha1/${path}`, data === undefined ? {} : { data })
  return { code: answer.status(), body: await answer.json().catch(() => null) }
}
const askFor = async (page: Page): Promise<string> => {
  const { code, body } = await api(page, 'post', 'detailrequests', { spec: { detail: 'Username' } })
  expect(code).toBe(201)
  return body.metadata.name
}

/** Lock the name somebody goes by, as whoever makes the name tags does. */
const tag = async (page: Page, person: string) => {
  const { code, body } = await api(page, 'post', 'detaillocks', { spec: { detail: 'PreferredName', username: person.toLowerCase().replaceAll(' ', '-'), person } })
  expect(code).toBe(201)
  return body
}

const row = (page: Page) => page.getByRole('group', { name: 'Username' })
const dialog = (page: Page) => page.getByRole('dialog', { name: 'Username' })
const button = (page: Page, name: string) => row(page).getByRole('button', { name })
const says = (page: Page, text: string | RegExp) => expect(page.getByRole('region', { name: 'Notifications' }).getByText(text).first()).toBeVisible()
/** How it stands, once that is known. */
const stands = async (page: Page, text: string | RegExp) => {
  await expect(page.locator('main [aria-busy=true]')).toHaveCount(0)
  await expect(row(page)).toContainText(text)
}
/** What is said about it, under it. */
const said = (page: Page) => row(page).locator('p')

test.describe('a username', () => {
  test('is made of the name somebody goes by, follows it, is there again as they go back, and services are told the one in use', async ({ browser }) => {
    const last = capital(letters())
    const { page, claims: first } = await somebody(browser, `Maya ${capital(letters())}`, `Zoë ${last}`)
    expect(first).toMatchObject({ nickname: `Zoë ${last}`, preferred_username: `zoe-${last.toLowerCase()}` })
    // It is among what they agree to share, before they do, where a service asks again.
    await page.goto(`${MOCK}/login?prompt=consent&scope=${encodeURIComponent('openid email profile')}`)
    await expect(page.getByRole('main')).toContainText('Your name and username, and how to address you')
    await expect(page.getByRole('main')).toContainText(`zoe-${last.toLowerCase()}`)
    await page.getByRole('button', { name: 'Allow' }).click()
    await mockClaims(page)

    await page.goto('/account')
    await stands(page, `zoe-${last.toLowerCase()}`)
    await expect(said(page)).toHaveText(/changes with it\.$/)
    // As they type, what it would be; and nothing under it moves.
    const next = page.getByLabel('Phone Number')
    const at = await next.boundingBox()
    await page.getByLabel('Preferred Name').fill(`Mai ${last}`)
    await expect(row(page)).toContainText(`mai-${last.toLowerCase()}`)
    await expect(row(page)).toContainText('Once you save, if nobody has it')
    expect(await next.boundingBox()).toEqual(at)
    // Without it, the legal one is only what it would be: they are asked before it is used.
    await page.getByLabel('Preferred Name').fill('')
    await stands(page, 'Not in use')
    await expect(said(page)).toHaveText(/^This would show your legal name/)
    await page.getByLabel('Preferred Name').fill(`Mai ${last}`)
    await page.getByRole('button', { name: 'Save Details' }).click()
    await says(page, 'Saved.')
    await expect(row(page)).not.toContainText('Once you save')
    expect((await claimsNow(page)).preferred_username).toBe(`mai-${last.toLowerCase()}`)

    expect((await api(page, 'patch', 'accounts/me', { spec: { preferredName: `Zoë ${last}` } })).body.status.username).toBe(`zoe-${last.toLowerCase()}`)
    const claims = await claimsNow(page)
    expect(claims.preferred_username).toBe(`zoe-${last.toLowerCase()}`)
    // A service is told of no other: it keeps its own old links.
    expect(JSON.stringify(claims)).not.toContain('mai-')
  })

  test('shows a legal name only once they say that it may, and no longer once it is another', async ({ browser }) => {
    const last = capital(letters())
    const { page, claims } = await somebody(browser, `Lena ${last}`)
    expect(claims).toMatchObject({ name: `Lena ${last}` })
    expect(claims).not.toHaveProperty('preferred_username')

    await page.goto('/account')
    await stands(page, 'Not in use')
    await expect(row(page)).toContainText(`lena-${last.toLowerCase()}`)
    await expect(said(page)).toHaveText('This would show your legal name to anybody who has the address of your page or sees your name tag.')
    // Another name is typed in the field over it.
    await button(page, 'Use Another Name').click()
    await expect(page.getByLabel('Preferred Name')).toBeFocused()

    await button(page, 'Use It').click()
    await expect(dialog(page)).toContainText(`Your username would be “lena-${last.toLowerCase()}”.`)
    await expect(dialog(page)).toContainText('This shows your legal name.')
    // To look at it says yes to nothing.
    await page.keyboard.press('Escape')
    await expect(dialog(page)).toHaveCount(0)
    await expect(button(page, 'Use It')).toBeFocused()
    expect(await claimsNow(page)).not.toHaveProperty('preferred_username')

    await page.goto('/account')
    await button(page, 'Use It').click()
    await dialog(page).getByRole('button', { name: 'Use My Legal Name' }).click()
    await says(page, `Your username is “lena-${last.toLowerCase()}”.`)
    await expect(row(page)).not.toContainText('Not in use')
    expect((await claimsNow(page)).preferred_username).toBe(`lena-${last.toLowerCase()}`)

    // A preferred name taken away, or another legal name, and they are asked again.
    const other = capital(letters())
    const status = async (spec: unknown) => (await api(page, 'patch', 'accounts/me', { spec })).body.status as Account['status']
    expect(await status({ legalName: `Lena ${other}` })).toMatchObject({ username: null, usernameHeld: { reason: 'LegalName', username: `lena-${other.toLowerCase()}` } })
    expect(await status({ preferredName: `Lee ${other}` })).toMatchObject({ username: `lee-${other.toLowerCase()}` })
    expect(await status({ preferredName: null })).toMatchObject({ username: null, usernameHeld: { reason: 'LegalName' } })
    expect(await claimsNow(page)).not.toHaveProperty('preferred_username')
  })

  test('that is somebody else’s stops nobody, says no more of whose, and can be settled each way there is', async ({ browser }) => {
    test.slow()
    const [first, last] = [capital(letters()), capital(letters(6))]
    const initial = last[0]
    const user = first.toLowerCase()
    const theirs = `${user}-${initial.toLowerCase()}`
    const one = await somebody(browser, `${first} ${capital(letters())}`, `${first} ${initial}.`)
    expect(one.claims.preferred_username).toBe(theirs)

    // Somebody else goes by the same: they sign up, allow, and are signed in as anybody.
    const { page, claims } = await somebody(browser, `${first} Jo ${last}`, `${first} ${initial}.`)
    expect(claims).toMatchObject({ name: `${first} ${initial}.`, nickname: `${first} ${initial}.` })
    expect(claims).not.toHaveProperty('preferred_username')
    await page.goto('/account')
    await stands(page, 'Taken')
    await expect(said(page)).toHaveText('Somebody already goes by this name, so choose what sets yours apart.')
    await expect(page.getByRole('main')).not.toContainText(one.email)

    await button(page, 'Get a Username').click()
    const settle = dialog(page)
    await expect(settle).toContainText(`Somebody already goes by “${theirs}”`)
    // In this order, each with what it comes to.
    await expect(settle.getByRole('radio')).toHaveCount(4)
    const ways = ['A middle initial', 'More of your last name', 'Another name people call you', 'Ask whoever checks details here']
    for (const [index, way] of ways.entries()) await expect(settle.getByRole('radio').nth(index)).toHaveAccessibleName(way)
    await expect(settle).toContainText(`You go by “${first} J. ${initial}.”, and your username is “${user}-j-${initial.toLowerCase()}”.`)
    const save = settle.getByRole('button', { name: 'Save Name' })
    await save.click()
    await expect(settle.getByText('Choose one.')).toBeVisible()

    // Nothing in it is a digit's, or a word beside a name: what is typed is a name, by the rules for one.
    await settle.getByRole('radio', { name: ways[2] }).click()
    const name = settle.getByLabel('Preferred Name')
    await save.click()
    await expect(settle.getByText('Enter a name people call you.')).toBeVisible()
    await name.fill(`${first}  ${initial}`)
    await save.click()
    await expect(settle.getByText(`This still makes “${theirs}”. Add a letter or two.`)).toBeVisible()
    await expect(name).toHaveValue(`${first}  ${initial}`)
    // Another that is taken changes no name, and what they typed stays.
    const third = `${first} ${capital(letters())}`
    await somebody(browser, 'Nobody Special', third)
    await name.fill(third)
    await expect(settle).toContainText(`your username is “${third.toLowerCase().replace(' ', '-')}”`)
    await save.click()
    await expect(settle.getByText(`Somebody already goes by “${third.toLowerCase().replace(' ', '-')}” too. Try something else.`, { exact: true })).toBeVisible()
    await expect(name).toHaveValue(third)
    expect((await api(page, 'get', 'accounts/me')).body.spec.preferredName).toBe(`${first} ${initial}.`)

    await settle.getByRole('radio', { name: ways[1] }).click()
    await settle.getByLabel('Last Name, or Part of It').fill(last.slice(0, 3))
    await expect(settle).toContainText(`your username is “${user}-${last.slice(0, 3).toLowerCase()}”`)
    // Going to another way and back loses nothing.
    await settle.getByRole('radio', { name: ways[0] }).click()
    await expect(settle.getByRole('textbox', { name: 'Middle Initial' })).toHaveValue('J')
    await settle.getByRole('radio', { name: ways[1] }).click()
    await expect(settle.getByLabel('Last Name, or Part of It')).toHaveValue(last.slice(0, 3))
    await save.click()
    await says(page, `Your username is “${user}-${last.slice(0, 3).toLowerCase()}”.`)
    // Shortened, as they write it themselves: “Maya Ort.”
    await expect(page.getByLabel('Preferred Name')).toHaveValue(`${first} ${last.slice(0, 3)}.`)
    await stands(page, `${user}-${last.slice(0, 3).toLowerCase()}`)
    expect((await claimsNow(page)).preferred_username).toBe(`${user}-${last.slice(0, 3).toLowerCase()}`)

    // By an initial, and by all of it with a yes.
    const [third1, fourth] = [await somebody(browser, `${first} Kai ${last}`, `${first} ${initial}.`), await somebody(browser, `${first} ${last}`, `${first} ${initial}.`)]
    await third1.page.goto('/account')
    await button(third1.page, 'Get a Username').click()
    await dialog(third1.page).getByRole('radio', { name: ways[0] }).click()
    await dialog(third1.page).getByRole('button', { name: 'Save Name' }).click()
    await stands(third1.page, `${user}-k-${initial.toLowerCase()}`)
    await expect(third1.page.getByLabel('Preferred Name')).toHaveValue(`${first} K. ${initial}.`)
    await fourth.page.goto('/account')
    await button(fourth.page, 'Get a Username').click()
    await dialog(fourth.page).getByRole('radio', { name: ways[1] }).click()
    // All of it is their legal name: not without a yes, said for what it is.
    await dialog(fourth.page).getByLabel('Last Name, or Part of It').fill(last.slice(0, 4))
    await expect(dialog(fourth.page)).not.toContainText('This shows your legal name.')
    await dialog(fourth.page).getByLabel('Last Name, or Part of It').fill(last)
    await expect(dialog(fourth.page)).toContainText('This shows your legal name.')
    await dialog(fourth.page).getByRole('button', { name: 'Use My Legal Name' }).click()
    await stands(fourth.page, `${user}-${last.toLowerCase()}`)
    expect((await claimsNow(fourth.page)).preferred_username).toBe(`${user}-${last.toLowerCase()}`)
  })

  test('is said to be taken as a name is saved, which is saved all the same; also one from an account that is gone, and a page’s own name', async ({ browser }) => {
    const last = capital(letters())
    const gone = await somebody(browser, 'Nobody Here', `Rana ${last}`)
    expect(gone.claims.preferred_username).toBe(`rana-${last.toLowerCase()}`)
    // They go by another by now: it stays theirs.
    await api(gone.page, 'patch', 'accounts/me', { spec: { preferredName: `Rana ${capital(letters())}` } })
    const { page } = await somebody(browser, 'Somebody Else')
    await page.goto('/account')
    for (const name of [`Rana ${last}`, 'Settings']) {
      await page.getByLabel('Preferred Name').fill(name)
      await page.getByRole('button', { name: 'Save Details' }).click()
      await says(page, 'Somebody already goes by that name, so you have no username yet. See “Username” on this page.')
      await stands(page, 'Taken')
      expect(await claimsNow(page)).toMatchObject({ name })
      await page.goto('/account')
    }
    expect(await claimsNow(page)).not.toHaveProperty('preferred_username')
  })

  test('is asked for, taken back, turned down and given, by the rules for any other', async ({ browser }) => {
    test.slow()
    const first = capital(letters())
    const user = first.toLowerCase()
    await somebody(browser, 'Nobody Special', `${first} O.`)
    const maya = await somebody(browser, `${first} Ortega`, `${first} O.`)
    const { page } = maya
    const { page: checks } = await officer(browser)
    const sent = async () => ((await (await page.request.get('/api/v1alpha1/mockmessages')).json()) as MockMessageList).items.filter(({ spec }) => spec.to === maya.email && spec.subject.startsWith('Your Test Garden account'))

    await page.goto('/account')
    const request = async () => {
      await button(page, 'Get a Username').click()
      await dialog(page).getByRole('radio', { name: 'Ask whoever checks details here' }).click()
      await dialog(page).getByRole('button', { name: 'Send Request' }).click()
      await says(page, 'Request sent.')
      await stands(page, 'Waiting for an answer')
      await expect(said(page)).toHaveText('Whoever checks details here will find a username for you.')
    }
    // While it is on its way the button says so, and the window over the page stays.
    await page.route('**/detailrequests', async (route) => {
      const response = await route.fetch()
      if (route.request().method() === 'POST') {
        await expect(dialog(page).getByRole('button', { name: 'Sending…' })).toBeVisible()
        await page.keyboard.press('Escape')
        await expect(dialog(page)).toBeVisible()
      }
      await route.fulfill({ response })
    })
    await request()
    await page.unrouteAll({ behavior: 'wait' })
    await button(page, 'Cancel Request').click()
    await dialog(page).getByRole('button', { name: 'Cancel Request' }).click()
    await stands(page, 'Taken')
    await request()

    // Whoever checks names here has it in their list, sees the name she goes by, and nothing else of hers.
    await checks.goto('/checks')
    const listed = checks.getByRole('listitem').filter({ hasText: `${first} O.` })
    await expect(listed).toContainText('Username')
    await listed.getByRole('link', { name: `${first} O.` }).click()
    const main = checks.getByRole('main')
    await expect(main).toContainText(`Their name makes “${user}-o”, which is taken.`)
    await expect(main).not.toContainText('Ortega')
    await expect(main).not.toContainText(maya.email)
    const save = checks.getByRole('button', { name: 'Save Answer' })
    await checks.getByRole('radio', { name: 'They need another name' }).click()
    await save.click()
    await expect(main.getByText('Write the reason.')).toBeVisible()
    await checks.getByLabel('Reason').fill('Which of your names do people here use?')
    await save.click()
    await expect(main).toContainText('It could not be checked.')

    await page.reload()
    await stands(page, 'Taken')
    await row(page).getByRole('link', { name: 'See Why' }).click()
    await expect(page.getByRole('main')).toContainText('No username was given.')
    await expect(page.getByRole('main')).toContainText('Which of your names do people here use?')

    await page.goto('/account')
    await request()
    await checks.goto('/checks')
    await listed.getByRole('link', { name: `${first} O.` }).click()
    await checks.getByRole('radio', { name: 'They can have this one' }).click()
    const field = checks.getByLabel('Username')
    for (const [typed, refusal] of [
      [`${user}-o`, `“${user}-o” is taken. Try another.`],
      [`${user}-2`, 'Write it in letters and hyphens, in one alphabet, with no numbers.'],
      ['account', '“account” is taken. Try another.'],
    ]) {
      await field.fill(typed)
      await save.click()
      await expect(main.getByText(refusal, { exact: true })).toBeVisible()
      await expect(field).toHaveValue(typed)
    }
    await field.fill(`${first} Ola`)
    await expect(main).toContainText(`It will be “${user}-ola”.`)
    await save.click()
    await expect(main).toContainText(/A username was given\. Olu Officer, /)
    await checks.reload()
    await expect(main).toContainText(/A username was given\. Olu Officer, .*They were told by email\./)

    await page.reload()
    await stands(page, `${user}-ola`)
    await page.goto('/account/checks')
    await expect(page.getByRole('main')).toContainText('A username was given.')
    expect((await claimsNow(page)).preferred_username).toBe(`${user}-ola`)
    // She is told each time, and never which: that is in her account.
    const emails = await sent()
    expect(emails).toHaveLength(2)
    expect(JSON.stringify(emails)).toContain('A username was found for you. See it in your account.')
    expect(JSON.stringify(emails)).not.toContain(`${user}-o`)
    // For the name she had then alone.
    expect((await api(page, 'patch', 'accounts/me', { spec: { preferredName: `${first} Oz` } })).body.status.username).toBe(`${user}-oz`)
  })

  test('one that shows a legal name is theirs to say yes to, whoever gives it', async ({ browser }) => {
    const [first, last] = [capital(letters()), capital(letters())]
    await somebody(browser, 'Nobody Special', `${first} O.`)
    const { page } = await somebody(browser, `${first} ${last}`, `${first} O.`)
    const { page: checks } = await officer(browser)
    const name = await askFor(page)
    const { metadata } = (await api(checks, 'get', `detailreviews/${name}`)).body
    const username = `${first}-${last}`.toLowerCase()
    expect((await api(checks, 'post', `detailreviews/${name}/decision`, { metadata: { resourceVersion: metadata.resourceVersion }, spec: { outcome: 'Given', username } })).code).toBe(200)
    expect(await claimsNow(page)).not.toHaveProperty('preferred_username')
    await page.goto('/account')
    await stands(page, 'Not in use')
    await button(page, 'Use It').click()
    await dialog(page).getByRole('button', { name: 'Use My Legal Name' }).click()
    await stands(page, username)
    expect((await claimsNow(page)).preferred_username).toBe(username)
  })

  test('is given by one of two at once, and the other is told how', async ({ browser }) => {
    const first = capital(letters())
    await somebody(browser, 'Nobody Special', `${first} O.`)
    const { page } = await somebody(browser, 'Somebody Else', `${first} O.`)
    const [one, two] = [await officer(browser), await officer(browser, 'Kit Clerk')]
    const name = await askFor(page)
    await two.page.goto(`/checks/${name}`)
    await two.page.getByRole('radio', { name: 'They can have this one' }).click()
    await two.page.getByLabel('Username').fill(`${first} Two`)
    await one.page.goto(`/checks/${name}`)
    await one.page.getByRole('radio', { name: 'They can have this one' }).click()
    await one.page.getByLabel('Username').fill(`${first} One`)
    await one.page.getByRole('button', { name: 'Save Answer' }).click()
    await expect(one.page.getByRole('main')).toContainText('A username was given.')
    await two.page.getByRole('button', { name: 'Save Answer' }).click()
    const alert = two.page.getByRole('main').getByRole('alert')
    await expect(alert).toHaveCount(1)
    await expect(alert).toContainText(/This was answered already\..*A username was given\. Olu Officer, /)
    await expect(two.page.getByLabel('Username')).toHaveValue(`${first} Two`)
    expect((await api(page, 'get', 'accounts/me')).body.status.username).toBe(`${first.toLowerCase()}-one`)
  })

  test('stays as it is while the name it is made of is locked, and one that is taken can still be asked for', async ({ browser }) => {
    const first = capital(letters())
    await somebody(browser, 'Nobody Special', `${first} O.`)
    const { page, email } = await somebody(browser, 'Somebody Else', `${first} O.`)
    await lockedBy(email, 'preferred_name')
    await page.goto('/account')
    await stands(page, 'Taken')
    await button(page, 'Get a Username').click()
    // Nothing that would change the name.
    await expect(dialog(page).getByRole('radio')).toHaveCount(0)
    await expect(dialog(page)).toContainText('Your preferred name is locked, so ask whoever checks details here.')
    await dialog(page).getByRole('button', { name: 'Send Request' }).click()
    await stands(page, 'Waiting for an answer')
  })

  test('is settled again by whoever could not be answered: half a minute, and it is said that nobody knows', async ({ browser }) => {
    test.setTimeout(120_000)
    const first = capital(letters())
    await somebody(browser, 'Nobody Special', `${first} O.`)
    const { page } = await somebody(browser, 'Somebody Else', `${first} O.`)
    await page.goto('/account')
    await stands(page, 'Taken')
    // The service does it, and its answer never comes.
    await page.route('**/accounts/me/username', async (route) => void (await route.fetch()))
    await button(page, 'Get a Username').click()
    await dialog(page).getByRole('radio', { name: 'Another name people call you' }).click()
    await dialog(page).getByLabel('Preferred Name').fill(`${first} Odd`)
    await dialog(page).getByRole('button', { name: 'Save Name' }).click()
    await expect(dialog(page).getByRole('button', { name: 'Saving…' })).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(dialog(page)).toBeVisible()
    await expect(dialog(page)).toContainText('No answer came, so it is not known whether this got through.', { timeout: 40_000 })
    await expect(dialog(page).getByLabel('Preferred Name')).toHaveValue(`${first} Odd`)
    // Sent again, it is what it was made then.
    await page.unroute('**/accounts/me/username')
    await dialog(page).getByRole('button', { name: 'Save Name' }).click()
    await says(page, `Your username is “${first.toLowerCase()}-odd”.`)
    await stands(page, `${first.toLowerCase()}-odd`)
  })

  test('that was settled in another tab is not asked for again: the window says so, and what there is by now', async ({ browser }) => {
    const [first, last] = [capital(letters()), capital(letters())]
    await somebody(browser, 'Nobody Special', `${first} O.`)
    const { page } = await somebody(browser, `${first} ${last}`)
    await page.goto('/account')
    await button(page, 'Use It').click()
    // Another name since, and so a username: the window has nothing to ask any more.
    await api(page, 'patch', 'accounts/me', { spec: { preferredName: `Lee ${last}` } })
    await dialog(page).getByRole('button', { name: 'Use My Legal Name' }).click()
    await expect(dialog(page)).toHaveCount(0)
    await says(page, 'This changed after the page opened.')
    await says(page, `Your username is “lee-${last.toLowerCase()}”.`)
    await stands(page, `lee-${last.toLowerCase()}`)

    // Or one that is somebody else's: what there is to do is something else now.
    await api(page, 'patch', 'accounts/me', { spec: { preferredName: null } })
    await page.goto('/account')
    await button(page, 'Use It').click()
    await api(page, 'patch', 'accounts/me', { spec: { preferredName: `${first} O.` } })
    await dialog(page).getByRole('button', { name: 'Use My Legal Name' }).click()
    await expect(dialog(page)).toContainText('This changed after the page opened. It is shown as it is now')
    await expect(dialog(page)).toContainText(`Somebody already goes by “${first.toLowerCase()}-o”`)
    await expect(dialog(page).getByRole('radio', { name: 'More of your last name' })).toBeVisible()
    await expect(dialog(page).getByRole('button', { name: 'Use My Legal Name' })).toHaveCount(0)
  })

  test('what a way asks for is seen as it is chosen, in a window as short as they come, and has its own keys', async ({ browser }) => {
    test.setTimeout(90_000)
    const [first, last] = [capital(letters()), capital(letters())]
    await somebody(browser, 'Nobody Special', `${first} ${last[0]}.`)
    const { page } = await somebody(browser, `${first} ${last}`, `${first} ${last[0]}.`)
    for (const [width, height] of [[1280, 720], [390, 640], [320, 568]]) {
      const where = `at ${width} by ${height}`
      await page.setViewportSize({ width, height })
      await page.goto('/account')
      await stands(page, 'Taken')
      await button(page, 'Get a Username').click()
      const window = dialog(page)
      for (const way of ['More of your last name', 'Another name people call you']) {
        await window.getByRole('radio', { name: way }).click()
        const field = window.getByRole('textbox')
        await expect(field, `${way} ${where}`).toBeInViewport({ ratio: 1 })
        // Not behind what is under the window's body either.
        const covered = await field.evaluate((one) => {
          const { left, top, width, height } = one.getBoundingClientRect()
          return !one.contains(document.elementFromPoint(left + width / 2, top + height - 2))
        })
        expect(covered, `${way} ${where}`).toBe(false)
      }
      const more = window.getByRole('radio', { name: 'More of your last name' })
      await more.click()
      const field = window.getByLabel('Last Name, or Part of It')
      await field.fill(last)
      await expect(window.getByText('This shows your legal name.'), where).toBeInViewport({ ratio: 1 })
      // An arrow is the field's own there, and does not choose another way.
      for (const key of ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']) await page.keyboard.press(key)
      await expect(more).toBeChecked()
      await expect(field).toBeFocused()
      await expect(field).toHaveValue(last)
      // Among the ways it does; and Escape is the window's, from anywhere in it.
      await more.focus()
      await page.keyboard.press('ArrowDown')
      await expect(window.getByRole('radio', { name: 'Another name people call you' })).toBeChecked()
      await window.getByRole('textbox').focus()
      await page.keyboard.press('Escape')
      await expect(window).toHaveCount(0)
    }
  })

  test('that a save takes away is said with it, and why, for one that needs a yes and one too many', async ({ browser }) => {
    test.setTimeout(90_000)
    const last = capital(letters())
    const { page } = await somebody(browser, `Vera ${last}`, `Vee ${last}`)
    await page.goto('/account')
    await stands(page, `vee-${last.toLowerCase()}`)
    const save = async (name: string) => {
      await page.getByLabel('Preferred Name').fill(name)
      await page.getByRole('button', { name: 'Save Details' }).click()
      await says(page, 'Saved.')
    }
    await save('')
    await says(page, 'With that name, your username would show your legal name, so you have none yet. See “Username” on this page.')
    await stands(page, 'Not in use')
    // One had already, and 19 more: that is all.
    for (let at = 1; at < 20; at++) await api(page, 'patch', 'accounts/me', { spec: { preferredName: `Vee ${capital(letters())}` } })
    await page.goto('/account')
    await save(`Vee ${capital(letters())}`)
    await says(page, 'You have no username with that name. See “Username” on this page.')
    await expect(said(page)).toHaveText('You have had many usernames. Go back to a name you went by before, or ask whoever checks details here for one.')
    // And one that is there for the name is what is said of any other.
    await save(`Vee ${last}`)
    await stands(page, `vee-${last.toLowerCase()}`)
  })

  test('nobody finds out which are taken by trying: after twenty they are told when they can go on, and nothing else waits', async ({ browser }) => {
    test.setTimeout(90_000)
    const [first, last] = [capital(letters()), capital(letters())]
    const taken = `${first} P.`
    await somebody(browser, 'Nobody Special', `${first} O.`)
    await somebody(browser, 'Nobody Either', taken)
    const { page } = await somebody(browser, 'Somebody Else', `${first} O.`)
    await page.goto('/account')
    await button(page, 'Get a Username').click()
    await dialog(page).getByRole('radio', { name: 'Another name people call you' }).click()
    // Coming to go by one that was taken is a question too: up to twenty say that it is.
    let code = 409
    let asked = 0
    while (code === 409 && asked < 25) {
      code = (await api(page, 'post', 'accounts/me/username', { spec: { username: `${first.toLowerCase()}-p`, preferredName: taken } })).code
      asked++
    }
    expect(code).toBe(429)
    expect(asked).toBe(20)
    const other = `${first} ${last}`
    await dialog(page).getByLabel('Preferred Name').fill(other)
    await dialog(page).getByRole('button', { name: 'Save Name' }).click()
    await expect(dialog(page)).toContainText(/You tried many names that somebody already goes by\. You can try again at \d{1,2}:\d\d/)
    await expect(dialog(page).getByLabel('Preferred Name')).toHaveValue(other)
    await page.keyboard.press('Escape')
    // The name itself is saved all the same, and they go on everywhere.
    await page.getByLabel('Preferred Name').fill(other)
    await page.getByRole('button', { name: 'Save Details' }).click()
    await says(page, 'You have no username with that name. See “Username” on this page.')
    await expect(said(page)).toHaveText(/^You tried many names that somebody already goes by\. You can try again at /)
    const claims = await claimsNow(page)
    expect(claims).toMatchObject({ name: other })
    expect(claims).not.toHaveProperty('preferred_username')
  })

  test('nothing moves and nothing runs past the window, whatever there is to say of it, in every width and in long words', async ({ browser }) => {
    test.setTimeout(300_000)
    const first = capital(letters())
    await somebody(browser, 'Nobody Special', `${first} O.`)
    const taken = await somebody(browser, `${first} Jo Ortega`, `${first} O.`)
    const none = await somebody(browser, `${first} Ortega`)
    const long = await somebody(browser, 'Somebody Else', `Maximiliana-${first} Featherstonehaugh-Cholmondeley`)
    const unproven = await newcomer(browser, 'Somebody New', `Nu ${first}`)
    await startJoining(unproven.page)
    const quiet = await newcomer(browser, 'Somebody Quiet')
    const checks = await officer(browser)
    const name = await askFor(taken.page)
    // With as much to press as there can be: why it was turned down, and what to do about it.
    const both = await somebody(browser, `${first} Kai Ortega`, `${first} O.`)
    const down = await askFor(both.page)
    const { metadata } = (await api(checks.page, 'get', `detailreviews/${down}`)).body
    expect((await api(checks.page, 'post', `detailreviews/${down}/decision`, { metadata: { resourceVersion: metadata.resourceVersion }, spec: { outcome: 'TurnedDown', reason: 'Come and see us.' } })).code).toBe(200)
    // Two names that are on name tags, one of them legal: as much to press there, too.
    const tagged = await somebody(browser, 'Somebody Tagged', `Tia ${first}`)
    const legal = await somebody(browser, `Tom ${first}`)
    expect((await api(legal.page, 'post', 'accounts/me/username', { spec: { username: `tom-${first.toLowerCase()}`, showsLegalName: true } })).code).toBe(200)
    for (const person of [`Tia ${first}`, `Tom ${first}`]) await tag(checks.page, person)
    for (const [who, path] of [[both, '/account'], [tagged, '/account'], [legal, '/account'], [none, '/account'], [long, '/account'], [unproven, '/account'], [quiet, '/account'], [checks, `/checks/${name}`]] as const) {
      for (const [language, width, margin] of [['en', 390, 24], ['en', 768, 32], ['en', 1100, 40], ['en', 1500, 40], ['de', 390, 24], ['ru', 320, 24], ['ar', 390, 24], ['ar', 1100, 40], ['ur', 1500, 40]] as const) {
        const page = await who.page.context().newPage()
        await inEnglish(page)
        await page.setViewportSize({ width, height: 900 })
        await page.addInitScript(() => {
          const shifts: number[] = ((window as unknown as { shifts: number[] }).shifts = [])
          new PerformanceObserver((list) => {
            for (const entry of list.getEntries()) shifts.push((entry as unknown as { value: number }).value)
          }).observe({ type: 'layout-shift', buffered: true })
        })
        await page.context().addCookies([{ name: 'locale', value: language, domain: 'localhost', path: '/' }])
        await page.goto(path)
        await expect(page.locator('html')).toHaveAttribute('lang', language)
        await expect(page.locator('main [aria-busy=true]')).toHaveCount(0)
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
        await page.evaluate(() => document.fonts.ready)
        await page.waitForTimeout(300)
        const { shifted, over, ends } = await page.evaluate(() => {
          const root = document.documentElement
          const main = document.querySelector('main')!.getBoundingClientRect()
          return { shifted: (window as unknown as { shifts: number[] }).shifts.reduce((sum, one) => sum + one, 0), over: root.scrollWidth - root.clientWidth, ends: [Math.round(main.left), Math.round(document.body.getBoundingClientRect().right - main.right)] }
        })
        const where = `${path} in ${language} at ${width} px`
        expect(over, `${where} runs past the window`).toBeLessThanOrEqual(0)
        expect(shifted, `${where} moves`).toBeLessThan(0.02)
        // What there is to press can be pressed: none of it is under another, on a line of its own.
        const covered = await page.locator('#standing-Username, #standing-PreferredName').locator('button, a').evaluateAll((all) =>
          all.filter((one) => {
            one.scrollIntoView({ block: 'center', behavior: 'instant' })
            const { left, top, width, height } = one.getBoundingClientRect()
            return !one.contains(document.elementFromPoint(left + width / 2, top + height / 2))
          }).length
        )
        expect(covered, `${where} has something over it`).toBe(0)
        if (width < 1024) expect(ends, where).toEqual([margin, margin])
        else if (width < 1360) expect(ends[language === 'ar' ? 0 : 1], where).toBe(margin)
        await page.close()
      }
      await who.page.context().addCookies([{ name: 'locale', value: 'en', domain: 'localhost', path: '/' }])
    }
    // The window over it, with the longest there is to say.
    for (const [language, width] of [['en', 390], ['de', 320], ['ar', 390], ['ur', 1100]] as const) {
      const { page } = both
      await page.context().addCookies([{ name: 'locale', value: language, domain: 'localhost', path: '/' }])
      await page.setViewportSize({ width, height: 700 })
      await page.goto('/account')
      await expect(page.locator('main [aria-busy=true]')).toHaveCount(0)
      await page.locator('#standing-Username button').click()
      const over = page.getByRole('dialog')
      await over.getByRole('radio').nth(1).click()
      await over.getByRole('textbox').fill('Ortega')
      await page.waitForTimeout(300)
      // What is a pixel wide is there to be read out alone.
      expect(await over.evaluate((popup) => [popup, ...popup.querySelectorAll('*')].filter((one) => one.clientWidth > 1 && one.scrollWidth > one.clientWidth + 1 && getComputedStyle(one).overflowX !== 'visible').map((one) => `${one.tagName}.${one.className} ${one.scrollWidth} in ${one.clientWidth}`)), `${language} at ${width} px`).toEqual([])
      const box = (await over.boundingBox())!
      expect(box.x).toBeGreaterThanOrEqual(0)
      expect(box.x + box.width).toBeLessThanOrEqual(width)
    }
  })

  test('is not in what is asked of somebody who shares no profile', async ({ browser }) => {
    const last = capital(letters())
    const { page } = await somebody(browser, `Maya ${last}`, `Mai ${last}`)
    await page.goto(`${MOCK}/login?prompt=consent&scope=${encodeURIComponent('openid email profile')}`)
    await scope(page, 'Profile').uncheck()
    await page.getByRole('button', { name: 'Allow' }).click()
    expect(await mockClaims(page)).not.toHaveProperty('preferred_username')
  })

  test('is nothing that anybody hears of before they start to join, waits for their address then, and comes with that', async ({ browser }) => {
    const last = capital(letters())
    const page = await (await browser.newContext()).newPage()
    const email = uniqueEmail('named')
    await signUp(page, { email, name: `Ida ${capital(letters())}`, preferredName: `Ida ${last}` })
    // On the way in, nothing here speaks of one; nor does their account.
    await expect(page.getByRole('main')).toContainText('Your name, and how to address you')
    await expect(page.getByRole('main')).not.toContainText(/username/i)
    await page.getByRole('button', { name: 'Allow' }).click()
    expect(await mockClaims(page)).not.toHaveProperty('preferred_username')
    await page.goto('/account')
    await expect(page.getByRole('button', { name: 'Save Details' })).toBeVisible()
    await expect(page.getByRole('main')).not.toContainText(/username/i)

    await startJoining(page)
    await page.reload()
    await stands(page, 'Once verified, if nobody has it')
    await expect(row(page)).toContainText(`ida-${last.toLowerCase()}`)
    await expect(said(page)).toHaveText('You can have a username once you have verified your email address, at the top of this page.')
    await expect(row(page).getByRole('button')).toHaveCount(0)
    // One that would show their legal name is not said: they are asked, once it can be theirs.
    await page.getByLabel('Preferred Name').fill('')
    await stands(page, 'None yet')
    await page.getByLabel('Preferred Name').fill(`Ivy ${last}`)
    await expect(row(page)).toContainText(`ivy-${last.toLowerCase()}`)
    await expect(row(page)).toContainText('Once verified, if nobody has it')
    expect(await claimsNow(page)).not.toHaveProperty('preferred_username')
    // Nobody is kept from it by them.
    const other = await somebody(browser, 'Nobody Special', `Ida ${last}`)
    expect(other.claims.preferred_username).toBe(`ida-${last.toLowerCase()}`)

    // What they go by still changes meanwhile; the link then makes it of that.
    await page.goto('/account')
    await stands(page, 'Once verified')
    expect((await api(page, 'patch', 'accounts/me', { spec: { preferredName: `Ivy ${last}` } })).body.status).toMatchObject({ username: null, usernameHeld: { reason: 'Unproven', username: `ivy-${last.toLowerCase()}` } })
    const tab = await page.context().newPage()
    await verifyEmail(tab, tab.request, email)
    await tab.close()
    expect((await api(page, 'get', 'accounts/me')).body.status).toMatchObject({ username: `ivy-${last.toLowerCase()}`, usernameHeld: null })
    await page.goto('/account')
    await stands(page, `ivy-${last.toLowerCase()}`)
    expect((await claimsNow(page)).preferred_username).toBe(`ivy-${last.toLowerCase()}`)

    // With an address that is proven and nothing said of joining, it is as quiet.
    const guest = await newcomer(browser, `Gus ${last}`, `Gus ${last[0]}.`)
    await verifyEmail(guest.page, guest.page.request, guest.email)
    await guest.page.goto('/account')
    await expect(guest.page.getByRole('button', { name: 'Save Details' })).toBeVisible()
    await expect(guest.page.getByRole('main')).not.toContainText(/username/i)
    expect(await claimsNow(guest.page)).not.toHaveProperty('preferred_username')
  })
})

test.describe('a name on a name tag', () => {
  const field = (page: Page) => page.getByLabel('Preferred Name').first()
  const standing = (page: Page) => page.locator('#standing-PreferredName')
  const asks = (page: Page) => page.getByRole('dialog', { name: 'Preferred Name' })

  test('is locked without anybody having asked for a check, is said to be on their account, and changes once they ask', async ({ browser }) => {
    test.setTimeout(90_000)
    const last = capital(letters())
    const { page, email } = await somebody(browser, 'Somebody Tagged', `Tia ${last}`)
    const { page: makes } = await officer(browser)
    const locked = await tag(makes, `Tia ${last}`)
    expect(locked.spec).toMatchObject({ person: `Tia ${last}`, detail: 'PreferredName' })
    // By whoever may, and of nobody who goes by another name than is on the tag.
    expect((await api(page, 'post', 'detaillocks', { spec: { detail: 'PreferredName', username: 'olu-officer', person: 'Olu Officer' } })).code).toBe(403)
    expect((await api(makes, 'post', 'detaillocks', { spec: { detail: 'PreferredName', username: `tia-${last.toLowerCase()}`, person: 'Tia Other' } })).code).toBe(409)
    // Nothing is sent to them.
    const { items } = (await (await page.request.get('/api/v1alpha1/mockmessages')).json()) as MockMessageList
    expect(items.filter(({ spec }) => spec.to === email && spec.subject.startsWith('Your Test Garden account'))).toHaveLength(0)

    await page.goto('/account')
    await expect(standing(page)).toContainText('Locked. It is on your name tag.')
    await expect(standing(page)).toContainText('Not verified')
    await expect(field(page)).toHaveAttribute('readonly', '')
    await stands(page, `tia-${last.toLowerCase()}`)
    await standing(page).getByRole('button', { name: 'Request a Change' }).click()
    await expect(asks(page)).toContainText('The name on your name tag is locked, so that the tag stays right.')
    await asks(page).getByLabel('Preferred Name').fill(`Tilly ${last}`)
    await asks(page).getByRole('button', { name: 'Send Request' }).click()
    await expect(standing(page)).toContainText('Locked. Your change is waiting.')
    expect((await claimsNow(page)).preferred_username).toBe(`tia-${last.toLowerCase()}`)

    const { items: waiting } = (await api(makes, 'get', 'detailreviews?limit=200')).body
    const { metadata } = waiting.findLast(({ spec }: { spec: { person: string } }) => spec.person === `Tia ${last}`)
    await makes.goto(`/checks/${metadata.name}`)
    await expect(makes.getByRole('main')).toContainText(`Tilly ${last}`)
    const review = (await api(makes, 'get', `detailreviews/${metadata.name}`)).body
    expect((await api(makes, 'post', `detailreviews/${metadata.name}/decision`, { metadata: { resourceVersion: review.metadata.resourceVersion }, spec: { outcome: 'Right', method: 'InPerson' } })).code).toBe(200)
    expect(await claimsNow(page)).toMatchObject({ name: `Tilly ${last}`, preferred_username: `tilly-${last.toLowerCase()}` })
    await page.goto('/account')
    await expect(field(page)).toHaveValue(`Tilly ${last}`)
    await expect(standing(page)).toContainText('Locked')
  })

  test('is locked where it is their legal one: another is asked for, on their account and not as they share it', async ({ browser }) => {
    test.setTimeout(90_000)
    const last = capital(letters())
    const { page } = await somebody(browser, `Tom ${last}`)
    const { page: makes } = await officer(browser)
    const username = `tom-${last.toLowerCase()}`
    // Not on a tag before they said that their legal name may be.
    expect((await api(makes, 'post', 'detaillocks', { spec: { detail: 'PreferredName', username, person: `Tom ${last}` } })).code).toBe(404)
    expect((await api(page, 'post', 'accounts/me/username', { spec: { username, showsLegalName: true } })).code).toBe(200)
    await tag(makes, `Tom ${last}`)

    await page.goto(`${MOCK}/login?prompt=consent&scope=${encodeURIComponent('openid email profile')}`)
    const main = page.getByRole('main')
    await expect(main).toContainText('This is your legal name, and it is locked. To go by another, ask for a change from your account.')
    await expect(main.getByLabel('Preferred Name')).toHaveCount(0)
    await page.getByRole('button', { name: 'Allow' }).click()
    expect(await mockClaims(page)).toMatchObject({ name: `Tom ${last}`, preferred_username: username })

    await page.goto('/account')
    await expect(standing(page)).toContainText('Locked. You go by your legal name.')
    await expect(standing(page)).not.toContainText('verified')
    await expect(field(page)).toHaveAttribute('readonly', '')
    await expect(page.getByLabel('Legal Name')).toHaveValue(`Tom ${last}`)
    await standing(page).getByRole('button', { name: 'Request a Change' }).click()
    await asks(page).getByRole('button', { name: 'Send Request' }).click()
    await expect(asks(page)).toContainText('Enter a name people call you.')
    await asks(page).getByLabel('Preferred Name').fill(`Tommy ${last}`)
    await asks(page).getByRole('button', { name: 'Send Request' }).click()
    await expect(standing(page)).toContainText('Locked. Your change is waiting.')
    await standing(page).getByRole('button', { name: 'See Your Change' }).click()
    await expect(asks(page)).toContainText(`Tommy ${last}`)
  })
})
