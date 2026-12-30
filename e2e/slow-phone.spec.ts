import { randomUUID } from 'node:crypto'
import { expect, test, type Browser, type Page } from '@playwright/test'
import type { Position } from '@fairgarden/id/lib/api/schemas'
import { early, giveRoles, inEnglish, mockClaims, MOCK, signUp, startJoining, uniqueEmail, verifyEmail } from './fixtures'

/** What somebody types, picks and presses before the page's scripts are there, as on a slow phone: none of it is lost once they come. */

const letters = () => Array.from({ length: 6 }, () => 'bcdfghjklmnpqrstvwxz'[Math.floor(Math.random() * 20)]).join('')
const main = (page: Page) => page.getByRole('main')

/** Somebody signed in, a member in good standing, who goes by a name that nobody else in the run has. */
const somebody = async (browser: Browser, first: string, roles: string[] = []) => {
  const page = await (await browser.newContext()).newPage()
  const [email, name] = [uniqueEmail('slow'), `${first} ${letters()}`]
  await signUp(page, { email, name: `Legal ${letters()}`, preferredName: name, gender: 'Other' })
  await page.getByRole('button', { name: 'Allow' }).click()
  await mockClaims(page)
  await startJoining(page)
  await verifyEmail(page, page.request, email)
  await giveRoles(page, roles)
  const { status } = await (await page.request.get('/api/v1alpha1/sessions/current')).json()
  return { page, name, username: name.toLowerCase().replace(' ', '-'), account: status.account.name as string }
}
type Somebody = Awaited<ReturnType<typeof somebody>>

const positionOf = async (page: Page, name: string): Promise<Position> => (await page.request.get(`/api/v1alpha1/positions/${name}`)).json()
const holdersOf = async (page: Page, name: string) => (await positionOf(page, name)).status.holders.map(({ person, leaves }) => ({ person, leaves }))

/** What of a page can be typed in, picked or chosen as it is: seen, and not shut. */
const usable = (page: Page) =>
  page
    .locator('input:not([type=hidden]), textarea, select, [contenteditable=true], [role=radio], [role=checkbox], [role=combobox], [role=switch]')
    .evaluateAll((all) =>
      all.filter((one) => !one.closest('[inert]') && one.getClientRects().length > 0 && !(one as HTMLInputElement).disabled).map((one) => one.getAttribute('name') ?? one.getAttribute('role') ?? one.tagName)
    )

