import { randomUUID } from 'node:crypto'
import { expect, test, type Browser, type Page } from '@playwright/test'
import { giveEmail, giveRoles, inEnglish, introduce, MOCK, skipPasskey, verifyEmail } from './fixtures'

/**
 * Who holds which position, on a site whose organization has no documents:
 * written down by hand, until a meeting says it. One site, and one story: each
 * step is from where the last left it. The rules of it are in
 * `test/positions.test.ts` and `test/position-keeping.test.ts`.
 */

const SITE = 'http://localhost:3113'
const KEY = 'the-key-to-elm-street-garden'

test.use({ baseURL: SITE })
test.describe.configure({ mode: 'serial' })

const main = (page: Page) => page.getByRole('main')
/** What the page says of what somebody just did. */
const said = (page: Page, words: string) => expect(main(page).getByText(words, { exact: false }).first()).toBeVisible()
/** That one of the days in the last step is what was wrong: marked, with why, and where they are. */
const wrong = async (page: Page, name: string, words: string) => {
  const [field, others] = [main(page).getByLabel(name), main(page).locator('input[type="date"]').and(page.locator('[aria-invalid="true"]'))]
  await expect(field).toBeFocused()
  await expect(field).toHaveAttribute('aria-invalid', 'true')
  await expect(field).toHaveAccessibleDescription(new RegExp(words))
  await expect(others).toHaveCount(1)
}
const part = (page: Page, name: string) => main(page).locator('section').filter({ has: page.getByRole('heading', { level: 2, name, exact: true }) })
/** The row of a list that is about somebody or something. */
const row = (page: Page, name: string) => main(page).getByRole('listitem').filter({ has: page.getByRole('heading', { level: 3, name: new RegExp(`^${name}( You)?$`) }) })

const accountOf = async (page: Page): Promise<string> => (await (await page.request.get('/api/v1alpha1/sessions/current')).json()).status.account.name

/** Somebody new on the site, with an address that is theirs: whoever opens it, with its key, or a member who was invited. */
const comeIn = async (browser: Browser, name: string, email: string, key?: string) => {
  const page = await (await browser.newContext()).newPage()
  await inEnglish(page)
  // Whoever is not signed in is there at once, with no page between.
  await page.goto('/positions')
  await expect(page.getByRole('heading', { name: /^Sign in to / })).toBeVisible()
  if (key) await page.getByLabel('Set-Up Key').fill(key)
  await giveEmail(page, email)
  await skipPasskey(page)
  await introduce(page, name)
  // Back to the page they came for.
  await expect(page).toHaveURL(`${SITE}/positions`)
  // Nobody may before their address is verified, whoever they are: that is what it says, and how to.
  await said(page, 'Your email address has to be verified before you can see or change who holds a position.')
  await said(page, `Open the link we sent to ${email}.`)
  await expect(main(page).getByRole('button', { name: 'Send the Link Again' })).toBeVisible()
  await expect(page.getByText('Positions are written down by somebody else')).toHaveCount(0)
  await verifyEmail(page, page.request, email)
  return page
}

let [ada, bea]: Page[] = []
test.afterAll(async () => {
  for (const page of [ada, bea]) await page?.context().close()
})

