import { expect, test, type Browser, type Page } from '@playwright/test'
import type { MockMessageList } from '@fairgarden/id/lib/api/schemas'
import { LANGUAGES } from '@fairgarden/id/lib/languages'
import { giveCode, giveEmail, giveRoles, inEnglish, lockedBy, mockClaims, MOCK, scope, signUp, startSignIn, uniqueEmail, verifyEmail } from './fixtures'

/**
 * Checking people's details, with an organization's documents in
 * examples/privacy that let its officers and its Records Committee, and with
 * the mock service saying who has which role.
 */

const HOME = { streetAddress: '1 Garden Way', locality: 'Leafton', country: 'NZ' }

const allow = async (page: Page) => {
  await page.getByRole('button', { name: 'Allow' }).click()
  await mockClaims(page)
}

/** Sign in to the service again, and be asked again what to share. */
const again = (page: Page, asked: string) => page.goto(`${MOCK}/login?scope=${encodeURIComponent(asked)}&prompt=consent`)

/** Somebody signed in, in a browser of their own, with roles or none. */
const somebody = async (browser: Browser, name: string, roles?: string[], more: { preferredName?: string; scope?: string } = {}) => {
  const page = await (await browser.newContext()).newPage()
  const email = uniqueEmail(name.split(' ')[0].toLowerCase())
  await signUp(page, { email, name, ...more })
  return { page, email, roles, finish: async () => (await allow(page), roles && (await giveRoles(page, roles))) }
}

/** Somebody whose part it is, who has proven that their own address is theirs. */
const checker = async (browser: Browser, name: string, roles = ['officers']) => {
  const one = await somebody(browser, name, roles)
  await one.finish()
  await verifyEmail(one.page, one.page.request, one.email)
  return one
}

/** What the API answers whoever is signed in on a page. */
const api = async (page: Page, method: 'get' | 'post' | 'patch' | 'delete', path: string, data?: unknown) => {
  const answer = await page.request[method](`/api/v1alpha1/${path}`, data === undefined ? {} : { data })
  return { code: answer.status(), body: await answer.json().catch(() => null) }
}
const ask = async (page: Page, detail: string, change?: unknown): Promise<string> => {
  const { code, body } = await api(page, 'post', 'detailrequests', { spec: { detail, ...(change ? { change } : {}) } })
  expect(code).toBe(201)
  return body.metadata.name
}
const decide = async (page: Page, name: string, spec: unknown) => {
  const { metadata } = (await api(page, 'get', `detailreviews/${name}`)).body
  const { code } = await api(page, 'post', `detailreviews/${name}/decision`, { metadata: { resourceVersion: metadata.resourceVersion }, spec })
  expect(code).toBe(200)
}
/** Lift a lock, as it is in the list of whoever does. */
const unlock = async (page: Page, person: string, detail: string, reason: string) => {
  const { metadata } = (await api(page, 'get', 'detaillocks?limit=200')).body.items.findLast(({ spec }: { spec: { person: string; detail: string } }) => spec.person === person && spec.detail === detail)
  expect((await api(page, 'delete', `detaillocks/${metadata.name}`, { metadata: { resourceVersion: metadata.resourceVersion }, spec: { reason } })).code).toBe(200)
}
/** Have what the API answers come late, once it has done what it was asked. */
const late = (page: Page, path: string | RegExp, by = 1500) =>
  page.route(path, async (route) => {
    const response = await route.fetch()
    await new Promise((done) => setTimeout(done, by))
    await route.fulfill({ response }).catch(() => undefined)
  })
/** The keyboard is on something of the page, and so goes on from there. */
const keepsTheKeyboard = (page: Page) => expect.poll(() => page.evaluate(() => document.activeElement !== document.body && document.querySelector('main')!.contains(document.activeElement))).toBe(true)

const section = (page: Page, label: string) => page.getByRole('group', { name: label })
/** How a name stands, under its field. */
const under = (page: Page, label: string) => page.locator('div:has(> label)', { has: page.getByLabel(label, { exact: true }) }).last()
const says = (page: Page, text: string | RegExp) => expect(page.getByRole('region', { name: 'Notifications' }).getByText(text).first()).toBeVisible()
const sidebar = (page: Page) => page.getByRole('navigation', { name: 'Your account' })
const emailsAbout = async (page: Page, to: string) =>
  ((await (await page.request.get('/api/v1alpha1/mockmessages')).json()) as MockMessageList).items.filter(({ spec }) => spec.to === to && spec.subject.startsWith('Your Test Garden account'))