test('hardly any page has something to type in before that, and each that has is tried here', async ({ browser }) => {
  test.slow()
  const { page, name, username } = await somebody(browser, 'Olu', ['officers'])
  const batch = randomUUID()
  const made = { metadata: { name: batch }, spec: { on: { kind: 'Tray', tray: 'canon-mp' }, memberSince: true, people: [{ username, person: name }] } }
  expect((await page.request.post('/api/v1alpha1/nametagbatches', { data: made })).status()).toBe(201)

  const SIDES = ['left', 'right', 'top', 'bottom']
  const nothing = ['/account', '/account/passkeys', '/account/sharing', '/account/decisions', '/account/checks', '/checks', '/checks/locked', '/checks/person', `/checks/${randomUUID()}`, '/tags', `/tags/${batch}`, `/tags/${batch}/print`, '/tags/trays/canon-mp', '/tags/trays/own', `/tags/trays/canon-mp/for/${batch}`]
  const something = { '/tags/trays/canon-mp/print': SIDES, [`/tags/trays/canon-mp/for/${batch}/print`]: SIDES, '/positions': ['title'], '/positions/vice-president': ['looked'] }
  for (const [path, boxes] of [...nothing.map((path) => [path, []] as const), ...Object.entries(something)]) {
    const other = await page.context().newPage()
    await early(other, path)
    // What the server is not done with yet comes a moment later.
    await other.waitForFunction(() => document.readyState !== 'loading')
    expect(await usable(other), path).toEqual(boxes)
    await other.close()
  }

  // Nor has signing in and up.
  const visitor = await (await browser.newContext()).newPage()
  await inEnglish(visitor)
  await early(visitor, `${MOCK}/login?scope=openid`)
  await expect(visitor).toHaveURL(/\/interaction\//)
  expect(await usable(visitor)).toEqual([])
})

test('keeps what is typed in a box, and the cursor in it', async ({ browser }) => {
  const { page } = await somebody(browser, 'Olu', ['officers'])
  for (const [path, label] of [['/positions', 'What It Is Called'], ['/positions/vice-president', 'Member']]) {
    const letGo = await early(page, path)
    const box = main(page).getByLabel(label)
    await box.fill('Tool Shed Keeper')
    await box.focus()
    await box.evaluate((one: HTMLInputElement) => one.setSelectionRange(5, 9))
    await letGo()
    await expect(box).toHaveValue('Tool Shed Keeper')
    await expect(box).toBeFocused()
    expect(await box.evaluate((one: HTMLInputElement) => [one.selectionStart, one.selectionEnd])).toEqual([5, 9])
  }

  const letGo = await early(page, '/tags/trays/canon-mp/print')
  const counts = { Left: '3', Right: '5', Top: '2', Bottom: '6' }
  for (const [side, count] of Object.entries(counts)) await main(page).getByLabel(side, { exact: true }).fill(count)
  await letGo()
  for (const [side, count] of Object.entries(counts)) await expect(main(page).getByLabel(side, { exact: true })).toHaveValue(count)
  // What it sends, and no further: how a tray prints is for everybody here.
  await page.route('**/count', (route) => route.abort())
  const [sent] = await Promise.all([page.waitForRequest('**/count'), main(page).getByRole('button', { name: 'Correct the Position' }).click()])
  expect(sent.postData()).toContain('left=3&right=5&top=2&bottom=6')
})

/** One position, that each of these gives to the same few people in turn. */
test.describe('giving a position that somebody holds', () => {
  test.describe.configure({ mode: 'default' })
  const VICE = 'vice-president'
  let [olu, hal, nia]: Somebody[] = []
  test.beforeAll(async ({ browser }) => {
    ;[olu, hal, nia] = [await somebody(browser, 'Olu', ['officers']), await somebody(browser, 'Hal'), await somebody(browser, 'Nia')]
  })
  test.afterAll(async () => {
    for (const one of [olu, hal, nia]) await one?.page.context().close()
  })

  /** Hal holds it and nobody else, and Nia is about to: the page of the last step, with none of its scripts there. */
  const lastStep = async () => {
    const { page } = olu
    for (const { name } of (await positionOf(page, VICE)).status.holders) {
      expect((await page.request.post(`/api/v1alpha1/positionholders/${name}/ending`, { data: { spec: { how: 'TermOver' } } })).ok()).toBe(true)
    }
    const { metadata } = await positionOf(page, VICE)
    expect((await page.request.post('/api/v1alpha1/positionholders', { data: { spec: { position: { name: VICE, resourceVersion: metadata.resourceVersion }, account: hal.account } } })).status()).toBe(201)
    await page.goto(`/positions/${VICE}`)
    const again = main(page).getByRole('button', { name: 'Find Somebody Else' })
    if (await again.isVisible()) await again.click()
    await main(page).getByLabel('Member').fill(nia.name)
    await main(page).getByRole('button', { name: 'Find Members' }).click()
    await main(page).getByRole('button', { name: `Choose ${nia.name}` }).click()
    await expect(main(page).getByRole('button', { name: 'Give Position' })).toBeVisible()
    const letGo = await early(page, page.url())
    // What is chosen for them, and they mean the other.
    await expect(main(page).getByText(`In place of ${hal.name}, whose term is over`)).toBeVisible()
    await main(page).getByText(`As well as ${hal.name}`).click()
    await main(page).getByLabel('Term Ends').fill('2099-02-28')
    return { page, letGo }
  }
  const give = async (page: Page) => {
    await main(page).getByRole('button', { name: 'Give Position' }).click()
    await expect(main(page).getByText('They have the position.')).toBeVisible()
    expect(await holdersOf(page, VICE)).toEqual(expect.arrayContaining([hal, nia].map(({ name }) => ({ person: name, leaves: false }))))
  }

  test('ends nobody’s term, where they said so and pressed the button before that', async () => {
    const { page, letGo } = await lastStep()
    await give(page)
    await letGo()
  })

  test('ends nobody’s term, where they said so before that and pressed the button after', async () => {
    const { page, letGo } = await lastStep()
    await letGo()
    await expect(main(page).getByRole('radio', { name: `As well as ${hal.name}` })).toBeChecked()
    await expect(main(page).getByRole('radio', { name: `In place of ${hal.name}` })).not.toBeChecked()
    await expect(main(page).getByLabel('Term Ends')).toHaveValue('2099-02-28')
    await give(page)
  })
})