test('whoever set the organization up writes down the first, until somebody may who has a position', async ({ browser, request }) => {
  ada = await comeIn(browser, 'Ada Opener', 'ada@elm.example', KEY)
  await giveRoles(ada, [], 'organizer')
  // As everybody is invited, what the service that keeps the membership knew of positions is handed over.
  const handed = { email: 'cora@elm.example', position: { id: 'compost-lead', title: 'Compost Lead' } }
  expect((await request.post(`${MOCK}/hand-over`, { data: { to: SITE, positions: [handed] } })).status()).toBe(201)
  expect((await request.post(`${MOCK}/invite`, { data: { to: SITE, email: 'bea@elm.example', url: `${MOCK}/members` } })).status()).toBe(201)
  bea = await comeIn(browser, 'Bea Ortiz', 'bea@elm.example')
  await giveRoles(bea, [])
  await bea.goto('/positions')
  await expect(bea.getByRole('heading', { name: 'Positions are written down by somebody else' })).toBeVisible()
  await expect(bea.getByRole('link', { name: 'Positions', exact: true })).toHaveCount(0)

  await ada.goto('/account')
  await ada.getByRole('link', { name: 'Positions', exact: true }).click()
  await said(ada, 'You keep this list by hand. Once an election is held in Meetings, elected positions change only there.')
  await expect(row(ada, 'President')).toContainText('Nobody holds this position.')
  await row(ada, 'President').getByRole('link', { name: 'Give This Position President' }).click()
  await expect(ada).toHaveURL(`${SITE}/positions/president#give`)
  const give = part(ada, 'Give this position')
  await give.getByLabel('Member').fill('nobody by this name')
  await give.getByRole('button', { name: 'Find Members' }).click()
  await said(ada, 'Nobody found by that name.')
  await give.getByLabel('Member').fill('ortiz')
  await give.getByRole('button', { name: 'Find Members' }).click()
  await give.getByRole('button', { name: 'Choose Bea Ortiz' }).click()
  await said(ada, 'President: Bea Ortiz')
  // From a day to come at first: it goes on being Ada's until then, and says so on both pages.
  await give.getByLabel('First Day').fill('2098-01-01')
  await give.getByRole('button', { name: 'Give Position' }).click()
  await said(ada, 'They have the position from their first day on.')
  const until = 'You can still change positions until January 1, 2098, when Bea Ortiz begins.'
  await said(ada, until)
  await ada.goto('/positions')
  await said(ada, until)
  await expect(row(ada, 'President')).toContainText('Bea Ortiz, from Jan 1, 2098 on')
  await bea.goto('/positions')
  await expect(bea.getByRole('heading', { name: 'Positions are written down by somebody else' })).toBeVisible()
  // Taken back before it begins, in words for that.
  await ada.goto('/positions/president')
  await row(ada, 'Bea Ortiz').getByRole('link', { name: 'Take It Back… Bea Ortiz' }).click()
  await expect(ada.getByRole('heading', { level: 1, name: 'Take President back from Bea Ortiz?' })).toBeVisible()
  await said(ada, 'They were to have it from January 1, 2098 on, and never will.')
  await main(ada).getByRole('button', { name: 'Take It Back' }).click()
  await said(ada, 'It is taken back. They will not begin.')
  await expect(main(ada).getByText('You can still change positions until')).toHaveCount(0)
  await expect(part(ada, 'History').getByRole('listitem').first()).toContainText('Bea Ortiz never began')

  await give.getByLabel('Member').fill('ortiz')
  await give.getByRole('button', { name: 'Find Members' }).click()
  await give.getByRole('button', { name: 'Choose Bea Ortiz' }).click()
  await give.getByLabel('First Day').fill('2025-03-01')
  // Not what they meant, and it says so with all that they typed still there.
  await give.getByLabel('Term Ends').fill('2025-02-01')
  await give.getByRole('button', { name: 'Give Position' }).click()
  await said(ada, 'The day the term ends is before the first day.')
  await wrong(ada, 'Term Ends', 'The day the term ends is before the first day.')
  await expect(give.getByLabel('First Day')).toHaveValue('2025-03-01')
  await give.getByLabel('Term Ends').fill('2099-02-28')
  await give.getByRole('button', { name: 'Give Position' }).click()
  // It is done, and with it their own part in this.
  await said(ada, 'They have the position.')
  await expect(ada.getByRole('heading', { name: 'Positions are written down by somebody else' })).toBeVisible()
})