test.describe('checking details', () => {
  test('goes from asking to verified and locked, and a change waits while services get what was checked', async ({ browser, request }) => {
    const maya = await somebody(browser, 'Maya Ortiz', undefined, { preferredName: 'Maya O.', scope: 'openid email profile legal_name' })
    await scope(maya.page, 'Legal name').check()
    await maya.finish()
    await verifyEmail(maya.page, request, maya.email)
    const officer = await checker(browser, 'Olu Officer')

    // Asking says who will see what, before it is asked, and it can be taken back.
    const { page } = maya
    await page.goto('/account')
    const legal = under(page, 'Legal Name')
    await legal.getByRole('button', { name: 'Get This Verified' }).click()
    // By its name: what says that something was done is one as well.
    const dialog = page.getByRole('dialog', { name: 'Legal name' })
    await expect(dialog).toContainText('will see this one, as it is saved, and the name you go by, “Maya O.”. They see nothing else of yours. They may ask you to show them something.')
    await dialog.getByRole('button', { name: 'Send Request' }).click()
    await says(page, 'Request sent.')
    await expect(legal).toContainText('Waiting to be checked')
    await legal.getByRole('button', { name: 'Cancel Request' }).click()
    await dialog.getByRole('button', { name: 'Cancel Request' }).click()
    await expect(legal).toContainText('Not verified')
    await legal.getByRole('button', { name: 'Get This Verified' }).click()
    await dialog.getByRole('button', { name: 'Send Request' }).click()
    await expect(legal).toContainText('Waiting to be checked')

    // Whoever may finds it in their sidebar, by the name she goes by and not what it reads.
    await officer.page.goto('/')
    await sidebar(officer.page).getByRole('link', { name: 'Details to check' }).click()
    const row = officer.page.getByRole('listitem').filter({ hasText: 'Maya O.' }).last()
    await expect(row).toContainText('Legal name')
    await expect(officer.page.getByRole('main')).not.toContainText('Ortiz')
    await row.getByRole('link', { name: 'Maya O.' }).click()
    await expect(officer.page.getByText('Maya Ortiz', { exact: true })).toBeVisible()
    await expect(officer.page.getByRole('main')).not.toContainText(maya.email)
    await expect(officer.page).toHaveTitle(/^Details to check · /)
    const answer = officer.page.getByRole('button', { name: 'Save Answer' })
    await answer.click()
    await expect(officer.page.getByText('Choose one.')).toBeVisible()
    await officer.page.getByRole('radio', { name: 'It is right' }).click()
    // The ways there are to check this one, and none of another's.
    await expect(officer.page.getByRole('group', { name: 'How did you check it?' }).getByRole('radio')).toHaveCount(4)
    await officer.page.getByRole('radio', { name: 'A driver’s license or other identification' }).click()
    await expect(officer.page.getByText('They will see your name, “Olu Officer”, beside what you did.')).toBeVisible()
    await officer.page.getByRole('checkbox', { name: 'Lock it' }).check()
    await answer.click()
    // What came of it, by whom and when, and what she was told; then and whenever it is opened again.
    for (const look of [() => keepsTheKeyboard(officer.page), () => officer.page.reload()]) {
      await expect(officer.page.getByRole('main')).toContainText(/Checked, and verified\. Olu Officer, .*They were told by email\..*Verified.*Locked since/)
      await expect(officer.page.getByRole('main')).not.toContainText('Maya Ortiz')
      await look()
    }

    // Hers now says so; the field can be read and not typed in, and changing it is asked for.
    await page.reload()
    await expect(legal).toContainText(/Verified.*Locked since/)
    await expect(page.getByLabel('Legal Name', { exact: true })).toHaveAttribute('readonly', '')
    await page.getByLabel('Phone Number').fill('+1 555 010 0000')
    await page.getByRole('button', { name: 'Save Details' }).click()
    await says(page, 'Saved.')
    await legal.getByRole('button', { name: 'Request a Change' }).click()
    await expect(dialog).toContainText('You can still stop sharing it.')
    await expect(dialog).toContainText('what is there now, what you ask for, and the name you go by, “Maya O.”.')
    await dialog.getByLabel('Legal Name').fill('Maya Ortiz Reyes')
    await dialog.getByRole('button', { name: 'Send Request' }).click()
    await expect(legal).toContainText('Locked. Your change is waiting.')
    await expect(page.getByLabel('Legal Name', { exact: true })).toHaveValue('Maya Ortiz')
    await legal.getByRole('button', { name: 'See Your Change' }).click()
    await expect(dialog).toContainText(/Now\s*Maya Ortiz\s*Change to\s*Maya Ortiz Reyes/)
    await dialog.getByRole('button', { name: 'Close' }).click()
    // No way around it.
    const patched = await page.request.patch('/api/v1alpha1/accounts/me', { data: { spec: { legalName: 'Other' } } })
    expect([patched.status(), (await patched.json()).details.causes[0].reason]).toEqual([409, 'DetailLocked'])
    await again(page, 'openid profile legal_name')
    await allow(page)
    expect(await mockClaims(page)).toMatchObject({ legal_name: 'Maya Ortiz', legal_name_verified: true })

    // Nor while she signs in somewhere else, where an account is set up.
    const phone = await (await browser.newContext()).newPage()
    await startSignIn(phone)
    await giveEmail(phone, maya.email)
    await giveCode(phone, request, maya.email)
    await expect(phone.getByRole('heading', { name: 'Sign in faster next time' })).toBeVisible()
    const step = await phone.request.patch(`/api/v1alpha1/interactions/${new URL(phone.url()).pathname.split('/').pop()}/account`, { data: { spec: { legalName: 'Other' } } })
    expect([step.status(), (await step.json()).details.causes[0].reason]).toEqual([409, 'DetailLocked'])
    await phone.context().close()

    // Accepted: both are shown, and services get the new one.
    await officer.page.goto('/checks')
    await expect(row).toContainText('change to a locked detail')
    await row.getByRole('link', { name: 'Maya O.' }).click()
    await expect(officer.page.getByRole('main')).toContainText(/Now\s*Maya Ortiz\s*Change to\s*Maya Ortiz Reyes/)
    await officer.page.getByRole('radio', { name: 'The change is right' }).click()
    await officer.page.getByRole('radio', { name: 'The name on a payment' }).click()
    await answer.click()
    await expect(officer.page.getByText(/^The change was accepted\. Olu Officer, /)).toBeVisible()
    await again(page, 'openid profile legal_name')
    await allow(page)
    const claims = await mockClaims(page)
    expect(claims).toMatchObject({ legal_name: 'Maya Ortiz Reyes', legal_name_verified: true })
    expect(JSON.stringify(claims)).not.toMatch(/lock|Olu|payment|request/i)

    // A lock is about changing it: she stops sharing it all the same.
    await again(page, 'openid profile legal_name')
    await scope(page, 'Legal name').uncheck()
    await allow(page)
    expect(await mockClaims(page)).not.toHaveProperty('legal_name')

    // And finds what was done, when and by whom, as she was told each time, and never what it reads.
    await page.goto('/account')
    await sidebar(page).getByRole('link', { name: 'What was checked' }).click()
    await expect(page.getByRole('main').getByRole('listitem')).toHaveCount(3)
    await expect(page.getByRole('main').getByRole('listitem').first()).toContainText(/Olu Officer, .*Legal name.*The change you asked for was accepted\./)
    const told = await emailsAbout(page, maya.email)
    expect(told).toHaveLength(2)
    expect(JSON.stringify(told)).not.toMatch(/Ortiz|Reyes|Olu/)
  })

  test('is put right or turned down with a reason, and nothing typed is lost to a refusal', async ({ browser }) => {
    const ben = await somebody(browser, 'Ben Wood')
    await ben.finish()
    await ben.page.request.patch('/api/v1alpha1/accounts/me', { data: { spec: { mailingAddress: HOME, residentialAddress: HOME } } })
    const clerk = await checker(browser, 'Cam Clerk', ['Records Committee'])
    await ben.page.goto('/account')
    for (const title of ['Mailing Address', 'Residential Address']) {
      await section(ben.page, title).getByRole('button', { name: 'Get This Verified' }).click()
      await expect(ben.page.getByRole('dialog', { name: /address$/ })).toContainText(title === 'Mailing Address' ? 'They may send you a letter.' : 'They may ask you to show them something.')
      await ben.page.getByRole('dialog', { name: /address$/ }).getByRole('button', { name: 'Send Request' }).click()
      await expect(section(ben.page, title)).toContainText('Waiting to be checked')
    }

    const open = async (detail: string) => {
      await clerk.page.goto('/checks')
      await clerk.page.getByRole('listitem').filter({ hasText: 'Ben Wood' }).filter({ hasText: detail }).getByRole('link').click()
    }
    await open('Mailing address')
    await expect(clerk.page.getByText('1 Garden Way')).toBeVisible()
    await clerk.page.getByRole('radio', { name: 'It is wrong, and I know what is right' }).click()
    await clerk.page.getByLabel('Street Address').fill('9 Garden Way')
    await clerk.page.getByRole('radio', { name: 'A letter reached them' }).click()
    // He changes it meanwhile, so what is on the page is not what is there.
    await ben.page.request.patch('/api/v1alpha1/accounts/me', { data: { spec: { mailingAddress: { ...HOME, streetAddress: '7 Garden Way' } } } })
    await clerk.page.getByRole('button', { name: 'Save Answer' }).click()
    // It says so once, shows what is there now, and keeps what was typed, for them to look and send it again.
    await expect(clerk.page.getByRole('main').getByRole('alert').getByText('This changed after you opened it', { exact: false })).toHaveCount(1)
    await expect(clerk.page.getByText('7 Garden Way')).toBeVisible()
    await expect(clerk.page.getByLabel('Street Address')).toHaveValue('9 Garden Way')
    await clerk.page.getByRole('button', { name: 'Save Answer' }).click()
    await expect(clerk.page.getByText(/^Put right, and verified\. Cam Clerk, /)).toBeVisible()
    // Locked after all, and unlocked with a reason, on the same page: the keyboard goes on from one button to the other, however long that takes.
    await clerk.page.route('**/detailreviews/*', (route) => setTimeout(() => void route.continue(), 900))
    await clerk.page.getByRole('button', { name: 'Lock It', exact: true }).click()
    await expect(clerk.page.getByRole('button', { name: 'Unlock It' })).toBeFocused()
    await clerk.page.keyboard.press('Enter')
    const dialog = clerk.page.getByRole('dialog', { name: 'Unlock this detail?' })
    await dialog.getByRole('button', { name: 'Unlock It' }).click()
    await expect(dialog.getByText('Write the reason.')).toBeVisible()
    await dialog.getByLabel('Reason').fill('He may move again soon.')
    await dialog.getByRole('button', { name: 'Unlock It' }).click()
    await expect(clerk.page.getByRole('button', { name: 'Lock It', exact: true })).toBeFocused()
    await clerk.page.unroute('**/detailreviews/*')

    await open('Residential address')
    await clerk.page.getByRole('radio', { name: 'I could not check it' }).click()
    await clerk.page.getByRole('button', { name: 'Save Answer' }).click()
    await expect(clerk.page.getByText('Write the reason.')).toBeVisible()
    await clerk.page.getByLabel('Reason').fill('The door had another name on it.')
    await clerk.page.getByLabel('Reason').press('End')
    await clerk.page.getByLabel('Reason').press('Enter')
    await clerk.page.keyboard.type('Which bell is yours?')
    // Looking at another answer loses nothing of this one.
    await clerk.page.getByRole('radio', { name: 'It is right', exact: true }).click()
    await clerk.page.getByRole('radio', { name: 'I could not check it' }).click()
    await clerk.page.getByRole('button', { name: 'Save Answer' }).click()
    await expect(clerk.page.getByRole('main')).toContainText(/It could not be checked\. Cam Clerk, .*The door had another name on it\.\s*Which bell is yours\?.*They were told by email\./)
    expect(await clerk.page.getByText('The door had another name on it.').innerText()).toMatch(/on it\.\nWhich bell is yours\?/)

    await ben.page.reload()
    await expect(ben.page.getByRole('textbox', { name: 'Street Address' }).first()).toHaveValue('9 Garden Way')
    await expect(section(ben.page, 'Mailing Address')).toContainText('Verified')
    await section(ben.page, 'Residential Address').getByRole('button', { name: 'See Why' }).or(section(ben.page, 'Residential Address').getByRole('link', { name: 'See Why' })).click()
    await expect(ben.page.getByText('The door had another name on it.')).toBeVisible()
    await expect(ben.page.getByText('He may move again soon.')).toBeVisible()
    await expect(ben.page.getByRole('main')).not.toContainText('Garden Way')
  })

  test('is offered to nobody else, and says so to who comes anyway', async ({ browser }) => {
    const greeter = await somebody(browser, 'Gil Greeter', ['Greeter'])
    await greeter.finish()
    const { page } = greeter
    const access = page.waitForResponse('**/detailaccess/current')
    await page.goto('/')
    await access
    await expect(sidebar(page).getByRole('link', { name: 'What was checked' })).toBeVisible()
    await expect(sidebar(page).getByRole('link', { name: 'Details to check' })).toHaveCount(0)
    for (const path of ['/checks', '/checks/person', '/checks/locked']) {
      await page.goto(path)
      await expect(page.getByText('This is for somebody else here to do.')).toBeVisible()
    }
    await page.goto('/checks/00000000-0000-4000-8000-000000000000')
    await expect(page.getByText('There is nothing to check here.', { exact: false })).toBeVisible()
    // And who may is not known at all where the service that keeps the roles does not say.
    await page.route('**/detailreviews', (route) => route.fulfill({ status: 503, json: { apiVersion: 'v1', kind: 'Status', metadata: {}, status: 'Failure', code: 503, reason: 'ServiceUnavailable' } }))
    await page.goto('/checks')
    await expect(page.getByText('This can’t be checked right now.')).toBeVisible()
  })

  test('opens a record by the whole of an address, and says the same of every other', async ({ browser }) => {
    const nan = await somebody(browser, 'Nan Oak')
    await nan.finish()
    const clerk = await checker(browser, 'Kit Clerk')
    const { page } = clerk
    await page.goto('/')
    await sidebar(page).getByRole('link', { name: 'Put a detail right' }).click()
    const email = page.getByLabel('Email Address')
    for (const other of [uniqueEmail('nobody'), nan.email.slice(1)]) {
      await email.fill(other)
      await page.getByRole('button', { name: 'Open Record' }).click()
      await expect(page.getByText('There is no account with that address, or nothing in it for you to put right.')).toBeVisible()
    }
    await email.fill(nan.email)
    await page.getByRole('button', { name: 'Open Record' }).click()
    await expect(page.getByRole('heading', { level: 2 })).toHaveText(['Legal name', 'Mailing address'])
    await page.getByRole('button', { name: 'Put It Right' }).last().click()
    await expect(page.getByLabel('Street Address')).toBeFocused()
    await page.getByLabel('Street Address').fill('3 Oak Row')
    // Another one is opened too, and closes nothing.
    await page.getByRole('button', { name: 'Put It Right' }).click()
    await expect(page.getByLabel('Street Address')).toHaveValue('3 Oak Row')
    const mailing = page.locator('[data-detail=MailingAddress]')
    await mailing.getByRole('radio', { name: 'Another way' }).click()
    await mailing.getByRole('button', { name: 'Save Answer' }).click()
    await expect(mailing.getByText('Write how you checked it.')).toBeVisible()
    await expect(mailing.getByText('They will read this in their account.', { exact: false })).toBeVisible()
    await mailing.getByLabel('Which way?').fill('She told us on the telephone.')
    await mailing.getByRole('button', { name: 'Save Answer' }).click()
    await says(page, 'They are told by email')
    await expect(mailing).toContainText('3 Oak Row')
    await expect(mailing.getByRole('button', { name: 'Put It Right' })).toBeFocused()
    await expect(page.locator('[data-detail=LegalName]').getByLabel('Legal Name')).toHaveValue('Nan Oak')
    // Which way it was is hers to read, as they were told where they wrote it.
    await nan.page.goto('/account/checks')
    await expect(nan.page.getByRole('main').getByRole('listitem').first()).toContainText(/Mailing address\s*Put right, and verified\.\s*“?She told us on the telephone\./)
    expect(await emailsAbout(nan.page, nan.email)).toHaveLength(1)
    expect(page.url()).not.toContain('@')
  })

  test('nothing moves and nothing runs past the window, with much to say of each detail, at every width', async ({ browser }) => {
    test.slow()
    const maya = await somebody(browser, 'Maya Ortiz', undefined, { preferredName: 'Maya O.' })
    await maya.finish()
    await maya.page.request.patch('/api/v1alpha1/accounts/me', { data: { spec: { mailingAddress: HOME } } })
    const officer = await checker(browser, 'Pat Officer')
    await decide(officer.page, await ask(maya.page, 'LegalName'), { outcome: 'Right', method: 'IdentityDocument', lock: true })
    await decide(officer.page, await ask(maya.page, 'PreferredName'), { outcome: 'Right', method: 'InUse', lock: true })
    const change = await ask(maya.page, 'PreferredName', { name: 'Maya Ortiz-Reyes' })
    await ask(maya.page, 'MailingAddress')

    for (const [who, path] of [[maya, '/account'], [maya, '/'], [maya, '/account/checks'], [officer, '/checks'], [officer, `/checks/${change}`], [officer, '/checks/person'], [officer, '/checks/locked']] as const) {
      await inEnglish(who.page)
      // The last as wide as a phone, with the text twice as large.
      for (const [width, margin, scale = 1] of [[390, 24], [768, 32], [1100, 40], [1500, 40], [320, 24, 2]]) {
        const page = await who.page.context().newPage()
        await (await page.context().newCDPSession(page)).send('Page.setFontSizes', { fontSizes: { standard: 16 * scale, fixed: 13 * scale } })
        await page.setViewportSize({ width, height: 900 })
        await page.addInitScript(() => {
          const shifts: number[] = ((window as unknown as { shifts: number[] }).shifts = [])
          new PerformanceObserver((list) => {
            for (const entry of list.getEntries()) shifts.push((entry as unknown as { value: number }).value)
          }).observe({ type: 'layout-shift', buffered: true })
        })
        await page.goto(path)
        await expect(page.locator('main [aria-busy=true]')).toHaveCount(0)
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
        await page.evaluate(() => document.fonts.ready)
        await page.waitForTimeout(300)
        const { shifted, over, end, start } = await page.evaluate(() => {
          const root = document.documentElement
          const main = document.querySelector('main')!.getBoundingClientRect()
          return {
            shifted: (window as unknown as { shifts: number[] }).shifts.reduce((sum, one) => sum + one, 0),
            over: root.scrollWidth - root.clientWidth,
            end: Math.round(document.body.getBoundingClientRect().right - main.right),
            start: Math.round(main.left),
          }
        })
        expect(over, `${path} at ${width} px runs past the window`).toBeLessThanOrEqual(0)
        if (width < 1360 && scale === 1) expect(end, `${path} at ${width} px`).toBe(margin)
        if (width < 1024) expect(start, `${path} at ${width} px`).toBe(end)
        expect(shifted, `${path} at ${width} px moves`).toBeLessThan(0.02)
        await page.close()
      }
    }
  })

  test('sends what is asked of a detail and nothing else, and what is typed in the page stays typed', async ({ browser }) => {
    const maya = await somebody(browser, 'Maya Ortiz', undefined, { preferredName: 'Maya O.' })
    await maya.finish()
    const officer = await checker(browser, 'Olu Officer')
    await decide(officer.page, await ask(maya.page, 'LegalName'), { outcome: 'Right', method: 'Payment', lock: true })
    const { page } = maya
    const sent: string[] = []
    page.on('request', (one) => {
      if (one.url().includes('/api/') && one.method() !== 'GET') sent.push(`${one.method()} ${new URL(one.url()).pathname.split('/').pop()}`)
    })
    await page.goto('/account')
    await page.getByLabel('Phone Number').fill('+1 555 010 9999')
    // Wrong, which the page says once it is saved, and not before.
    await page.getByLabel('Preferred Name').fill('M.')
    const dialog = page.getByRole('dialog', { name: /name$/ })
    await page.locator('#standing-PreferredName').getByRole('button', { name: 'Get This Verified' }).click()
    // What is saved, which is what is asked about, and not what is typed.
    await expect(dialog).toContainText('Maya O.')
    await dialog.getByRole('button', { name: 'Send Request' }).click()
    await says(page, 'Request sent.')
    await under(page, 'Legal Name').getByRole('button', { name: 'Request a Change' }).click()
    await dialog.getByLabel('Legal Name').fill('Maya Reyes')
    await dialog.getByLabel('Legal Name').press('Enter')
    await expect(under(page, 'Legal Name')).toContainText('Your change is waiting.')
    await keepsTheKeyboard(page)
    expect(sent).toEqual(['POST detailrequests', 'POST detailrequests'])
    const { spec } = (await api(page, 'get', 'accounts/me')).body
    expect([spec.phoneNumber, spec.preferredName, spec.legalName]).toEqual([null, 'Maya O.', 'Maya Ortiz'])
    await expect(page.getByLabel('Phone Number')).toHaveValue('+1 555 010 9999')
    await expect(page.getByLabel('Preferred Name')).toHaveValue('M.')
    await expect(page.getByRole('main').getByRole('alert')).toHaveCount(0)
  })

  test('takes what they typed along, when a detail is locked while they type, and unlocked again', async ({ browser }) => {
    const maya = await somebody(browser, 'Maya Ortiz')
    await maya.finish()
    const officer = await checker(browser, 'Olu Officer')
    await api(maya.page, 'patch', 'accounts/me', { spec: { mailingAddress: HOME } })
    await decide(officer.page, await ask(maya.page, 'LegalName'), { outcome: 'TurnedDown', reason: 'The card had another name.' })
    await ask(maya.page, 'MailingAddress')
    const { page } = maya
    await page.goto('/account')
    const legal = under(page, 'Legal Name')
    const field = page.getByLabel('Legal Name', { exact: true })
    const save = page.getByRole('button', { name: 'Save Details' })

    // What was asked of what they change is over with it, and the page says so without being loaded again.
    await expect(legal).toContainText('See Why')
    await field.fill('Maya Ortiz Reyes')
    for (const part of ['Street Address', 'City or Town', 'Country']) await section(page, 'Mailing Address').getByLabel(part).fill('')
    await save.click()
    await says(page, 'Saved.')
    await expect(legal).not.toContainText('See Why')
    await expect(section(page, 'Mailing Address')).toContainText('Nothing to verify yet')

    await decide(officer.page, await ask(page, 'LegalName'), { outcome: 'Right', method: 'Payment', lock: true })
    await field.fill('Maya Third')
    await page.getByLabel('Phone Number').fill('+1 555 010 1111')
    await save.click()
    const alert = page.getByRole('main').getByRole('alert')
    await expect(alert).toContainText('locked what you changed, so nothing was saved. Choose “Request a Change” beside it')
    // Where they pressed the button, which is a long way from the top.
    await expect(alert).toBeInViewport({ ratio: 1 })
    await expect(field).toHaveValue('Maya Ortiz Reyes')
    await expect(field).toHaveAttribute('readonly', '')
    await expect(page.getByLabel('Phone Number')).toHaveValue('+1 555 010 1111')
    await legal.getByRole('button', { name: 'Request a Change' }).click()
    const dialog = page.getByRole('dialog', { name: 'Legal name' })
    await expect(dialog.getByLabel('Legal Name')).toHaveValue('Maya Third')

    // Unlocked by then: theirs to change again, with what they typed.
    await unlock(officer.page, 'Maya Ortiz Reyes', 'LegalName', 'She is changing it.')
    await dialog.getByRole('button', { name: 'Send Request' }).click()
    await expect(dialog.getByRole('alert')).toContainText('This is unlocked now')
    await dialog.getByRole('button', { name: 'Close' }).click()
    await expect(field).toHaveValue('Maya Third')
    const saved = page.waitForResponse((one) => one.request().method() === 'PATCH')
    await save.click()
    expect((await saved).status()).toBe(200)
    const { spec } = (await api(page, 'get', 'accounts/me')).body
    expect([spec.legalName, spec.phoneNumber]).toEqual(['Maya Third', '+1 555 010 1111'])
  })

  test('says that a detail stays verified only as it is, as they start to change it', async ({ browser }) => {
    const maya = await somebody(browser, 'Maya Ortiz')
    await maya.finish()
    const officer = await checker(browser, 'Olu Officer')
    await decide(officer.page, await ask(maya.page, 'LegalName'), { outcome: 'Right', method: 'VoidedCheck' })
    const { page } = maya
    for (const width of [1280, 390]) {
      await page.setViewportSize({ width, height: 900 })
      await page.goto('/account')
      const field = page.getByLabel('Legal Name', { exact: true })
      await expect(field).toHaveValue('Maya Ortiz')
      const legal = under(page, 'Legal Name')
      const next = page.getByLabel('Preferred Name')
      const at = await next.boundingBox()
      await expect(legal).not.toContainText('No longer verified')
      await field.press('End')
      await field.press('x')
      await expect(legal.getByRole('status')).toHaveText('No longer verified once you save.')
      expect(await next.boundingBox()).toEqual(at)
      await field.press('Backspace')
      await expect(legal).not.toContainText('No longer verified')
    }
  })

  test('keeps where they live as it is while it is locked, whatever becomes of where they get their mail', async ({ browser }) => {
    const maya = await somebody(browser, 'Maya Ortiz')
    await maya.finish()
    await api(maya.page, 'patch', 'accounts/me', { spec: { mailingAddress: HOME, residentialAddress: HOME } })
    await lockedBy(maya.email, 'residential_address')
    const { page } = maya
    await page.goto('/account')
    const lives = section(page, 'Residential Address').getByLabel('Street Address')
    await expect(lives).toHaveValue('1 Garden Way')
    await expect(lives).toHaveAttribute('readonly', '')
    await expect(page.getByRole('checkbox', { name: 'Same as My Mailing Address' })).toHaveCount(0)
    await section(page, 'Mailing Address').getByLabel('Street Address').fill('5 New Place')
    await page.getByRole('button', { name: 'Save Details' }).click()
    await says(page, 'Saved.')
    await expect(lives).toHaveValue('1 Garden Way')
    const { spec } = (await api(page, 'get', 'accounts/me')).body
    expect([spec.mailingAddress.streetAddress, spec.residentialAddress.streetAddress]).toEqual(['5 New Place', '1 Garden Way'])

    // To ask for another, on the smallest phone: all of it can be reached, and the button is there all along.
    await page.setViewportSize({ width: 320, height: 480 })
    await section(page, 'Residential Address').getByRole('button', { name: 'Request a Change' }).click()
    const dialog = page.getByRole('dialog', { name: 'Residential address' })
    await expect(dialog.getByRole('button', { name: 'Send Request' })).toBeInViewport({ ratio: 1 })
    await dialog.getByLabel('Country').scrollIntoViewIfNeeded()
    await expect(dialog.getByLabel('Country')).toBeInViewport({ ratio: 1 })
    await dialog.getByLabel('Street Address').fill('8 New Home')
    await dialog.getByRole('button', { name: 'Send Request' }).click()
    await expect(section(page, 'Residential Address')).toContainText('Your change is waiting.')

    // Not accepted, it stays as it was, and that is what they read: not that it is not verified.
    const officer = await checker(browser, 'Olu Officer')
    const { items } = (await api(page, 'get', 'detailrequests')).body
    await decide(officer.page, items.find(({ spec }: { spec: { change: unknown } }) => spec.change).metadata.name, { outcome: 'TurnedDown', reason: 'There is no such house.' })
    await page.goto('/account/checks')
    const done = page.getByRole('main').getByRole('listitem').first()
    await expect(done).toContainText(/Residential address\s*The change you asked for was not accepted\.\s*There is no such house\./)
    await expect(done).not.toContainText('Not verified')
  })

  test('shows whoever answers second what the first did, and keeps what they typed', async ({ browser }) => {
    const maya = await somebody(browser, 'Maya Ortiz')
    await maya.finish()
    const first = await checker(browser, 'Olu Officer')
    const second = await checker(browser, 'Kit Clerk')
    const name = await ask(maya.page, 'LegalName')
    const { page } = second
    await page.goto(`/checks/${name}`)
    await page.getByRole('radio', { name: 'I could not check it' }).click()
    await page.getByLabel('Reason').fill('The letter came back.')
    await decide(first.page, name, { outcome: 'Right', method: 'Payment' })
    await page.getByRole('button', { name: 'Save Answer' }).click()
    const alert = page.getByRole('main').getByRole('alert')
    await expect(alert).toHaveCount(1)
    await expect(alert).toContainText(/This was answered already\..*What you entered here was not saved\. Checked, and verified\. Olu Officer, /)
    await expect(page.getByLabel('Reason')).toHaveValue('The letter came back.')
    await expect(page.getByText(/^Checked, and verified\. Olu Officer, /)).toBeInViewport()
    await keepsTheKeyboard(page)
    // It can be read, and not sent.
    await expect(page.getByRole('button', { name: 'Save Answer' })).toHaveCount(0)
    expect((await api(maya.page, 'get', 'accounts/me')).body.status.legalNameVerified).toBe(true)
    await page.reload()
    await expect(page.getByRole('main')).toContainText(/Checked, and verified\. Olu Officer, .*They were told by email\./)
    await expect(page.getByRole('main')).not.toContainText('The letter came back.')
  })

  test('lists what is locked, to be unlocked with a reason and nothing else', async ({ browser }) => {
    const maya = await somebody(browser, 'Maya Lockwood')
    await maya.finish()
    const officer = await checker(browser, 'Olu Officer')
    await api(maya.page, 'patch', 'accounts/me', { spec: { mailingAddress: { ...HOME, streetAddress: '41 Locked Lane' } } })
    await decide(officer.page, await ask(maya.page, 'MailingAddress'), { outcome: 'Right', method: 'Letter', lock: true })
    const { page } = officer
    await page.goto('/')
    await sidebar(page).getByRole('link', { name: 'Locked details' }).click()
    await expect(page.getByRole('heading', { name: 'Locked details', level: 1 })).toBeVisible()
    const row = page.getByRole('listitem').filter({ hasText: 'Maya Lockwood' })
    await expect(row).toContainText(/Locked since .*Mailing address/)
    await expect(page.getByRole('main')).not.toContainText('Locked Lane')
    await expect(row.getByRole('link')).toHaveCount(0)
    await row.getByRole('button', { name: 'Unlock It' }).click()
    const dialog = page.getByRole('dialog', { name: 'Unlock this detail?' })
    await expect(dialog).toContainText('Maya Lockwood · Mailing address')
    await dialog.getByRole('button', { name: 'Unlock It' }).click()
    await expect(dialog.getByText('Write the reason.')).toBeVisible()
    await dialog.getByLabel('Reason').fill('She is moving.')
    await dialog.getByLabel('Reason').press('End')
    await dialog.getByLabel('Reason').press('Enter')
    await page.keyboard.type('Then we check it again.')
    await dialog.getByRole('button', { name: 'Unlock It' }).click()
    await says(page, 'Saved. They are told by email')
    await expect(row).toHaveCount(0)
    await keepsTheKeyboard(page)
    // Hers to change again, and still what was checked; she can read why.
    const { spec, status } = (await api(maya.page, 'get', 'accounts/me')).body
    expect([spec.mailingAddress.streetAddress, status.mailingAddressVerified, status.locks]).toEqual(['41 Locked Lane', true, []])
    await maya.page.goto('/account/checks')
    await expect(maya.page.getByRole('main').getByRole('listitem').first()).toContainText(/Olu Officer, .*Unlocked\. You can change it yourself again\..*She is moving\./)
    // On the lines it was written on.
    expect(await maya.page.getByText('She is moving.').innerText()).toMatch(/She is moving\.\nThen we check it again\./)
  })

  test('shows a long list in pages, and goes on where the next one starts', async ({ browser }) => {
    const officer = await checker(browser, 'Olu Officer')
    const { page } = officer
    const all = Array.from({ length: 60 }, (_, at) => ({ apiVersion: 'id.fairgarden.org/v1alpha1', kind: 'DetailLock', metadata: { name: `lock-${at}`, creationTimestamp: '2026-01-05T10:00:00.000Z', resourceVersion: `${at}` }, spec: { person: `Person ${at + 1}`, detail: 'LegalName' } }))
    const list = (from: number, to: number) => ({ apiVersion: 'id.fairgarden.org/v1alpha1', kind: 'DetailLockList', metadata: to < all.length ? { continue: `from-${to}`, remainingItemCount: all.length - to } : {}, items: all.slice(from, to) })
    await page.route(/\/detaillocks(\?|$)/, (route) => route.fulfill({ json: new URL(route.request().url()).searchParams.get('continue') === 'from-50' ? list(50, 60) : list(0, 50) }))
    await page.goto('/checks/locked')
    const rows = page.getByRole('main').getByRole('listitem')
    await expect(rows).toHaveCount(50)
    await page.getByRole('button', { name: 'Show More (10 Left)' }).click()
    await expect(rows).toHaveCount(60)
    await expect(rows.nth(50).getByRole('button', { name: 'Unlock It' })).toBeFocused()
    await expect(rows.nth(50)).toContainText('Person 51')
    await expect(page.getByRole('button', { name: /^Show More/ })).toHaveCount(0)
  })

  test('is for nobody whose own address is not proven, who is told why', async ({ browser }) => {
    const maya = await somebody(browser, 'Maya Ortiz')
    await maya.finish()
    const name = await ask(maya.page, 'LegalName')
    const officer = await somebody(browser, 'Una Officer', ['officers'])
    await officer.finish()
    const { page } = officer
    const why = page.getByText('You can check other people’s details here once your own email address is verified.')
    for (const path of ['/account', '/checks', '/checks/person', '/checks/locked', `/checks/${name}`]) {
      await page.goto(path)
      await expect(why, path).toBeVisible()
      await expect(page.getByRole('main'), path).not.toContainText('Maya Ortiz')
    }
    await expect(sidebar(page).getByRole('link', { name: 'What was checked' })).toBeVisible()
    for (const link of ['Details to check', 'Put a detail right', 'Locked details']) await expect(sidebar(page).getByRole('link', { name: link })).toHaveCount(0)
    const refused = [
      await api(page, 'get', 'detailreviews'),
      await api(page, 'get', 'detaillocks'),
      await api(page, 'post', 'detailrecords', { spec: { email: maya.email } }),
    ]
    expect(refused.map(({ code }) => code)).toEqual([403, 403, 404])

    await verifyEmail(page, page.request, officer.email)
    await page.goto('/account')
    await expect(sidebar(page).getByRole('link', { name: 'Locked details' })).toBeVisible()
    await expect(why).not.toBeVisible()
    await page.goto(`/checks/${name}`)
    await expect(page.getByText('Maya Ortiz').first()).toBeVisible()
  })

  test('says why not beside the address, and keeps nobody waiting for it', async ({ browser }) => {
    const officer = await somebody(browser, 'Una Officer', ['officers'])
    await officer.finish()
    const { page } = officer
    const why = page.getByText('You can check other people’s details here once your own email address is verified.')
    let asked = 0
    let answered = 0
    await page.route('**/detailaccess/current', async (route) => {
      asked += 1
      const response = await route.fetch()
      await new Promise((done) => setTimeout(done, 3000))
      answered += 1
      await route.fulfill({ response }).catch(() => undefined)
    })
    for (const [width, height] of [[1280, 900], [390, 844]]) {
      await page.setViewportSize({ width, height })
      ;[asked, answered] = [0, 0]
      await page.goto('/account')
      const field = page.getByLabel('Legal Name', { exact: true })
      await expect(field).toHaveValue('Una Officer')
      await expect(page.getByRole('button', { name: 'Verify Address' })).toBeVisible()
      expect(answered, `${width} px`).toBe(0)
      await expect(why).not.toBeVisible()
      const at = await field.boundingBox()
      await expect(why).toBeVisible()
      expect(await field.boundingBox(), `${width} px`).toEqual(at)
      // Under the address on a phone, and as wide as there is room for.
      if (width === 390) expect((await why.boundingBox())!.width).toBeGreaterThan(300)
      expect(asked, `${width} px`).toBe(1)
    }
    // Nor is anything asked twice by a page that has to wait for it.
    const wanted: string[] = []
    page.on('request', (one) => {
      const [, path] = /\/v1alpha1\/(detail\w+)/.exec(one.url()) ?? []
      if (path) wanted.push(path)
    })
    for (const [path, ...others] of [['/checks', 'detailreviews'], ['/checks/person'], ['/checks/locked', 'detaillocks']]) {
      wanted.length = 0
      await page.goto(path)
      await expect(why, path).toBeVisible()
      await page.waitForTimeout(300)
      expect(wanted.sort(), path).toEqual(['detailaccess', ...others])
    }
  })

  test('shows no answer about one person as another’s, however late it comes', async ({ browser }) => {
    const maya = await somebody(browser, 'Maya Ortiz', undefined, { preferredName: 'Maya O.' })
    await maya.finish()
    const ben = await somebody(browser, 'Ben Wood', undefined, { preferredName: 'Benny' })
    await ben.finish()
    const { page } = await checker(browser, 'Kit Clerk')
    await decide(page, await ask(maya.page, 'PreferredName'), { outcome: 'Right', method: 'InUse' })
    await page.goto('/checks/person')
    const open = async (email: string, person: string) => {
      await page.getByLabel('Email Address').fill(email)
      await page.getByRole('button', { name: 'Open Record' }).click()
      await expect(page.locator('[data-detail=LegalName]')).toContainText(person)
    }
    const legal = page.locator('[data-detail=LegalName]')
    const putRight = async (name: string, lock: boolean) => {
      await legal.getByRole('button', { name: 'Put It Right' }).click()
      await legal.getByLabel('Legal Name', { exact: true }).fill(name)
      await legal.getByRole('radio', { name: 'A voided check' }).click()
      if (lock) await legal.getByRole('checkbox', { name: 'Lock it' }).check()
      await legal.getByRole('button', { name: 'Save Answer' }).click()
    }
    const staysBens = async (answer: Promise<unknown>) => {
      await answer
      await page.waitForTimeout(400)
      await expect(legal).toContainText(/Benny\s*Ben Wood\s*Not verified/)
      await expect(legal).not.toContainText(/Maya|Locked/)
    }

    // Saved, for Maya, and Ben's record is opened before that is back: it is told whose it was.
    await open(maya.email, 'Maya O.')
    await late(page, '**/detailcorrections')
    const saved = page.waitForResponse('**/detailcorrections')
    await putRight('Maya Secret Ortiz', true)
    await open(ben.email, 'Benny')
    await staysBens(saved)
    await says(page, 'Maya O. · Legal name')
    await page.unrouteAll({ behavior: 'wait' })
    expect((await api(maya.page, 'get', 'accounts/me')).body.spec.legalName).toBe('Maya Secret Ortiz')

    // Unlocked, and what it reads by then is asked for again.
    await open(maya.email, 'Maya O.')
    await expect(legal).toContainText('Maya Secret Ortiz')
    await legal.getByRole('button', { name: 'Unlock It' }).click()
    const dialog = page.getByRole('dialog', { name: 'Unlock this detail?' })
    await dialog.getByLabel('Reason').fill('She asked us to.')
    let first = true
    await page.route('**/detailrecords', async (route) => {
      const slow = first
      first = false
      const response = await route.fetch()
      if (slow) await new Promise((done) => setTimeout(done, 1500))
      await route.fulfill({ response }).catch(() => undefined)
    })
    const looked = page.waitForResponse('**/detailrecords')
    await dialog.getByRole('button', { name: 'Unlock It' }).click()
    await expect(dialog).toHaveCount(0)
    await open(ben.email, 'Benny')
    await staysBens(looked)
    await page.unrouteAll({ behavior: 'wait' })

    // Refused, once there is no form to say it in: it is still said, and of whom.
    await open(maya.email, 'Maya O.')
    await api(maya.page, 'patch', 'accounts/me', { spec: { legalName: 'Maya Third' } })
    await late(page, '**/detailcorrections')
    const refused = page.waitForResponse('**/detailcorrections')
    await putRight('Maya Fourth', false)
    await open(ben.email, 'Benny')
    await staysBens(refused)
    await says(page, /Couldn.t save\./)
    expect((await api(maya.page, 'get', 'accounts/me')).body.spec.legalName).toBe('Maya Third')
    await page.unrouteAll({ behavior: 'wait' })

    // And where the form goes while what is there by now is asked for.
    await page.goto('/checks/person')
    await open(maya.email, 'Maya O.')
    await api(maya.page, 'patch', 'accounts/me', { spec: { legalName: 'Maya Fifth' } })
    let held = true
    await page.route('**/detailrecords', async (route) => {
      const slow = held
      held = false
      const response = await route.fetch()
      if (slow) await new Promise((done) => setTimeout(done, 1500))
      await route.fulfill({ response }).catch(() => undefined)
    })
    const lookedAgain = page.waitForRequest('**/detailrecords')
    const known = page.waitForResponse('**/detailrecords')
    await putRight('Maya Sixth', false)
    await lookedAgain
    await open(ben.email, 'Benny')
    await staysBens(known)
    await says(page, /Couldn.t save\./)
    await says(page, 'Maya O. · Legal name')
    expect((await api(maya.page, 'get', 'accounts/me')).body.spec.legalName).toBe('Maya Fifth')
  })

  test('shows each request as itself, going back and forth between two', async ({ browser }) => {
    const maya = await somebody(browser, 'Maya Ortiz', undefined, { preferredName: 'Maya O.' })
    await maya.finish()
    const ben = await somebody(browser, 'Ben Wood', undefined, { preferredName: 'Benny' })
    await ben.finish()
    const { page } = await checker(browser, 'Kit Clerk')
    const [hers, his] = [await ask(maya.page, 'LegalName'), await ask(ben.page, 'LegalName')]
    const main = page.getByRole('main')
    await page.goto(`/checks/${hers}`)
    await expect(main).toContainText('Maya Ortiz')
    await sidebar(page).getByRole('link', { name: 'Details to check' }).click()
    await main.locator(`a[href$="/checks/${his}"]`).click()
    await expect(main).toContainText('Ben Wood')
    // Hers is on its way when they go on to his.
    const go = (by: number) => page.evaluate((steps) => history.go(steps), by)
    await late(page, `**/detailreviews/${hers}`)
    const read = page.waitForResponse(`**/detailreviews/${hers}`)
    await go(-2)
    await expect(page).toHaveURL(new RegExp(hers))
    await expect(main).not.toContainText('Ben Wood')
    await go(2)
    await expect(main).toContainText('Ben Wood')
    await read
    await page.waitForTimeout(400)
    await expect(main).toContainText('Ben Wood')
    await expect(main).not.toContainText('Maya')
    await page.unrouteAll({ behavior: 'wait' })
    // So is what came of his, when they are back at hers.
    await page.getByRole('radio', { name: 'It is right', exact: true }).click()
    await page.getByRole('radio', { name: 'A voided check' }).click()
    await late(page, `**/detailreviews/${his}/decision`)
    const decided = page.waitForResponse(`**/detailreviews/${his}/decision`)
    await page.getByRole('button', { name: 'Save Answer' }).click()
    await go(-2)
    await expect(main).toContainText('Maya Ortiz')
    await decided
    await page.waitForTimeout(400)
    await expect(main).toContainText('Maya Ortiz')
    await expect(main).not.toContainText(/Benny|Checked, and verified/)
    await expect(page.getByRole('button', { name: 'Save Answer' })).toBeEnabled()
    expect((await api(ben.page, 'get', 'accounts/me')).body.status.legalNameVerified).toBe(true)
    expect((await api(maya.page, 'get', 'accounts/me')).body.status.legalNameVerified).toBe(false)
  })

  test('says what became of a lock that is another by the time they unlock it', async ({ browser }) => {
    const maya = await somebody(browser, 'Maya Ortiz', undefined, { preferredName: 'Maya Lockhart' })
    await maya.finish()
    const other = await checker(browser, 'Ada Other')
    const { page } = await checker(browser, 'Olu Officer')
    const requests: Record<string, string> = {}
    for (const [detail, method] of [['LegalName', 'Payment'], ['PreferredName', 'InUse']]) {
      requests[detail] = await ask(maya.page, detail)
      await decide(other.page, requests[detail], { outcome: 'Right', method, lock: true })
    }
    const lockAgain = async (detail: string) => {
      await unlock(other.page, 'Maya Lockhart', detail, 'By mistake.')
      const { metadata } = (await api(other.page, 'get', `detailreviews/${requests[detail]}`)).body
      expect((await api(other.page, 'post', `detailreviews/${requests[detail]}/lock`, { metadata: { resourceVersion: metadata.resourceVersion } })).code).toBe(200)
    }
    const locks = async () => (await api(maya.page, 'get', 'accounts/me')).body.status.locks.map(({ detail }: { detail: string }) => detail).sort()
    const dialog = page.getByRole('dialog', { name: 'Unlock this detail?' })
    const reason = dialog.getByLabel('Reason')
    const send = dialog.getByRole('button', { name: 'Unlock It' })
    const row = (detail: string) => page.getByRole('main').getByRole('listitem').filter({ hasText: 'Maya Lockhart' }).filter({ hasText: detail })

    // In the list: locked again since, it says so and stays, with the reason; sent again, it is that one that goes.
    await page.goto('/checks/locked')
    await expect(row('Legal name')).toHaveCount(1)
    await lockAgain('LegalName')
    await row('Legal name').getByRole('button', { name: 'Unlock It' }).click()
    await reason.fill('She is moving.')
    await send.click()
    await expect(dialog.getByRole('alert')).toContainText('It is still locked: it was unlocked and locked again after this page opened.')
    await expect(reason).toHaveValue('She is moving.')
    expect(await locks()).toEqual(['LegalName', 'PreferredName'])
    await send.click()
    await says(page, 'Saved. They are told by email')
    await expect(row('Legal name')).toHaveCount(0)
    expect(await locks()).toEqual(['PreferredName'])
    // Unlocked by somebody else.
    await row('Preferred name').getByRole('button', { name: 'Unlock It' }).click()
    await reason.fill('She is moving.')
    await unlock(other.page, 'Maya Lockhart', 'PreferredName', 'She asked us to.')
    await send.click()
    await says(page, 'It was unlocked already.')
    await says(page, 'Maya Lockhart · Preferred name')
    await expect(row('Preferred name')).toHaveCount(0)
    await keepsTheKeyboard(page)

    // On the request's own page, and on her record: the same.
    const lockIt = async (detail: string) => {
      const { metadata } = (await api(other.page, 'get', `detailreviews/${requests[detail]}`)).body
      expect((await api(other.page, 'post', `detailreviews/${requests[detail]}/lock`, { metadata: { resourceVersion: metadata.resourceVersion } })).code).toBe(200)
    }
    for (const look of ['request', 'record']) {
      await lockIt('LegalName')
      if (look === 'request') await page.goto(`/checks/${requests.LegalName}`)
      else {
        await page.goto('/checks/person')
        await page.getByLabel('Email Address').fill(maya.email)
        await page.getByRole('button', { name: 'Open Record' }).click()
      }
      await page.getByRole('button', { name: 'Unlock It' }).first().click()
      await reason.fill('She is moving.')
      await lockAgain('LegalName')
      await send.click()
      await expect(dialog.getByRole('alert'), look).toContainText('It is still locked')
      await expect(reason).toHaveValue('She is moving.')
      await unlock(other.page, 'Maya Lockhart', 'LegalName', 'She asked us to.')
      await send.click()
      await says(page, 'It was unlocked already.')
      await expect(dialog).toHaveCount(0)
      await expect(page.getByRole('main')).not.toContainText('Locked since')
      await keepsTheKeyboard(page)
    }

    // No longer theirs to unlock: it stays locked, and that is what is said.
    await lockIt('LegalName')
    for (const [path, says404] of [['/checks/locked', 'This is for somebody else here to do.'], [`/checks/${requests.LegalName}`, 'There is nothing to check here.']]) {
      await giveRoles(page, ['officers'])
      await page.goto(path)
      await (path === '/checks/locked' ? row('Legal name') : page).getByRole('button', { name: 'Unlock It' }).click()
      await reason.fill('She is moving.')
      await giveRoles(page, ['Greeter'])
      await send.click()
      await says(page, /Couldn.t save\./)
      await expect(dialog).toHaveCount(0)
      await expect(page.getByRole('main')).toContainText(says404)
      await expect(page.getByRole('main')).not.toContainText('Maya')
      await keepsTheKeyboard(page)
      expect(await locks()).toEqual(['LegalName'])
    }
  })

  test('puts nothing right with what is there already, and says beside it what to choose', async ({ browser }) => {
    const maya = await somebody(browser, 'Maya Ortiz')
    await maya.finish()
    await api(maya.page, 'patch', 'accounts/me', { spec: { mailingAddress: HOME } })
    const { page } = await checker(browser, 'Olu Officer')
    const sent: string[] = []
    page.on('request', (one) => {
      if (one.method() === 'POST' && one.url().endsWith('/decision')) sent.push(one.url())
    })
    const wrong = async (name: string, way: string) => {
      await page.goto(`/checks/${name}`)
      await page.getByRole('radio', { name: 'It is wrong, and I know what is right' }).click()
      await page.getByRole('radio', { name: way }).click()
      await page.getByRole('button', { name: 'Save Answer' }).click()
    }
    await wrong(await ask(maya.page, 'MailingAddress'), 'A letter reached them')
    await expect(page.getByLabel('Street Address')).toHaveAccessibleDescription(/This is what is there already\. If it is right, choose “It is right”\./)
    const legal = await ask(maya.page, 'LegalName')
    await wrong(legal, 'A voided check')
    const name = page.getByLabel('Legal Name', { exact: true })
    await expect(name).toHaveAccessibleDescription('This is what is there already. If it is right, choose “It is right”.')
    await page.getByRole('radio', { name: 'It is right', exact: true }).click()
    await page.getByRole('checkbox', { name: 'Lock it' }).check()
    const answer = page.waitForResponse('**/decision')
    await page.getByRole('button', { name: 'Save Answer' }).click()
    expect((await answer).status()).toBe(200)
    // Of a change they ask for: that, and what it is to replace.
    sent.length = 0
    await wrong(await ask(maya.page, 'LegalName', { name: 'Maya Reyes' }), 'A voided check')
    await expect(name).toHaveAccessibleDescription('This is what they ask for. If it is right, choose “The change is right”.')
    await name.fill('Maya Ortiz')
    await page.getByRole('button', { name: 'Save Answer' }).click()
    await expect(name).toHaveAccessibleDescription('This is what is there already. To leave it so, choose “I could not check it” and write the reason.')
    expect(sent).toEqual([])
    await name.fill('Maya Ortiz Reyes')
    await page.getByRole('button', { name: 'Save Answer' }).click()
    await expect(page.getByText(/^Put right, and verified\. Olu Officer, /)).toBeVisible()
    await maya.page.goto('/account/checks')
    await expect(maya.page.getByRole('main').getByRole('listitem').filter({ hasText: 'Put right' })).toHaveCount(1)
  })

  test('shows where somebody put right that they live, though the box over it was ticked', async ({ browser }) => {
    const maya = await somebody(browser, 'Maya Ortiz')
    await maya.finish()
    await api(maya.page, 'patch', 'accounts/me', { spec: { mailingAddress: HOME, residentialAddress: HOME } })
    const officer = await checker(browser, 'Olu Officer')
    const { page } = maya
    await page.goto('/account')
    const box = page.getByRole('checkbox', { name: 'Same as My Mailing Address' })
    const mails = section(page, 'Mailing Address').getByLabel('Street Address')
    const lives = section(page, 'Residential Address').getByLabel('Street Address')
    await expect(box).toBeChecked()
    await mails.fill('5 New Place')
    await decide(officer.page, await ask(page, 'ResidentialAddress'), { outcome: 'Wrong', method: 'OfficialMail', correction: { address: { ...HOME, streetAddress: '7 Right Road' } } })
    await page.getByRole('button', { name: 'Save Details' }).click()
    await expect(page.getByRole('main').getByRole('alert')).toContainText('It is shown as it is now, with what you typed.')
    await expect(box).not.toBeChecked()
    await expect(lives).toHaveValue('7 Right Road')
    await expect(mails).toHaveValue('5 New Place')
    await expect(section(page, 'Residential Address')).not.toContainText('No longer verified')
    await page.getByRole('button', { name: 'Save Details' }).click()
    await says(page, 'Saved.')
    const { spec, status } = (await api(page, 'get', 'accounts/me')).body
    expect([spec.mailingAddress.streetAddress, spec.residentialAddress.streetAddress, status.residentialAddressVerified]).toEqual(['5 New Place', '7 Right Road', true])
  })

  test('says beside “Details to check” how many wait, in words too, and moves nothing for it', async ({ browser }) => {
    test.slow()
    const maya = await somebody(browser, 'Maya Ortiz')
    await maya.finish()
    const officer = await checker(browser, 'Olu Officer')
    await ask(maya.page, 'LegalName')
    const { page } = officer
    // As many as the page of them has, whoever else asks meanwhile.
    await page.goto('/checks')
    const link = sidebar(page).getByRole('link', { name: 'Details to check' })
    await expect(link).toHaveAccessibleName(/^Details to check,? \d+ waiting$/)
    expect(Number(/\d+/.exec((await link.textContent())!)![0])).toBeGreaterThan(0)

    const access = (await api(page, 'get', 'detailaccess/current')).body
    for (const { locale: tag } of LANGUAGES) {
      const heights: unknown[] = []
      for (const waiting of [0, 1, 128]) {
        await page.route('**/detailaccess/current', (route) => route.fulfill({ json: { ...access, status: { ...access.status, waiting } } }))
        await page.goto(`/${tag}/policy`)
        const checks = page.locator('nav a[href$="/checks"]:not([href$="/account/checks"])')
        await expect(checks).toHaveCount(1)
        // Said in words, and not only as a number, wherever there is one.
        const said = await checks.evaluate((element) => element.textContent)
        expect(/\p{N}/u.test(said ?? ''), `${tag} with ${waiting}: ${said}`).toBe(waiting > 0)
        heights.push(await page.locator('nav a').evaluateAll((links) => links.map((one) => (({ top, height }) => [Math.round(top), Math.round(height)])(one.getBoundingClientRect()))))
        await page.unrouteAll({ behavior: 'wait' })
      }
      expect(heights[1], tag).toEqual(heights[0])
      expect(heights[2], tag).toEqual(heights[0])
    }
  })
})