test('without JavaScript, a member is given a position, and it ends, and all of it is on record', async ({ browser }) => {
  // Whoever gives one is a member themselves, and whoever gets one too.
  await giveRoles(ada, [])
  const context = await browser.newContext({ javaScriptEnabled: false, baseURL: SITE, storageState: await bea.context().storageState() })
  const page = await context.newPage()
  await page.goto('/positions')
  await expect(row(page, 'President')).toContainText('Bea Ortiz, since Mar 1, 2025, until Feb 28, 2099')

  // One that nobody has a name for here yet.
  await main(page).getByLabel('What It Is Called').fill('Tool Shed Keeper')
  await main(page).getByRole('button', { name: 'Continue' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Tool Shed Keeper' })).toBeVisible()
  await main(page).getByLabel('Member').fill('Ada')
  await main(page).getByRole('button', { name: 'Find Members' }).click()
  await main(page).getByRole('button', { name: 'Choose Ada Opener' }).click()
  await main(page).getByLabel('First Day').fill('2025-03-01')
  await main(page).getByLabel('Term Ends').fill('2025-02-01')
  await main(page).getByRole('button', { name: 'Give Position' }).click()
  await wrong(page, 'Term Ends', 'The day the term ends is before the first day.')
  await main(page).getByLabel('Term Ends').fill('')
  await main(page).getByRole('button', { name: 'Give Position' }).click()
  await said(page, 'They have the position.')
  await expect(row(page, 'Ada Opener').first()).toBeVisible()

  await page.goto('/positions')
  await expect(part(page, 'Other positions')).toContainText('Tool Shed Keeper')
  await expect(row(page, 'Compost Lead')).toContainText('1 person has yet to sign up')
  await row(page, 'Tool Shed Keeper').getByRole('link', { name: 'Change Tool Shed Keeper' }).click()
  await expect(page).toHaveURL(`${SITE}/positions/tool-shed-keeper`)

  // A question first, which they may leave.
  await row(page, 'Ada Opener').getByRole('link', { name: 'End… Ada Opener' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Is Ada Opener no longer Tool Shed Keeper?' })).toBeVisible()
  await main(page).getByRole('link', { name: 'Go Back Without Ending It' }).click()
  await row(page, 'Ada Opener').getByRole('link', { name: 'End… Ada Opener' }).click()
  await main(page).getByRole('button', { name: 'They Resigned' }).click()
  await said(page, 'It ended, and is on record.')
  await expect(part(page, 'Who holds it')).toContainText('Nobody holds this position.')
  const history = part(page, 'History').getByRole('listitem')
  await expect(history).toHaveCount(2)
  await expect(history.first()).toContainText('Ada Opener resigned')
  await expect(history.first()).toContainText('Written down by Bea Ortiz')
  await expect(history.last()).toContainText('Ada Opener was given it')

  // Nobody signed up with that address, and nobody is to have it by that any more.
  await page.goto('/positions/compost-lead')
  await row(page, 'cora@elm.example').getByRole('link', { name: 'Take It Back… cora@elm.example' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Take Compost Lead back from cora@elm.example?' })).toBeVisible()
  await main(page).getByRole('button', { name: 'Take It Back' }).click()
  await said(page, 'It is taken back.')
  await expect(part(page, 'Who holds it')).toContainText('Nobody holds this position.')

  // What lets the last one who may write it down stays theirs, until somebody else may.
  await page.goto('/positions/president')
  await row(page, 'Bea Ortiz').getByRole('link', { name: 'End… Bea Ortiz' }).click()
  await said(page, 'This is a position of your own.')
  await main(page).getByRole('button', { name: 'Their Term Is Over' }).click()
  await said(page, 'Nobody could write down who holds which position after that.')
  await expect(row(page, 'Bea Ortiz')).toBeVisible()
  await context.close()
})

test('one that is written another way is the same one, and one that is too long is none', async () => {
  await bea.goto('/positions')
  await main(bea).getByLabel('What It Is Called').fill('tóol shed KEEPER')
  await main(bea).getByRole('button', { name: 'Continue' }).click()
  await expect(bea).toHaveURL(`${SITE}/positions/tool-shed-keeper`)
  await expect(bea.getByRole('heading', { level: 1, name: 'Tool Shed Keeper' })).toBeVisible()
  await bea.goto(`/positions/${'x'.repeat(101)}`)
  await said(bea, 'What it is called is too long. It can have 100 letters.')
})

test('whoever is not signed in comes back to the page of a position, whatever is in its name', async ({ request }) => {
  for (const title of ["Director's Aide", 'Chair (acting)', 'St. John Lead']) {
    const at = `/positions/${encodeURIComponent(title)}`
    const { location } = (await request.get(at, { maxRedirects: 0 })).headers()
    expect(new URL(location, SITE).searchParams.get('page'), title).toBe(at)
  }
})

test('a position is handed over in one step, also by the last one who may, with JavaScript and without', async ({ browser }) => {
  const scriptless = async (of: Page) => (await browser.newContext({ javaScriptEnabled: false, baseURL: SITE, storageState: await of.context().storageState() })).newPage()
  /** To the last step, for somebody who is found by this name. */
  const choose = async (page: Page, name: string) => {
    await main(page).getByLabel('Member').fill(name)
    await main(page).getByRole('button', { name: 'Find Members' }).click()
    await main(page).getByRole('button', { name: `Choose ${name}` }).click()
    await said(page, `President: ${name}`)
  }
  const [hers, his] = [await scriptless(bea), await scriptless(ada)]
  await hers.goto('/positions/president')
  await choose(hers, 'Ada Opener')
  const place = main(hers).getByRole('group', { name: 'Who Holds It Now' })
  // The browser's own, as nothing else can follow a press without a script.
  await expect(place.locator('input').nth(0)).toBeChecked()
  await expect(place).toContainText('In place of Bea Ortiz, whose term is over')
  await place.getByText('As well as Bea Ortiz').click()
  await expect(place.locator('input').nth(1)).toBeChecked()
  await place.getByText('In place of Bea Ortiz').click()
  // What was said of the last thing done here is said no more.
  await expect(main(hers).getByText('Nobody could write down')).toHaveCount(0)
  await main(hers).getByLabel('First Day').fill('2024-01-01')
  await main(hers).getByRole('button', { name: 'Give Position' }).click()
  await wrong(hers, 'First Day', 'The first day is before that of whoever has the position until then.')
  await main(hers).getByLabel('First Day').fill('')
  await main(hers).getByRole('button', { name: 'Give Position' }).click()
  await said(hers, 'It is handed over, and both terms are on record.')
  await expect(hers.getByRole('heading', { name: 'Positions are written down by somebody else' })).toBeVisible()

  await his.goto('/positions/president')
  await expect(part(his, 'Who holds it').getByRole('listitem')).toHaveCount(1)
  const history = part(his, 'History').getByRole('listitem')
  await expect(history.nth(0)).toContainText('Ada Opener was given it')
  await expect(history.nth(1)).toContainText('The term of Bea Ortiz ended')
  expect(await history.nth(0).locator('time').getAttribute('datetime')).toBe(await history.nth(1).locator('time').getAttribute('datetime'))

  // And back again, as Bea is who goes on here: as well at first, which leaves both, and then in his place.
  await ada.goto('/positions/president')
  await choose(ada, 'Bea Ortiz')
  await expect(main(ada).getByRole('radio', { name: 'In place of Ada Opener, whose term is over' })).toBeChecked()
  await main(ada).getByRole('radio', { name: 'As well as Ada Opener' }).check()
  await main(ada).getByRole('button', { name: 'Give Position' }).click()
  await said(ada, 'They have the position.')
  await expect(part(ada, 'Who holds it').getByRole('listitem')).toHaveCount(2)
  await row(ada, 'Ada Opener').getByRole('link', { name: 'End… Ada Opener' }).click()
  await main(ada).getByRole('button', { name: 'Their Term Is Over' }).click()
  await said(ada, 'It ended, and is on record.')
  for (const page of [hers, his]) await page.context().close()
})

test('two people change one position at once, and the second is told', async () => {
  const other = await bea.context().newPage()
  for (const page of [bea, other]) await page.goto('/positions/treasurer')
  const choose = async (page: Page) => {
    await main(page).getByLabel('Member').fill('Ada')
    await main(page).getByRole('button', { name: 'Find Members' }).click()
    await main(page).getByRole('button', { name: 'Choose Ada Opener' }).click()
    await expect(main(page).getByRole('button', { name: 'Give Position' })).toBeVisible()
  }
  await choose(bea)
  await choose(other)
  await main(bea).getByRole('button', { name: 'Give Position' }).click()
  await said(bea, 'They have the position.')
  await main(other).getByRole('button', { name: 'Give Position' }).click()
  await said(other, 'Somebody else changed this while you had it open.')
  await expect(part(other, 'Who holds it').getByRole('listitem')).toHaveCount(1)
  await other.close()
})

test('once a meeting has said who was elected, that changes at a meeting alone', async ({ request }) => {
  // Bea is to have it from a day to come, by hand.
  await bea.goto('/positions/secretary')
  await main(bea).getByLabel('Member').fill('Bea')
  await main(bea).getByRole('button', { name: 'Find Members' }).click()
  await main(bea).getByRole('button', { name: 'Choose Bea Ortiz' }).click()
  await main(bea).getByLabel('First Day').fill('2098-01-01')
  await main(bea).getByRole('button', { name: 'Give Position' }).click()
  await said(bea, 'They have the position from their first day on.')
  // A form that is still open from before.
  await bea.goto('/positions/secretary')
  await main(bea).getByLabel('Member').fill('Ada')
  await main(bea).getByRole('button', { name: 'Find Members' }).click()
  await main(bea).getByRole('button', { name: 'Choose Ada Opener' }).click()
  await expect(main(bea).getByRole('button', { name: 'Give Position' })).toBeVisible()

  const elect = async (position: { id: string; title: string }) => {
    const elected = await request.post(`${MOCK}/elect`, {
      data: {
        to: SITE,
        uid: randomUUID(),
        revision: 1,
        position,
        meeting: { body: 'membership', name: 'Annual Meeting', heldOn: '2026-10-12', url: `${MOCK}/meetings/kwfqzvrt/minutes` },
        takesOffice: [{ account: await accountOf(ada), from: '2026-10-12', until: '2099-10-11', how: 'Elected' }],
        leavesOffice: [],
      },
    })
    expect(elected.status(), JSON.stringify(await elected.json())).toBe(201)
  }
  await elect({ id: 'secretary', title: 'Secretary' })

  await main(bea).getByRole('button', { name: 'Give Position' }).click()
  await said(bea, 'This is an elected position, so it changes at a meeting.')
  await expect(part(bea, 'Give this position')).toHaveCount(0)
  await expect(row(bea, 'Ada Opener').getByRole('link', { name: 'Read the Minutes' })).toHaveAttribute('href', `${MOCK}/meetings/kwfqzvrt/minutes`)
  await expect(row(bea, 'Ada Opener').getByRole('link', { name: /^End/ })).toHaveCount(0)
  // What a meeting can't see goes on here until it begins, and it says that one elected somebody as well.
  await expect(row(bea, 'Bea Ortiz')).toContainText('Somebody was elected to it as well: Annual Meeting, October 12, 2026.')
  await row(bea, 'Bea Ortiz').getByRole('link', { name: 'Take It Back… Bea Ortiz' }).click()
  await said(bea, 'This is a position of your own.')
  await main(bea).getByRole('button', { name: 'Take It Back' }).click()
  await said(bea, 'It is taken back. They will not begin.')
  await expect(part(bea, 'Who holds it').getByRole('listitem')).toHaveCount(1)
  await bea.goto('/positions')
  await said(bea, 'Elected positions change at a meeting.')
  // What nobody is elected to goes on here.
  await bea.goto('/positions/tool-shed-keeper')
  await expect(part(bea, 'Give this position')).toBeVisible()
  // Two committees have a chair each: by that name alone it is neither, and no third one.
  for (const committee of ['garden', 'tools']) await elect({ id: `${committee}-committee-chair`, title: 'Chair' })
  await bea.goto('/positions/The%20Chair')
  await said(bea, 'More than one position is called that. Choose it from the list of positions.')
  await expect(main(bea)).not.toContainText('There is no such position.')
  await main(bea).getByRole('link', { name: 'All Positions' }).click()
  await expect(bea).toHaveURL(`${SITE}/positions`)
  await main(bea).getByRole('link', { name: 'See Chair tools-committee-chair' }).click()
  await expect(bea).toHaveURL(`${SITE}/positions/tools-committee-chair`)

  await ada.goto('/account')
  const mine = main(ada).locator('#positions').getByRole('listitem')
  await expect(mine.filter({ hasText: 'Secretary' })).toContainText('Since October 12, 2026, until October 11, 2099.Decided at Annual Meeting, October 12, 2026.')
  await expect(mine.filter({ hasText: 'Secretary' })).toContainText('It changes at a meeting.')
})

test('whoever verifies their address in another tab is told at once whether they may', async ({ browser }) => {
  const page = await (await browser.newContext()).newPage()
  await inEnglish(page)
  const email = 'dov@elm.example'
  expect((await page.request.post(`${MOCK}/invite`, { data: { to: SITE, email, url: `${MOCK}/members` } })).status()).toBe(201)
  await page.goto('/positions')
  await giveEmail(page, email)
  await skipPasskey(page)
  await introduce(page, 'Dov Levi')
  await said(page, `Open the link we sent to ${email}.`)
  const other = await page.context().newPage()
  await verifyEmail(other, other.request, email)
  await other.close()
  await page.bringToFront()
  await page.evaluate(() => window.dispatchEvent(new Event('focus')))
  await expect(page.getByRole('heading', { name: 'Positions are written down by somebody else' })).toBeVisible()
  await expect(page.getByText('Open the link we sent to', { exact: false })).toHaveCount(0)
  await page.context().close()
})
