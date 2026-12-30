import { randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { expect, test as base, type Browser, type BrowserContextOptions, type Download, type Page } from '@playwright/test'
import type { NameTagBatch } from '@fairgarden/id/lib/api/schemas'
import { groundOf } from '@fairgarden/id/lib/tag/colors'
import { giveCode, giveEmail, giveRoles, inEnglish, mockClaims, signUp, skipPasskey, startJoining, uniqueEmail, verifyEmail } from './fixtures'
import { cardsIn, codeIn, colorIn, inkIn, isAll, linesOn, pagesOf, pictureOf, TRAYS, wordsOf, type Box, type Printed } from './printed'

/**
 * Making name tags: for whom and by whom, what is on them, and that each
 * comes out where its card is, to a fraction of a millimeter, whichever way it
 * is printed. What is measured is the files and pages that a printer gets.
 * The names here are nobody else's in the run: a username is for good.
 */

// A browser of their own for everybody, and none of them left open for the tests after this.
const test = base.extend<{ closing: void }>({
  closing: [
    async ({ browser }, use) => {
      await use()
      await Promise.all(browser.contexts().map((context) => context.close()))
    },
    { auto: true },
  ],
})

/** Where the members service of these tests has a page for each. */
const MEMBERS = 'http://localhost:3111/members'
/** An eighth of an inch: nothing that is read is nearer to the edge of a card. */
const MARGIN = 25.4 / 8
/** What a page is read to: two of its dots. */
const CLOSE = 0.17

/** Some letters that nobody has had: “Maya Qwkz” is one person’s. */
const letters = (of = 'bcdfghjklmnpqrstvwxz') => Array.from({ length: 5 }, () => of[Math.floor(Math.random() * of.length)]).join('')
/** Those that a browser made a little too narrow on paper, at the size that a short name has on a tag. With several in a name that adds up. */
const NARROWED = 'ghnptx'
/** How far apart the same may be in the PDF and from the browser: a dot or two of either. */
const APART = 0.3
/** How far a color goes over the edge of a card: a sixteenth of an inch. */
const BLEED = 25.4 / 16
/** As the documents of these tests have it, in examples/privacy: the treasurer's, and the Garden Committee's. */
const [ORANGE, GREEN] = [groundOf('Orange')!, groundOf('Green')!]
const usernameOf = (name: string) => name.toLowerCase().replaceAll(' ', '-')

/** Somebody who goes by a name, has started to join with an address that is theirs, and has the username that comes of both. */
const somebody = async (browser: Browser, name: string, { roles = [], status }: { roles?: string[]; status?: string } = {}) => {
  const page = await (await browser.newContext()).newPage()
  const email = uniqueEmail('tagged')
  await signUp(page, { email, name: `Legal ${letters()}`, preferredName: name })
  await page.getByRole('button', { name: 'Allow' }).click()
  await mockClaims(page)
  await startJoining(page)
  await verifyEmail(page, page.request, email)
  await giveRoles(page, roles, status)
  return { page, email, name, username: usernameOf(name) }
}
type Somebody = Awaited<ReturnType<typeof somebody>>
const officer = (browser: Browser, name = `Olu ${letters()}`) => somebody(browser, name, { roles: ['officers'] })

const api = async (page: Page, method: 'get' | 'post' | 'patch', path: string, data?: unknown) => {
  const answer = await page.request[method](`/api/v1alpha1/${path}`, data === undefined ? {} : { data, headers: { 'content-type': method === 'patch' ? 'application/merge-patch+json' : 'application/json' } })
  return { code: answer.status(), body: await answer.json().catch(() => null) }
}
/** Tags that were made, without the page to make them. */
const made = async (page: Page, whose: readonly Somebody[], on: NameTagBatch['spec']['on'] = { kind: 'Tray', tray: 'canon-mp' }): Promise<string> => {
  const name = randomUUID()
  const { code, body } = await api(page, 'post', 'nametagbatches', { metadata: { name }, spec: { on, memberSince: true, people: whose.map(({ username, name: person }) => ({ username, person })) } })
  expect(code, JSON.stringify(body)).toBe(201)
  return name
}

/** Whatever can be used on it can be: the browser has taken over what the server wrote. */
const takenOver = (page: Page) => page.waitForFunction(() => [...document.querySelectorAll('main, main :is(a, button, input)')].every((one) => Object.keys(one).some((key) => key.startsWith('__react'))))
const loaded = async (page: Page) => {
  await expect(page.locator('main [aria-busy=true]')).toHaveCount(0)
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
}
const main = (page: Page) => page.getByRole('main')
const sidebar = (page: Page) => page.getByRole('navigation', { name: 'Your account' })
const says = (page: Page, text: string | RegExp) => expect(page.getByRole('region', { name: 'Notifications' }).getByText(text).first()).toBeVisible()
/** Look for people by part of their name, and pick each. */
const pick = async (page: Page, part: string, whose: readonly Somebody[]) => {
  await page.getByLabel('Part of Their Name').fill(part)
  await page.getByRole('button', { name: 'Find People' }).click()
  for (const { name } of whose) await page.getByRole('checkbox', { name, exact: true }).check()
}
/** What tags are for, all of it: whatever isn't said is as the last ones had it, and those may be another test's. */
const choose = async (page: Page, on: 'Cards, in a printer’s tray' | 'Cards, some other way', { tray, since = true }: { tray?: string; since?: boolean } = {}) => {
  await page.getByRole('radio', { name: on }).check()
  if (tray) {
    await page.getByRole('combobox', { name: 'Tray' }).click()
    await page.getByRole('option', { name: tray }).click()
    await expect(page.getByRole('combobox', { name: 'Tray' })).toContainText(tray)
  }
  await page.getByRole('checkbox', { name: 'Say since when they are a member' }).setChecked(since)
}
const make = async (page: Page) => {
  await page.getByRole('button', { name: 'Make Name Tags' }).click()
  await expect(page.getByRole('heading', { name: 'The tags' })).toBeVisible()
}
/** The file that a button has made: the `last` of its name, where there are several. */
const downloaded = async (page: Page, button: string, which?: 'last'): Promise<{ bytes: Buffer; called: string }> => {
  const waiting = page.waitForEvent('download')
  const all = page.getByRole('button', { name: button, exact: true })
  await (which ? all.last() : all).click()
  const download: Download = await waiting
  return { bytes: readFileSync(await download.path()), called: download.suggestedFilename() }
}

/** All that is on a page is on its cards, and on each a good way from its edge. How far that is, on the side where it is least. */
const withinCards = (page: Printed, cards: readonly Box[], used: number, say: string) => {
  const all = inkIn(page)!
  cards.forEach((card, at) => {
    const ink = inkIn(page, card)
    if (at >= used) return expect(ink, `${say}: nobody's place ${at}`).toBeUndefined()
    expect(ink, `${say}: place ${at}`).toBeDefined()
    const least = Math.min(ink!.left - card.left, ink!.top - card.top, card.left + card.width - ink!.right, card.top + card.height - ink!.bottom)
    expect(least, `${say}: place ${at}`).toBeGreaterThan(MARGIN - CLOSE)
  })
  // Nor is anything between them.
  const inks = cards.slice(0, used).map((card) => inkIn(page, card)!)
  expect(all).toEqual({ left: Math.min(...inks.map(({ left }) => left)), top: Math.min(...inks.map(({ top }) => top)), right: Math.max(...inks.map(({ right }) => right)), bottom: Math.max(...inks.map(({ bottom }) => bottom)) })
}

test.describe('name tags', () => {
  test('go on cards in a tray: fronts, then their backs each in the place of its front, then the next, from a PDF and from the browser alike', async ({ browser }) => {
    test.setTimeout(180_000)
    const last = letters(NARROWED)
    const olu = await officer(browser, `Olu ${last}`)
    // Names as short and as long as they come, so that no front is like another.
    const [bo, maya, wolf] = [await somebody(browser, `Bo ${last}`), await somebody(browser, `Maya ${last}`), await somebody(browser, `Wolfgang Featherstonehaugh ${last}`)]
    const { page } = olu
    await page.goto('/')
    await sidebar(page).getByRole('link', { name: 'Name tags' }).click()
    await expect(page).toHaveURL('/tags')
    // Picked one after the other, and still picked while others are looked for.
    await pick(page, `Wolfgang Featherstonehaugh ${last}`, [wolf])
    await expect(page.getByText('1 person found')).toBeVisible()
    await pick(page, last.toUpperCase(), [bo, maya])
    await expect(page.getByText('4 people found')).toBeVisible()
    await expect(main(page)).toContainText(`3 picked: ${wolf.name}, ${bo.name}, ${maya.name}`)
    await expect(page.getByRole('checkbox', { name: wolf.name })).toBeChecked()
    await choose(page, 'Cards, in a printer’s tray', { tray: 'Canon MP' })
    await make(page)
    await expect(page.getByRole('img', { name: `Front of ${maya.name}` })).toBeVisible()
    // Whose are on which pages, and then which page is printed when, as a printer has to be told.
    await expect(main(page)).toContainText(/Whose cards are on which pages\s*Pages 1 and 2\s*Wolfgang/)
    await expect(main(page)).toContainText(`Pages 3 and 4 ${maya.name}`)
    await expect(main(page)).toContainText(
      /Pages 3 and 4[^]*choose these[^]*Pages\s*One at a time[^]*Print only page 1\.[^]*Let the ink dry before you touch it\.[^]*Turn each card over in its own place\.[^]*Print only page 2 the same way[^]*Do the same with the next cards: pages 3 and 4\./
    )

    const { bytes, called } = await downloaded(page, 'Download PDF')
    expect(called).toBe('name-tags-canon-mp.pdf')
    const { paper, cards } = cardsIn('canon-mp')
    const pages = await pagesOf(bytes)
    expect(pages).toHaveLength(4)
    const turns = [[wolf, bo], [maya]]
    const turnOf = (page: number) => turns[Math.floor(page / 2)]
    pages.forEach((one, at) => {
      expect(Math.abs(one.width - paper.width)).toBeLessThan(0.01)
      expect(Math.abs(one.height - paper.height)).toBeLessThan(0.01)
      withinCards(one, cards, turnOf(at).length, `page ${at + 1}`)
    })
    turns.forEach((those, turn) => those.forEach(({ username }, place) => expect(codeIn(pages[2 * turn + 1], cards[place])).toBe(`${MEMBERS}/${username}`)))

    // The page for a browser to print from has the same in the same places.
    const address = page.url()
    await page.goto(`${address}/print`)
    await expect(page.getByRole('button', { name: 'Print', exact: true })).toBeVisible()
    await expect(main(page)).toContainText('choose 100%, no margins, and paper of 120 mm by 120 mm.')
    const byBrowser = await page.pdf({ preferCSSPageSize: true, printBackground: false })
    const others = await pagesOf(byBrowser)
    expect(others).toHaveLength(4)
    others.forEach((one, at) => {
      expect(Math.abs(one.width - paper.width), 'as wide as the paper').toBeLessThan(0.4)
      expect(Math.abs(one.height - paper.height), 'as tall as the paper').toBeLessThan(0.4)
      withinCards(one, cards, turnOf(at).length, `printed page ${at + 1}`)
      turnOf(at).forEach((_, place) => {
        const [here, there] = [inkIn(one, cards[place])!, inkIn(pages[at], cards[place])!]
        for (const side of ['left', 'top', 'right', 'bottom'] as const) expect(Math.abs(here[side] - there[side]), `page ${at + 1}, place ${place}, ${side}`).toBeLessThan(APART)
      })
    })
    // In words there, so that it is seen whose front is where; and nothing else of the site is on the paper.
    const words = await wordsOf(byBrowser)
    turns.forEach((those, turn) => {
      those.forEach(({ name }, place) => {
        const { left, top, width, height } = cards[place]
        const there = words[2 * turn].filter((one) => one.left >= left && one.left < left + width && one.top >= top && one.top < top + height).map(({ text }) => text.replaceAll('\u00A0', ' '))
        expect(there.join(' ')).toBe(`Test Garden ${name} Member since March 2019`)
      })
    })
    expect(words.flat().map(({ text }) => text).join(' ')).not.toMatch(/Legal|Print|Name tags/)

    // They are made: here, on the page to make more, and on their own account, which says that and when.
    await page.goto('/tags')
    await expect(main(page).getByRole('link', { name: `${wolf.name}, ${bo.name}, ${maya.name}` })).toHaveAttribute('href', new URL(address).pathname)
    await expect(page.getByRole('button', { name: 'Clear All' })).toHaveCount(0)
    await maya.page.goto('/account')
    await expect(maya.page.getByRole('group', { name: 'Username' })).toContainText('A name tag was made for you on')
    await olu.page.goto('/account')
    await loaded(olu.page)
    await expect(main(olu.page)).not.toContainText('A name tag was made for you')
  })

  test('are printed without JavaScript too, on cards and on paper', async ({ browser }) => {
    test.setTimeout(120_000)
    const last = letters()
    const olu = await officer(browser)
    const [bo, maya, zoe] = [await somebody(browser, `Bo ${last}`), await somebody(browser, `Maya ${last}`), await somebody(browser, `Zoe ${last}`)]
    const batches = { tray: await made(olu.page, [bo, maya, zoe], { kind: 'Tray', tray: 'canon-g' }), sheets: await made(olu.page, [bo, maya, zoe], { kind: 'Sheets', size: 'Card' }), fold: await made(olu.page, [bo, maya, zoe], { kind: 'Fold', size: 'Card' }) }
    const options: BrowserContextOptions = { storageState: await olu.page.context().storageState(), javaScriptEnabled: false }
    const page = await (await browser.newContext(options)).newPage()
    await page.goto(`/tags/${batches.tray}`)
    // What is in there is on the page, but nothing that is found by its words or by what it is.
    expect(await main(page).innerText()).toContain('Without JavaScript, there is a page to print. Open Page to Print')
    await page.locator('noscript a').click()
    await expect(page).toHaveURL(`/tags/${batches.tray}/print`)
    await expect(page.getByText('To print this page, choose “Print” in your browser’s menu.')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Print', exact: true })).toHaveCount(0)
    // Which of its pages is printed when is said here as well.
    await expect(main(page)).toContainText(/Pages 1 and 2\s*Bo[^]*Print only page 1\.[^]*Print only page 2 the same way[^]*pages 3 and 4\./)
    // Cards on their side, in a tray for a paper of its own.
    const { paper, cards } = cardsIn('canon-g')
    const inTray = await pagesOf(await page.pdf({ preferCSSPageSize: true }))
    expect(inTray).toHaveLength(4)
    expect(Math.abs(inTray[0].width - paper.width)).toBeLessThan(0.4)
    expect(Math.abs(inTray[0].height - paper.height)).toBeLessThan(0.4)
    inTray.forEach((one, at) => withinCards(one, cards, [2, 1][Math.floor(at / 2)], `page ${at + 1}`))
    expect([codeIn(inTray[1], cards[0]), codeIn(inTray[1], cards[1]), codeIn(inTray[3], cards[0])]).toEqual([bo, maya, zoe].map(({ username }) => `${MEMBERS}/${username}`))

    for (const format of ['Letter', 'A4'] as const) {
      // Printed on both sides and turned on its long edge, each back is behind its front: the lines to cut by are on the fronts alone.
      await page.goto(`/tags/${batches.sheets}/print`)
      const sheets = await pagesOf(await page.pdf({ format, preferCSSPageSize: true }))
      expect(sheets).toHaveLength(2)
      const [front, back] = sheets
      const lines = inkIn(front)!
      const [wide, high] = [3.375 * 25.4, 2.125 * 25.4]
      expect(Math.abs(lines.right - lines.left - 2 * wide)).toBeLessThan(0.7)
      expect(Math.abs(lines.bottom - lines.top - 2 * high)).toBeLessThan(0.7)
      const [left, top] = [(lines.left + lines.right) / 2 - wide, (lines.top + lines.bottom) / 2 - high]
      for (const [place, { username }] of [bo, maya, zoe].entries()) {
        const front_ = { left: left + (place % 2) * wide, top: top + Math.floor(place / 2) * high, width: wide, height: high }
        const behind = { ...front_, left: back.width - front_.left - wide }
        expect(codeIn(back, behind), `${format}, ${place}`).toBe(`${MEMBERS}/${username}`)
        const code = inkIn(back, behind)!
        expect(Math.min(code.left - behind.left, behind.left + wide - code.right, code.top - behind.top, behind.top + high - code.bottom)).toBeGreaterThan(MARGIN - 0.5)
      }
      // To fold: both sides next to each other, all of them on one page.
      await page.goto(`/tags/${batches.fold}/print`)
      const fold = await pagesOf(await page.pdf({ format, preferCSSPageSize: true }))
      expect(fold).toHaveLength(1)
      const cut = inkIn(fold[0])!
      expect(Math.abs(cut.right - cut.left - 2 * wide)).toBeLessThan(0.7)
      expect(codeIn(fold[0], { left: cut.left + wide, top: cut.top, width: wide, height: high })).toBe(`${MEMBERS}/${bo.username}`)
    }
  })

  test('are pictures for whoever prints in some other way: one by one, or all in one file', async ({ browser }) => {
    test.setTimeout(120_000)
    const olu = await officer(browser)
    const maya = await somebody(browser, `Maya ${letters()}`)
    const { page } = olu
    await page.goto('/tags')
    await pick(page, maya.name, [maya])
    await choose(page, 'Cards, some other way', { since: false })
    await make(page)
    await expect(main(page)).toContainText('Each picture is 3.375 by 2.125 inches (85.7 by 54 mm) with 600 dots to the inch')
    const front = await downloaded(page, `Download Front of ${maya.name}`)
    const back = await downloaded(page, `Download Back of ${maya.name}`)
    expect([front.called, back.called]).toEqual([`${maya.username}-Front.png`, `${maya.username}-Back.png`])
    for (const { bytes } of [front, back]) {
      const picture = pictureOf(bytes)
      expect([picture.across, picture.high, Math.round(picture.perInch)]).toEqual([2025, 1275, 600])
      withinCards(picture, [{ left: 0, top: 0, width: picture.width, height: picture.height }], 1, 'a picture')
    }
    const { width, height, ...rest } = pictureOf(back.bytes)
    expect(codeIn({ width, height, ...rest }, { left: 0, top: 0, width, height })).toBe(`${MEMBERS}/${maya.username}`)
    const all = await downloaded(page, 'Download All')
    expect(all.called).toBe('name-tags.zip')
    // Stored as they are: each is in it whole.
    expect(all.bytes.includes(front.bytes) && all.bytes.includes(back.bytes)).toBe(true)
    // What was chosen is chosen the next time, and by the next officer who has made none.
    const since = page.getByRole('checkbox', { name: 'Say since when they are a member' })
    await page.goto('/tags')
    await expect(page.getByRole('radio', { name: 'Cards, some other way' })).toBeChecked()
    await expect(since).not.toBeChecked()
    await page.evaluate(() => sessionStorage.clear())
    await page.reload()
    await expect(page.getByRole('radio', { name: 'Cards, some other way' })).toBeChecked()
    await expect(since).not.toBeChecked()

    // Whatever somebody is called, all of it is on their card, and the code leads where it should.
    const batch = await made(page, [maya], { kind: 'Pictures' })
    const names = { 'Bo L': 'bo-l', [`${'Maria José '.repeat(18)}Ruiz`.slice(0, 200).trim()]: `${'maria-jose-'.repeat(5)}ruiz`, ['W'.repeat(200)]: 'w'.repeat(60), 'محمد عبد الرحمن': 'محمد-عبد-الرحمن', '李伟': '李伟', 'রহিমা খাতুন': 'রহিমা-খাতুন' }
    await page.route(`**/nametagbatches/${batch}`, async (route) => {
      const response = await route.fetch()
      const json = (await response.json()) as NameTagBatch
      const [tag] = json.status.tags
      json.status.tags = Object.entries(names).map(([person, username]) => ({ ...tag, person, username, address: `${MEMBERS}/${encodeURIComponent(username)}` }))
      await route.fulfill({ response, json })
    })
    await page.goto(`/tags/${batch}`)
    for (const [name, username] of Object.entries(names)) {
      for (const which of ['Front', 'Back']) {
        const picture = pictureOf((await downloaded(page, `Download ${which} of ${name}`)).bytes)
        const card = { left: 0, top: 0, width: picture.width, height: picture.height }
        withinCards(picture, [card], 1, `${which} of ${name.slice(0, 20)}`)
        if (which === 'Back') expect(codeIn(picture, card), name.slice(0, 20)).toBe(`${MEMBERS}/${encodeURIComponent(username)}`)
      }
    }
  })
})

test.describe('name tags with a color', () => {
  /** A treasurer, who is on the Garden Committee too, somebody else who is on that, and somebody who is neither. */
  const three = async (browser: Browser, last = letters()) => {
    const [maya, bo, zoe] = [await somebody(browser, `Maya ${last}`, { roles: ['Garden Committee', 'Treasurer'] }), await somebody(browser, `Bo ${last}`, { roles: ['Garden Committee'] }), await somebody(browser, `Zoe ${last}`, { roles: ['Night Watch'] })]
    return { maya, bo, zoe, last }
  }
  /** The color of a tag goes as far over each edge of its card as is said, and the rest of the page has none of it. */
  const isOver = (page: Printed, color: string, card: Box, over: Record<'left' | 'top' | 'right' | 'bottom', number>, say: string, near = CLOSE) => {
    const there = colorIn(page, color)!
    expect(there, say).toBeDefined()
    const wanted = { left: card.left - over.left, top: card.top - over.top, right: card.left + card.width + over.right, bottom: card.top + card.height + over.bottom }
    for (const side of ['left', 'top', 'right', 'bottom'] as const) expect(Math.abs(there[side] - wanted[side]), `${say}: ${side}`).toBeLessThan(near)
    // Up to its corners, and nothing shows where the edge of the card is.
    const [width, height] = [wanted.right - wanted.left, wanted.bottom - wanted.top]
    const strips: Box[] = [
      { left: wanted.left, top: wanted.top, width, height: over.top + 2 },
      { left: wanted.left, top: wanted.bottom - over.bottom - 2, width, height: over.bottom + 2 },
      { left: wanted.left, top: wanted.top, width: over.left + 2, height },
      { left: wanted.right - over.right - 2, top: wanted.top, width: over.right + 2, height },
    ]
    for (const [at, { left, top, ...strip }] of strips.entries()) expect(isAll(page, { left: left + near, top: top + near, width: strip.width - 2 * near, height: strip.height - 2 * near }, color), `${say}: strip ${at}`).toBe(true)
  }

  test('are printed over the edges of their cards in every kind of tray, by the browser too, with whose color it is in words', async ({ browser }) => {
    test.setTimeout(240_000)
    const olu = await officer(browser)
    const { maya, bo, zoe, last } = await three(browser)
    const { page } = olu
    await page.goto('/tags')
    await pick(page, last, [maya, bo, zoe])
    // In words where they are picked: what is on their tag, and nothing else that they are.
    const found = (name: string) => main(page).getByRole('listitem').filter({ has: page.getByRole('checkbox', { name, exact: true }) })
    await expect(found(maya.name)).toContainText(/Orange tag\s*Treasurer/)
    await expect(found(bo.name)).toContainText(/Green tag\s*Garden Committee/)
    await expect(found(zoe.name)).not.toContainText(/ tag/)
    await expect(main(page)).not.toContainText(/night watch|officers/i)
    await choose(page, 'Cards, in a printer’s tray', { tray: 'Canon MP' })
    await make(page)
    await expect(main(page)).toContainText(/Orange tag\s*Treasurer/)
    // The ink beside the cards is wiped off before the backs, and again before the next ones.
    await expect(main(page)).toContainText(
      /Let the ink dry\. Then turn the tray over to take the cards out, and wipe it: the ink goes over their edges\.[^]*Put each card back where it was, turned over[^]*Page 1 shows whose goes where\.[^]*Print only page 2 the same way\. Let the ink dry, take the cards out, and wipe the tray again\.[^]*belong to the same person\.[^]*Do the same with the next cards/
    )
    await expect(main(page).getByRole('listitem').filter({ hasText: /^(Download the PDF|In the printer’s|Put|When|Push|Print only|Let the ink|Do the same)/ })).toHaveCount(10)

    for (const tray of ['canon-mp', 'canon-m', 'canon-g', 'epson-1430']) {
      const batch = await made(page, [maya, bo, zoe], { kind: 'Tray', tray })
      const { cards } = cardsIn(tray)
      /** As far as there is room for: to the middle between two cards, where they are nearer than that. */
      const overOf = (at: number) => {
        const card = cards[at]
        const over = { left: BLEED, top: BLEED, right: BLEED, bottom: BLEED }
        for (const other of cards) {
          const beside = other.top < card.top + card.height && card.top < other.top + other.height
          const under = other.left < card.left + card.width && card.left < other.left + other.width
          if (beside && other.left > card.left) over.right = Math.min(over.right, (other.left - card.left - card.width) / 2)
          if (beside && other.left < card.left) over.left = Math.min(over.left, (card.left - other.left - other.width) / 2)
          if (under && other.top > card.top) over.bottom = Math.min(over.bottom, (other.top - card.top - card.height) / 2)
          if (under && other.top < card.top) over.top = Math.min(over.top, (card.top - other.top - other.height) / 2)
        }
        return over
      }
      await page.goto(`/tags/${batch}`)
      const pdf = await pagesOf((await downloaded(page, 'Download PDF')).bytes)
      await page.goto(`/tags/${batch}/print`)
      await expect(page.getByRole('button', { name: 'Print', exact: true })).toBeVisible()
      await expect(main(page)).toContainText('wipe the tray again')
      // As it is for whoever hasn't chosen that backgrounds are printed.
      const bytes = await page.pdf({ preferCSSPageSize: true, printBackground: false })
      for (const [how, pages, near] of [['PDF', pdf, CLOSE], ['browser', await pagesOf(bytes), APART]] as const) {
        const whose = [maya, bo, zoe]
        expect(pages).toHaveLength(2 * Math.ceil(whose.length / cards.length))
        for (const [at, one] of pages.entries()) {
          const turn = whose.slice(Math.floor(at / 2) * cards.length, (Math.floor(at / 2) + 1) * cards.length)
          for (const [color, who] of [[ORANGE, maya], [GREEN, bo]] as const) {
            const place = turn.indexOf(who)
            if (place < 0) expect(colorIn(one, color), `${tray} ${how} page ${at + 1}`).toBeUndefined()
            else isOver(one, color, cards[place], overOf(place), `${tray} ${how} page ${at + 1} ${who.name}`, near)
          }
          withinCards(one, cards, turn.length, `${tray} ${how} page ${at + 1}`)
          if (at % 2 === 1) turn.forEach(({ username }, place) => expect(codeIn(one, cards[place]), `${tray} ${how}`).toBe(`${MEMBERS}/${username}`))
        }
      }
      const [front] = await wordsOf(bytes)
      const { left, top, width, height } = cards[0]
      const there = front.filter((one) => one.left >= left && one.left < left + width && one.top >= top && one.top < top + height).map(({ text }) => text.replaceAll('\u00A0', ' '))
      // Upright ones have their lines from left to right: what is first is as it may be.
      expect([...there].sort().join('|')).toBe(['Test Garden', maya.name, 'Treasurer', 'Member since March 2019'].sort().join('|'))
    }

    // White ones have neither: no ink beside the cards, so nothing to wipe.
    const white = await made(page, [zoe])
    await page.goto(`/tags/${white}`)
    await expect(main(page)).toContainText('Turn each card over in its own place.')
    await expect(main(page)).not.toContainText(/wipe|goes over|Page 1 shows| tag\b.*Treasurer/)

    // From right to left, the dot after a name or a role in other letters is on the left of it, as it is after everything else.
    await page.context().addCookies([{ name: 'locale', value: 'ar', domain: 'localhost', path: '/' }])
    await page.goto('/tags')
    await loaded(page)
    await main(page).getByRole('textbox').first().fill(maya.name)
    await main(page).getByRole('textbox').first().press('Enter')
    const hers = main(page).getByRole('listitem').filter({ has: page.getByRole('checkbox', { name: maya.name, exact: true }) })
    for (const words of [maya.username, 'Treasurer']) {
      const { before, after } = await hers.getByText(words, { exact: true }).evaluate((one) => {
        const [mine, around] = [one.getBoundingClientRect(), one.parentElement!.getBoundingClientRect()]
        return { before: around.right - mine.right, after: mine.left - around.left }
      })
      expect(Math.abs(before), words).toBeLessThan(1)
      expect(after, words).toBeGreaterThan(3)
    }
  })

  test('are asked about again on a page that was left open: what is not right any more is not made, and the page says whose', async ({ browser }) => {
    test.setTimeout(180_000)
    const olu = await officer(browser)
    const { maya, bo, zoe } = await three(browser)
    const { page } = olu
    const [tray, pictures] = [await made(page, [maya, bo, zoe]), await made(page, [maya, bo, zoe], { kind: 'Pictures' })]
    const [single, all, paper] = [await page.context().newPage(), await page.context().newPage(), await page.context().newPage()]
    await paper.addInitScript(() => {
      Object.assign(window, { printed: 0, print: () => ((window as unknown as { printed: number }).printed += 1) })
    })
    const printed = () => paper.evaluate(() => (window as unknown as { printed: number }).printed)
    const print = paper.getByRole('button', { name: 'Print', exact: true })
    const files: string[] = []
    for (const [one, address] of [[page, `/tags/${tray}`], [single, `/tags/${pictures}`], [all, `/tags/${pictures}`], [paper, `/tags/${tray}/print`]] as const) {
      await one.goto(address)
      await expect(one.getByRole('img', { name: new RegExp(`^Front.*${maya.name}`) }).first()).toBeVisible()
      one.on('download', (download) => files.push(download.suggestedFilename()))
    }
    await print.click()
    await expect.poll(printed).toBe(1)

    // It can’t be found out: nothing is made, and it says so. The next time it can.
    const refuse = (one: Page, reason?: string) =>
      one.route(`**/nametagbatches/*`, (route) => (reason ? route.fulfill({ status: 503, json: { apiVersion: 'v1', kind: 'Status', metadata: {}, status: 'Failure', code: 503, reason: 'ServiceUnavailable', message: 'No.', details: { causes: [{ reason, message: 'No.' }] } } }) : route.abort()))
    await refuse(page, 'ColorUnknown')
    await page.getByRole('button', { name: 'Download PDF' }).click()
    await expect(page.getByRole('alert').filter({ hasText: 'The file could not be made.' })).toContainText('We could not find out what color name tags have here. Try again in a while.')
    await refuse(paper)
    await print.click()
    await expect(paper.getByRole('alert').filter({ hasText: 'Nothing was made yet.' })).toBeVisible()
    expect([await printed(), files]).toEqual([1, []])
    for (const one of [page, paper]) await one.unroute('**/nametagbatches/*')

    // She is the treasurer no more, while each of them is open.
    await giveRoles(maya.page, ['Garden Committee'])
    const says = `Something has changed since you opened this page. They are left out here: ${maya.name}`
    await page.getByRole('button', { name: 'Download PDF' }).click()
    await expect(page.getByRole('alert').filter({ hasText: 'Nothing was made yet.' })).toContainText(says)
    await expect(main(page)).toContainText(`The color or the role on their tags is not right any more, so they are left out here: ${maya.name}`)
    await expect(page.getByRole('img', { name: `Front of ${maya.name}` })).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Download PDF' })).toBeFocused()
    await print.click()
    await expect(paper.getByRole('alert').filter({ hasText: 'Nothing was made yet.' })).toContainText(says)
    await expect(paper.getByRole('img', { name: new RegExp(maya.name) })).toHaveCount(0)
    await all.getByRole('button', { name: 'Download All' }).click()
    await expect(all.getByRole('alert').filter({ hasText: 'Nothing was made yet.' })).toContainText(says)
    // Of one that is right a picture is made; hers is not, and is gone from the page, which the keyboard stays on.
    await downloaded(single, `Download Front of ${bo.name}`)
    await single.getByRole('button', { name: `Download Back of ${maya.name}` }).click()
    await expect(main(single)).toContainText(`so they are left out here: ${maya.name}`)
    await expect(single.getByRole('img', { name: `Back of ${maya.name}` })).toHaveCount(0)
    await expect.poll(() => single.evaluate(() => document.querySelector('main')!.contains(document.activeElement))).toBe(true)
    expect([await printed(), files]).toEqual([1, [`${bo.username}-Front.png`]])

    // The others are made as they are there now.
    const { cards } = cardsIn('canon-mp')
    const pages = await pagesOf((await downloaded(page, 'Download PDF')).bytes)
    expect(pages).toHaveLength(2)
    expect([bo, zoe].map((_, place) => codeIn(pages[1], cards[place]))).toEqual([bo, zoe].map(({ username }) => `${MEMBERS}/${username}`))
    await print.click()
    await expect.poll(printed).toBe(2)
    await expect(paper.getByRole('alert').filter({ hasText: 'Nothing was made yet.' })).toHaveCount(0)
    // None is left: the button goes, and what is said stays, with the keyboard on it.
    for (const { page: theirs } of [bo, zoe]) await giveRoles(theirs, [], 'lapsed')
    await print.click()
    await expect(print).toHaveCount(0)
    await expect(paper.getByRole('alert').filter({ hasText: 'Nothing was made yet.' })).toBeVisible()
    await expect.poll(() => paper.evaluate(() => document.activeElement?.textContent?.includes('Nothing was made yet.') && document.activeElement !== document.body)).toBe(true)
    expect(await printed()).toBe(2)
  })

  test('go over the line where paper is cut, with marks outside of it, and are one color over a fold, without JavaScript too', async ({ browser }) => {
    test.setTimeout(180_000)
    const olu = await officer(browser)
    const { maya, bo, zoe } = await three(browser)
    const options: BrowserContextOptions = { storageState: await olu.page.context().storageState(), javaScriptEnabled: false }
    const page = await (await browser.newContext(options)).newPage()
    for (const [size, wide, high] of [['Card', 3.375 * 25.4, 2.125 * 25.4], ['Neck', 86, 120]] as const) {
      const batches = { sheets: await made(olu.page, [maya, bo, zoe], { kind: 'Sheets', size }), fold: await made(olu.page, [maya, zoe], { kind: 'Fold', size }) }
      for (const format of ['Letter', 'A4'] as const) {
        const say = `${size} on ${format}`
        await page.goto(`/tags/${batches.sheets}/print`)
        await expect(main(page)).toContainText('Cut from mark to mark, through the color.')
        const sheets = await pagesOf(await page.pdf({ format, preferCSSPageSize: true, printBackground: false }))
        expect(sheets, say).toHaveLength(2)
        const [front, back] = sheets
        const orange = colorIn(front, ORANGE)!
        const first: Box = { left: orange.left + BLEED, top: orange.top + BLEED, width: wide, height: high }
        const second = { ...first, left: first.left + wide + 2 * BLEED }
        const around = { left: BLEED, top: BLEED, right: BLEED, bottom: BLEED }
        isOver(front, ORANGE, first, around, say, APART)
        isOver(front, GREEN, second, around, say, APART)
        // Turned on its long edge, each back is behind its front: but for what the browser puts more of the margin on one side, which is a third of a millimeter, and far less than the bleed.
        for (const [color, card] of [[ORANGE, first], [GREEN, second]] as const) isOver(back, color, { ...card, left: back.width - card.left - wide }, around, `${say}, back`, 2 * APART)
        expect(codeIn(back, { ...first, left: back.width - first.left - wide })).toBe(`${MEMBERS}/${maya.username}`)
        // What to cut by is in line with each edge, clear of the color, and on the fronts alone.
        const over = (x: number): Box => ({ left: x - 1, top: first.top - BLEED - 5, width: 2, height: 5 })
        for (const x of [first.left, first.left + wide, second.left, second.left + wide]) {
          const mark = inkIn(front, over(x))!
          expect(Math.abs((mark.left + mark.right) / 2 - x), `${say}: marks`).toBeLessThan(APART)
          expect(mark.bottom, say).toBeLessThan(first.top - BLEED - 0.7)
          expect(mark.bottom - mark.top, say).toBeGreaterThan(3.5)
        }
        for (const y of [first.top, first.top + high]) {
          const mark = inkIn(front, { left: first.left - BLEED - 5, top: y - 1, width: 5, height: 2 })!
          expect(Math.abs((mark.top + mark.bottom) / 2 - y), `${say}: marks`).toBeLessThan(APART)
        }
        expect(inkIn(back)!.top).toBeGreaterThan(first.top)

        await page.goto(`/tags/${batches.fold}/print`)
        await expect(main(page)).toContainText('fold from one dashed mark to the other')
        const folds = await pagesOf(await page.pdf({ format, preferCSSPageSize: true, printBackground: false }))
        const both = colorIn(folds[0], ORANGE)!
        const open: Box = { left: both.left + BLEED, top: both.top + BLEED, width: 2 * wide, height: high }
        isOver(folds[0], ORANGE, open, around, `${say}, fold`, APART)
        // Over the fold there is no edge of either half, from top to bottom.
        expect(isAll(folds[0], { left: open.left + wide - 2, top: open.top - 1, width: 4, height: high + 2 }, ORANGE), `${say}, fold`).toBe(true)
        expect(codeIn(folds[0], { ...open, left: open.left + wide, width: wide })).toBe(`${MEMBERS}/${maya.username}`)
        expect(folds.length, say).toBeLessThanOrEqual(2)
      }
    }
  })

  test('are pictures with the bleed in them; and with another role by now they are out of date, and say so', async ({ browser }) => {
    test.setTimeout(120_000)
    const olu = await officer(browser)
    const { maya, bo, zoe } = await three(browser)
    const { page } = olu
    const batch = await made(page, [maya, bo, zoe], { kind: 'Pictures' })
    await page.goto(`/tags/${batch}`)
    await expect(main(page)).toContainText('Pictures of tags with a color are 3.5 by 2.25 inches (88.9 by 57.2 mm): the card and its bleed.')
    for (const [which, who, color] of [['Front', maya, ORANGE], ['Back', maya, ORANGE], ['Back', bo, GREEN]] as const) {
      const picture = pictureOf((await downloaded(page, `Download ${which} of ${who.name}`)).bytes)
      expect([picture.across, picture.high, Math.round(picture.perInch)]).toEqual([2100, 1350, 600])
      const card = { left: BLEED, top: BLEED, width: 3.375 * 25.4, height: 2.125 * 25.4 }
      isOver(picture, color, card, { left: BLEED, top: BLEED, right: BLEED, bottom: BLEED }, `${which} of ${who.name}`)
      withinCards(picture, [card], 1, `${which} of ${who.name}`)
      if (which === 'Back') expect(codeIn(picture, card)).toBe(`${MEMBERS}/${who.username}`)
    }
    const white = pictureOf((await downloaded(page, `Download Front of ${zoe.name}`)).bytes)
    expect([white.across, white.high]).toEqual([2025, 1275])

    // She is the treasurer no more: hers would be a wrong color.
    await giveRoles(maya.page, ['Garden Committee'])
    await page.reload()
    await expect(main(page)).toContainText(`The color or the role on their tags is not right any more, so they are left out here: ${maya.name}`)
    await expect(page.getByRole('img', { name: `Front of ${maya.name}` })).toHaveCount(0)
    await expect(page.getByRole('img', { name: `Front of ${bo.name}` })).toBeVisible()
    await page.getByRole('button', { name: 'Make These Again' }).click()
    await expect(page).not.toHaveURL(`/tags/${batch}`)
    await expect(main(page)).toContainText(/Green tag\s*Garden Committee/)
    await expect(main(page)).toContainText('Each picture is 3.5 by 2.25 inches (88.9 by 57.2 mm) with 600 dots to the inch: the card and its bleed')
  })
})

test.describe('who has a name tag', () => {
  test('is nobody who can’t have one now, without a word of why; and one that is out of date is made again', async ({ browser }) => {
    test.setTimeout(240_000)
    const last = letters()
    const olu = await officer(browser)
    const [maya, lee, bo, zoe, kai] = [await somebody(browser, `Maya ${last}`), await somebody(browser, `Lee ${last}`), await somebody(browser, `Bo ${last}`), await somebody(browser, `Zoe ${last}`), await somebody(browser, `Kai ${last}`, { status: 'lapsed' })]
    const { page } = olu
    const called = (who: Somebody, name: string) => who.page.request.patch('/api/v1alpha1/accounts/me', { data: { spec: { preferredName: name } } })
    await page.goto('/tags')
    // Nobody at all: said, and nothing sent.
    await page.getByRole('button', { name: 'Make Name Tags' }).click()
    await expect(page.getByText('Pick somebody first.')).toBeVisible()
    await pick(page, last, [maya, lee, bo])
    await expect(page.getByText('Pick somebody first.')).toHaveCount(0)
    // Whoever is no member in good standing isn’t found, and what is said of that is the same whoever it is.
    await expect(page.getByText('4 people found', { exact: true })).toBeVisible()
    await expect(page.getByRole('checkbox', { name: kai.name })).toHaveCount(0)
    await expect(page.getByText('Not here? A name tag is for members in good standing who have a username.')).toBeVisible()
    await page.getByLabel('Part of Their Name').fill(kai.name)
    await page.getByRole('button', { name: 'Find People' }).click()
    await expect(page.getByText('Nobody found by that name.')).toBeVisible()
    await choose(page, 'Cards, in a printer’s tray', { tray: 'Canon MP' })
    // By the time that it is sent, one of them is none any more, and one goes by another name.
    await giveRoles(lee.page, [], 'lapsed')
    await called(bo, `Bodil ${last}`)
    await page.getByRole('button', { name: 'Make Name Tags' }).click()
    const refusal = page.getByRole('alert').filter({ hasText: 'No tag was made.' })
    await expect(refusal).toContainText(`These people can’t have a name tag now: ${lee.name}`)
    await expect(refusal).toContainText(`These people go by another name now, or have another username: ${bo.name}`)
    await expect(main(page)).not.toContainText(/lapsed|dues/i)
    await refusal.getByRole('button', { name: 'Leave Them Out' }).click()
    await expect(main(page)).toContainText(`1 picked: ${maya.name}`)
    await pick(page, last, [{ ...bo, name: `Bodil ${last}` }, zoe])
    await expect(page.getByText('3 people found', { exact: true })).toBeVisible()
    await make(page)
    const address = page.url()

    // Her name is another since; he is no member any more, and the third is neither.
    await called(maya, `Mai ${last}`)
    await giveRoles(bo.page, [], 'lapsed')
    await called(zoe, `Zara ${last}`)
    await giveRoles(zoe.page, [], 'lapsed')
    await page.goto(address)
    await expect(main(page)).toContainText(`Their tags have another name or address than they have now, so they are left out here: Mai ${last}`)
    await expect(main(page)).toContainText(new RegExp(`Some of these can’t be printed now\\.\\s*They are left out here: Bodil ${last}, 1 person whose name is not shown`))
    await expect(page.getByRole('heading', { name: 'The tags' })).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Download PDF' })).toHaveCount(0)
    // Nowhere what somebody was called before; nor what somebody is called now who is no member.
    const gone = new RegExp(`${maya.name}|${zoe.name}|Zara`)
    await expect(page.locator('body')).not.toContainText(gone)
    const printing = await page.goto(`${address}/print`)
    expect(await printing!.text()).not.toMatch(gone)
    await expect(main(page)).toContainText(`They are left out here: Mai ${last}, Bodil ${last}, 1 person whose name is not shown`)
    await expect(main(page).locator('svg[role=img]')).toHaveCount(0)
    await page.goto('/tags')
    await expect(main(page).getByRole('link', { name: `Mai ${last}`, exact: false })).toHaveAttribute('href', new URL(address).pathname)
    await expect(page.locator('body')).not.toContainText(new RegExp(`${maya.name}|${zoe.name}`))
    // Whoever has one that is out of date is among those who want one.
    const { body } = await api(page, 'post', 'nametagsearches', { spec: { name: last } })
    expect(body.status.people.map(({ person, last: tag }: { person: string; last: { outdated: boolean } | null }) => [person, tag?.outdated])).toEqual([[`Mai ${last}`, true]])
    await page.goto(address)
    await page.getByRole('button', { name: 'Make These Again' }).click()
    await expect(page).not.toHaveURL(address)
    await expect(page.getByRole('img', { name: `Front of Mai ${last}` })).toBeVisible()
    await expect(main(page).locator('svg[role=img]')).toHaveCount(2)
    const { cards } = cardsIn('canon-mp')
    const pages = await pagesOf((await downloaded(page, 'Download PDF')).bytes)
    expect(pages).toHaveLength(2)
    expect(codeIn(pages[1], cards[0])).toBe(`${MEMBERS}/mai-${last}`)
    // For one pair of cards, no more is said than those two pages.
    await expect(main(page)).toContainText(`Pages 1 and 2 Mai ${last}`)
    await expect(main(page)).not.toContainText('Do the same with the next cards')
  })

  test('is made another by itself, for a card that is spoiled or lost', async ({ browser }) => {
    test.setTimeout(120_000)
    const last = letters()
    const olu = await officer(browser)
    const [maya, bo] = [await somebody(browser, `Maya ${last}`), await somebody(browser, `Bo ${last}`)]
    const { page } = olu
    const batch = await made(page, [maya, bo])
    await page.goto(`/tags/${batch}`)
    await page.getByRole('button', { name: `Make This One Again ${maya.username}` }).click()
    await expect(page).toHaveURL(new RegExp(`/tags/(?!${batch})[\\da-f-]{36}$`))
    await expect(page.getByRole('img', { name: `Front of ${maya.name}` })).toBeVisible()
    await expect(main(page).locator('svg[role=img]')).toHaveCount(2)
    expect(await pagesOf((await downloaded(page, 'Download PDF')).bytes)).toHaveLength(2)
    // The others are as they were. One who goes by another name by the time it is pressed has none made, and is off the page.
    await page.goto(`/tags/${batch}`)
    await expect(main(page).locator('svg[role=img]')).toHaveCount(4)
    await bo.page.request.patch('/api/v1alpha1/accounts/me', { data: { spec: { preferredName: `Bodil ${last}` } } })
    await page.getByRole('button', { name: `Make This One Again ${bo.username}` }).click()
    const refusal = page.getByRole('alert').filter({ hasText: 'No tag was made.' })
    await expect(refusal).toContainText('They can’t have a name tag as it is.')
    // Said once: by the page, and not by what the API says as well.
    expect((await refusal.innerText()).match(/no tag was made/gi)).toHaveLength(1)
    await expect(page).toHaveURL(`/tags/${batch}`)
    await expect(main(page)).toContainText(`so they are left out here: Bodil ${last}`)
    await expect(main(page).locator('svg[role=img]')).toHaveCount(2)
    expect(await pagesOf((await downloaded(page, 'Download PDF')).bytes)).toHaveLength(2)
    await expect.poll(() => page.evaluate(() => document.querySelector('main')!.contains(document.activeElement))).toBe(true)
  })

  test('is made one from the page that they were checked on', async ({ browser }) => {
    test.setTimeout(90_000)
    const last = letters()
    const olu = await officer(browser)
    const maya = await somebody(browser, `Maya ${last}`)
    const { page } = olu
    const { body } = await api(maya.page, 'post', 'detailrequests', { spec: { detail: 'PreferredName' } })
    await page.goto(`/checks/${body.metadata.name}`)
    await expect(page.getByRole('button', { name: 'Save Answer' })).toBeVisible()
    await expect(page.getByRole('link', { name: 'Make Their Name Tag' })).toHaveCount(0)
    const { metadata } = (await api(page, 'get', `detailreviews/${body.metadata.name}`)).body
    expect((await api(page, 'post', `detailreviews/${body.metadata.name}/decision`, { metadata: { resourceVersion: metadata.resourceVersion }, spec: { outcome: 'Right', method: 'InUse' } })).code).toBe(200)
    await page.reload()
    await page.getByRole('link', { name: 'Make Their Name Tag' }).click()
    await expect(page).toHaveURL('/tags')
    await expect(main(page)).toContainText(`1 picked: ${maya.name}`)
    await choose(page, 'Cards, in a printer’s tray', { tray: 'Canon MP' })
    // The last of more than are made at a time: said there, and nobody is left out without a word.
    const picked = await page.evaluate(() => sessionStorage.getItem('fg-id:name-tags')!)
    await page.evaluate((kept) => sessionStorage.setItem('fg-id:name-tags', JSON.stringify({ ...JSON.parse(kept), people: Array.from({ length: 20 }, (_, at) => ({ username: `somebody-${at}`, person: `Somebody ${at}` })) })), picked)
    await page.goto(`/checks/${body.metadata.name}`)
    await expect(main(page)).toContainText('20 are picked already. Print those first, then make this one.')
    await expect(page.getByRole('link', { name: 'Make Their Name Tag' })).toHaveCount(0)
    await main(page).getByRole('link', { name: 'Name tags' }).click()
    await expect(main(page)).toContainText('20 picked: Somebody 0,')
    await page.evaluate((kept) => sessionStorage.setItem('fg-id:name-tags', kept), picked)
    await page.reload()
    await expect(main(page)).toContainText(`1 picked: ${maya.name}`)
    await make(page)
    await expect(main(page)).toContainText(/Name checked\s*Not locked/)

    // By their address, too; and nobody has it said of themselves.
    await page.goto('/checks/person')
    await page.getByLabel('Email Address').fill(maya.email)
    await page.getByRole('button', { name: 'Open Record' }).click()
    await expect(page.getByRole('link', { name: 'Make Their Name Tag' })).toBeVisible()
  })

  test('is for nobody else to see or to make, whatever address they come by', async ({ browser }) => {
    test.setTimeout(120_000)
    const olu = await officer(browser)
    const maya = await somebody(browser, `Maya ${letters()}`)
    const batch = await made(olu.page, [maya])
    const greeter = await somebody(browser, `Gil ${letters()}`, { roles: ['Greeter'] })
    const unproven = await (await browser.newContext()).newPage()
    await signUp(unproven, { email: uniqueEmail('unproven'), name: 'Una Proven' })
    await unproven.getByRole('button', { name: 'Allow' }).click()
    await mockClaims(unproven)
    await giveRoles(unproven, ['officers'])
    const nobody = await (await browser.newContext()).newPage()
    await inEnglish(nobody)
    const refused = 'This is for somebody else here to do.'
    for (const [who, page, says_] of [['a member', greeter.page, refused], ['the one whose tag it is', maya.page, refused], ['one with no address of their own', unproven, 'You can make name tags here once your own email address is verified.'], ['nobody', nobody, undefined]] as const) {
      for (const path of ['/tags', `/tags/${batch}`, '/tags/trays/canon-mp', '/tags/trays/own', `/tags/trays/canon-mp/for/${batch}`, `/tags/${batch}/print`, '/tags/trays/canon-mp/print', `/tags/trays/canon-mp/for/${batch}/print`]) {
        const answer = await page.goto(path)
        // Not in what the server sent, either.
        if (path.endsWith('/print')) expect(await answer!.text(), `${who} at ${path}`).not.toContain(maya.name)
        await loaded(page)
        if (says_) await expect(main(page), `${who} at ${path}`).toContainText(path.endsWith('/print') && page === unproven ? refused : says_)
        await expect(page.locator('body'), `${who} at ${path}`).not.toContainText(maya.name.split(' ')[1])
        await expect(page.getByRole('button', { name: /Download|Make Name Tags|Save|Find/ }), `${who} at ${path}`).toHaveCount(0)
      }
      await page.goto('/')
      await loaded(page)
      await expect(page.getByRole('link', { name: 'Name tags' }), who).toHaveCount(0)
    }
    // Whoever is not signed in is asked to, whichever it was.
    for (const path of [`/tags/${batch}/print`, '/tags/trays/canon-mp/print']) {
      await nobody.goto(path)
      await expect(nobody.getByRole('heading', { name: /^Sign in to / }), path).toBeVisible()
    }
    // Tags that are not there, and one with a name that is none.
    for (const path of [`/tags/${randomUUID()}`, '/tags/anything', `/tags/${randomUUID()}/print`]) {
      await olu.page.goto(path)
      await expect(main(olu.page), path).toContainText('There are no such name tags.')
    }
    await olu.page.goto('/tags/trays/canon-l/print')
    await expect(main(olu.page)).toContainText('There is no such tray.')
    // Whatever else is written where the tags would be that a tray leads back to, it leads to all of them.
    for (const path of ['/tags/trays/canon-mp/for/anything', '/tags/trays/canon-mp/for/anything/print']) {
      await olu.page.goto(path)
      await expect(main(olu.page).getByRole('link', { name: 'Name tags' }), path).toHaveAttribute('href', '/tags')
    }
    // Where the service that keeps the membership doesn't say who may, nobody knows.
    const unavailable = { status: 503, json: { apiVersion: 'v1', kind: 'Status', metadata: {}, status: 'Failure', code: 503, reason: 'ServiceUnavailable', details: {} as object } }
    await greeter.page.route('**/nametag*', (route) => route.fulfill(unavailable))
    await greeter.page.goto('/tags')
    await expect(main(greeter.page)).toContainText(/Name tags can’t be made right now\.\s*We could not find out whether you may make them here\./)
    // Of tags that were made it may be silent about one alone: that is another reason, on both of their pages.
    await giveRoles(maya.page, [], 'silent')
    for (const path of [`/tags/${batch}`, `/tags/${batch}/print`]) {
      await olu.page.goto(path)
      await expect(main(olu.page), path).toContainText(/Name tags can’t be made right now\.\s*We could not find out who is a member\. Try again in a while\./)
      await expect(main(olu.page), path).not.toContainText(/whether you may|Maya/)
    }
    await giveRoles(maya.page, [])
    unavailable.json.details = { causes: [{ reason: 'MembershipUnknown' }] }
    // And where it doesn't say who is a member, nobody is listed: but whoever makes them has what was made, and can try again.
    let silent = true
    await olu.page.route('**/nametagsearches', (route) => (silent ? route.fulfill(unavailable) : route.continue()))
    await olu.page.goto('/tags')
    await expect(main(olu.page)).toContainText('Nobody is listed, as we could not find out who is a member. Try again in a while.')
    await expect(main(olu.page).getByRole('checkbox', { name: 'Say since when they are a member' })).toBeVisible()
    await expect(main(olu.page).getByRole('link', { name: maya.name }).first()).toBeVisible()
    silent = false
    await pick(olu.page, maya.name, [maya])
    await expect(main(olu.page)).not.toContainText('Nobody is listed')
    silent = true
    await olu.page.getByRole('button', { name: 'Find People' }).click()
    await expect(main(olu.page)).toContainText('Nobody is listed, as we could not find out who is a member.')
    await expect(main(olu.page)).toContainText(`1 picked: ${maya.name}`)
  })
})

test('signing in on a phone comes back to the name tags whose chips are to be written, to the tray, or to what is to be printed', async ({ browser }) => {
  test.setTimeout(120_000)
  const olu = await officer(browser)
  const maya = await somebody(browser, `Maya ${letters()}`)
  const batch = await made(olu.page, [maya])
  for (const [path, sees] of [[`/tags/${batch}`, `Front of ${maya.name}`], [`/tags/trays/canon-mp/for/${batch}`, 'Check the position'], [`/tags/${batch}/print`, 'Name tags']] as const) {
    const phone = await (await browser.newContext({ viewport: { width: 390, height: 800 } })).newPage()
    await inEnglish(phone)
    await phone.goto(path)
    await expect(phone.getByRole('heading', { name: /^Sign in to / })).toBeVisible()
    await giveEmail(phone, olu.email)
    await giveCode(phone, phone.request, olu.email)
    await skipPasskey(phone)
    await expect(phone).toHaveURL(path)
    await expect(phone.getByRole(sees.startsWith('Front') ? 'img' : 'heading', { name: sees, exact: true })).toBeVisible()
  }
})

test.describe('after they are printed', () => {
  test('the names are locked at once, but for one’s own and one that has changed', async ({ browser }) => {
    test.setTimeout(120_000)
    const last = letters()
    const olu = await officer(browser, `Olu ${last}`)
    const [maya, bo] = [await somebody(browser, `Maya ${last}`), await somebody(browser, `Bo ${last}`)]
    const { page } = olu
    const batch = await made(page, [olu, maya, bo])
    await page.goto(`/tags/${batch}`)
    await expect(main(page)).toContainText(`Pages 3 and 4 ${bo.name}`)
    await expect(page.getByText('Your own name is for somebody else here to lock.')).toBeVisible()
    await expect(page.getByText('Not locked', { exact: true })).toHaveCount(3)
    await bo.page.request.patch('/api/v1alpha1/accounts/me', { data: { spec: { preferredName: `Bodil ${last}` } } })
    await page.getByRole('button', { name: 'Lock These Names' }).click()
    // His tag has a name that is wrong by now: it is off the page, so that nobody prints it.
    await expect(main(page)).toContainText('Not all are locked: some go by another name now, so their tags are left out here.')
    await expect(main(page)).toContainText(`so they are left out here: Bodil ${last}`)
    await expect(page.getByText('Locked', { exact: true })).toHaveCount(1)
    await expect(page.getByText('Not locked', { exact: true })).toHaveCount(1)
    await expect(page.getByRole('img', { name: `Front of ${bo.name}` })).toHaveCount(0)
    await expect(page.locator('body')).not.toContainText(bo.name)
    await expect(main(page)).toContainText(new RegExp(`Pages 1 and 2\\s*${olu.name}, ${maya.name}`))
    expect(await pagesOf((await downloaded(page, 'Download PDF')).bytes)).toHaveLength(2)
    // The keyboard goes on where it is said.
    await expect.poll(() => page.evaluate(() => document.querySelector('main')!.contains(document.activeElement))).toBe(true)
    await maya.page.goto('/account')
    await expect(maya.page.locator('#standing-PreferredName')).toContainText('Locked. It is on your name tag.')
    await expect(maya.page.getByRole('group', { name: 'Username' })).toContainText('A name tag was made for you on')
    // The other can lock hers, and is told that all are.
    const pat = await officer(browser, `Pat ${last}`)
    await pat.page.goto(`/tags/${batch}`)
    await pat.page.getByRole('button', { name: 'Lock These Names' }).click()
    await expect(main(pat.page)).toContainText('All of these names are locked.')
    await expect(pat.page.getByRole('button', { name: 'Lock These Names' })).toHaveCount(0)
  })

  test('the chips are written one after the other, by a phone that can and by hand elsewhere, and none for the next person', async ({ browser }) => {
    test.setTimeout(120_000)
    const last = letters()
    const olu = await officer(browser)
    const [maya, bo, zoe] = [await somebody(browser, `Maya ${last}`), await somebody(browser, `Bo ${last}`), await somebody(browser, `Zoe ${last}`)]
    const batch = await made(olu.page, [maya, bo, zoe])
    const phone = await (await browser.newContext({ storageState: await olu.page.context().storageState(), viewport: { width: 390, height: 800 } })).newPage()
    // A phone as far as a page sees one: whatever card is against it, and what the chip in that has on it.
    await phone.addInitScript(() => {
      const near: { card?: { has?: string; never?: string }; allowed: boolean; asked: boolean[] } = { allowed: false, asked: [] }
      Object.assign(globalThis, {
        near,
        NDEFReader: class {
          async write({ records: [{ recordType, data }] }: { records: { recordType: string; data: string }[] }, { overwrite, signal }: { overwrite: boolean; signal: AbortSignal }) {
            near.asked.push(overwrite)
            if (!near.allowed) throw new DOMException('', 'NotAllowedError')
            while (!near.card) {
              if (signal.aborted) throw new DOMException('', 'AbortError')
              await new Promise((resolve) => setTimeout(resolve, 20))
            }
            if (near.card.never) throw new DOMException('', near.card.never)
            if (near.card.has && !overwrite) throw new DOMException('', 'NotAllowedError')
            near.card.has = `${recordType} ${data}`
          }
        },
      })
      const query = navigator.permissions.query.bind(navigator.permissions)
      navigator.permissions.query = (what) => ((what.name as string) === 'nfc' ? Promise.resolve({ state: near.allowed ? 'granted' : 'denied' } as PermissionStatus) : query(what))
    })
    type Near = { card?: { has?: string; never?: string }; allowed: boolean; asked: boolean[] }
    const near = <Seen>(change: (near: Near) => Seen): Promise<Seen> => phone.evaluate(`(${change.toString()})(globalThis.near)`) as Promise<Seen>
    await phone.goto(`/tags/${batch}`)
    // What is there to do with a phone is far down the page, and one press away.
    await phone.getByRole('link', { name: 'Write the chips' }).click()
    const heading = phone.getByRole('heading', { name: 'Write the chips' })
    await expect(heading).toBeInViewport()
    expect(await heading.evaluate((element) => element.contains(document.elementFromPoint(element.getBoundingClientRect().left + 5, element.getBoundingClientRect().top + 5)))).toBe(true)
    const write = phone.getByRole('button', { name: 'Write to a Chip' })
    const over = phone.getByRole('button', { name: 'Write Over It' })
    await expect(main(phone)).toContainText(new RegExp(`Next card\\s*${maya.name}`))
    await write.click()
    await expect(phone.getByText('Allow this site to use NFC in your browser, then write again.')).toBeVisible()
    await near((it) => void (it.allowed = true))
    for (const [never, says_] of [
      ['NetworkError', 'Not written. Hold the card still against your phone, and write again.'],
      ['NotSupportedError', 'Turn on NFC in your phone’s settings. If it is on, this card has no chip that can be written.'],
      ['NotReadableError', 'Turn on NFC in your phone’s settings, then write again.'],
    ] as const) {
      await phone.evaluate((name) => void ((globalThis as unknown as { near: Near }).near.card = { never: name }), never)
      await write.click()
      await expect(phone.getByRole('status').filter({ hasText: says_ }), never).toBeVisible()
      await expect(over).toHaveCount(0)
    }
    await near((it) => void (it.card = undefined))
    await write.click()
    await expect(phone.getByText('Hold the card against the back of your phone.')).toBeVisible()
    await near((it) => void (it.card = {}))
    await expect(phone.getByText('The address is on the chip. Take this card away.')).toBeVisible()
    await phone.getByRole('button', { name: 'Go to Next Card' }).click()
    await expect(main(phone)).toContainText(new RegExp(`Next card\\s*${bo.name}`))
    await expect(phone.getByText('The address is on the chip.', { exact: false })).toHaveCount(0)
    // Hers is still against the phone as his is written: it stays hers, and he has none yet.
    await write.click()
    await expect(phone.getByRole('status').filter({ hasText: 'This chip has something on it already. If it is the card before this one, take it away and write again.' })).toBeVisible()
    expect(await near((it) => it.card!.has)).toBe(`url ${MEMBERS}/${maya.username}`)
    await expect(main(phone)).toContainText(new RegExp(`Next card\\s*${bo.name}`))
    await near((it) => void (it.card = {}))
    await write.click()
    await expect(phone.getByText('The address is on the chip. Take this card away.')).toBeVisible()
    await expect(over).toHaveCount(0)
    expect(await near((it) => it.card!.has)).toBe(`url ${MEMBERS}/${bo.username}`)
    // One that was used before is written over by a press of its own, and the next is asked about again.
    await phone.getByRole('button', { name: 'Go to Next Card' }).click()
    await near((it) => void (it.card = { has: 'text something else' }))
    await write.click()
    await over.click()
    await expect(phone.getByText('The address is on the chip. Take this card away.')).toBeVisible()
    await expect.poll(() => phone.evaluate(() => document.querySelector('#chips')!.contains(document.activeElement))).toBe(true)
    expect(await near((it) => it.card!.has)).toBe(`url ${MEMBERS}/${zoe.username}`)
    await write.click()
    await expect(over).toBeVisible()
    expect(await near((it) => it.asked.slice(-4))).toEqual([false, false, true, false])

    // At the computer it is seen that hers is written; and his is there to copy, for some other app.
    const { page } = olu
    await page.context().grantPermissions(['clipboard-read', 'clipboard-write'])
    await page.goto(`/tags/${batch}`)
    await expect(page.getByRole('link', { name: 'Write the chips' })).toHaveCount(0)
    await expect(page.getByText('Every chip is written.')).toBeVisible()
    for (const { name } of [maya, bo, zoe]) await expect(main(page).getByRole('listitem').filter({ hasText: name }).last()).toContainText(/Written /)
    await main(page).getByRole('button', { name: bo.name, exact: true }).click()
    await page.getByRole('button', { name: 'Not Written After All' }).click()
    await expect(page.getByText('Every chip is written.')).toHaveCount(0)
    await expect(page.getByText('This browser can’t write to a chip.', { exact: false })).toBeVisible()
    await page.getByRole('button', { name: 'Copy Address' }).click()
    await says(page, 'Address copied.')
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(`${MEMBERS}/${bo.username}`)
    await page.getByRole('button', { name: 'Mark as Written' }).click()
    await expect(page.getByText('Every chip is written.')).toBeVisible()
    // One that is lost, or was not written after all.
    await main(page).getByRole('button', { name: maya.name, exact: true }).click()
    await page.getByRole('button', { name: 'Not Written After All' }).click()
    await expect(page.getByText('Every chip is written.')).toHaveCount(0)
    await page.reload()
    await expect(main(page)).toContainText(new RegExp(`Next card\\s*${maya.name}`))
  })
})

test.describe('a tray', () => {
  test('is put right by counting the lines on a card, for everybody, and two at once do not undo each other', async ({ browser }) => {
    test.setTimeout(240_000)
    // One that no other test here prints in.
    const tray = 'canon-j'
    const [olu, pat] = [await officer(browser), await officer(browser, `Pat ${letters()}`)]
    const maya = await somebody(browser, `Maya ${letters()}`)
    const batch = await made(olu.page, [maya], { kind: 'Tray', tray })
    const { page } = olu
    const backOf = async (whose: Page) => {
      await whose.goto(`/tags/${batch}`)
      return (await pagesOf((await downloaded(whose, 'Download PDF')).bytes))[1]
    }
    const before = inkIn(await backOf(page))!
    // Open since before anybody checked the tray.
    const open = await page.context().newPage()
    await open.goto(`/tags/${batch}`)
    await expect(main(open)).toContainText('Check the position first.')
    // Nobody has printed in it yet: said over the steps, there and on the page to print from.
    await expect(main(page)).toContainText(/Check the position first\.\s*It takes one card for each place in the tray\./)
    await page.goto(`/tags/${batch}/print`)
    await expect(page.getByRole('link', { name: 'Check the Position' })).toHaveAttribute('href', `/tags/trays/${tray}/for/${batch}/print`)
    await page.goto(`/tags/${batch}`)
    await page.getByRole('link', { name: 'Check the Position' }).click()
    await expect(page).toHaveURL(`/tags/trays/${tray}/for/${batch}`)
    await expect(main(page)).toContainText('Then download the check card again and print that one, to see that it is right.')
    await pat.page.goto(`/tags/trays/${tray}`)
    await expect(main(page)).toContainText('Nobody has checked the position on this tray yet.')
    await expect(main(page)).toContainText('Put a card in every place of the tray. Spoiled ones will do, as their edges are white.')

    // A printer that prints everything 1.75 mm too far left and 0.95 mm too far up: each card is that much further right and down in what it gets.
    const off = (card: Box): Box => ({ ...card, left: card.left + 1.75, top: card.top + 0.95 })
    const { cards } = cardsIn(tray)
    const checkCard = async (which?: 'last') => (await pagesOf((await downloaded(page, 'Download Check Card', which)).bytes))[0]
    /** The words that send somebody for another card have the button for it right under them. */
    const hasButton = async (whose: Page, words: string) => {
      const [said, button] = [await whose.getByText(words).last().boundingBox(), await whose.getByRole('button', { name: 'Download Check Card' }).last().boundingBox()]
      expect(await whose.getByRole('button', { name: 'Download Check Card' }).count()).toBeGreaterThan(1)
      const under = button!.y - said!.y - said!.height
      expect(under, words).toBeGreaterThanOrEqual(0)
      expect(under, words).toBeLessThan(200)
    }
    const seen = async () => linesOn(await checkCard(), off(cards[0]))
    /** From where to where there are letters in a row at the foot of the first card, which is moved so far: the edge's name, or over it the position. */
    const written = (printed: Printed, up: number, by = { right: 0, down: 0 }) => {
      const card = { left: cards[0].left + by.right, top: cards[0].top + by.down }
      const ink = inkIn(printed, { left: card.left + 3.5, top: card.top + cards[0].height - 3.8 - up, width: cards[0].width - 7, height: 4.4 })!
      return [ink.left - card.left, ink.right - card.left]
    }
    const old = await checkCard()
    const count = async (whose: Page, lines: Record<'left' | 'right' | 'top' | 'bottom', number>) => {
      const boxes = whose.getByRole('group', { name: 'How many red lines are on the card?' })
      for (const [side, many] of Object.entries(lines)) await boxes.getByLabel(side[0].toUpperCase() + side.slice(1), { exact: true }).fill(String(many))
      await whose.getByRole('button', { name: 'Correct the Position' }).click()
    }
    const counted = await seen()
    expect(counted).toMatchObject({ left: 2, top: 3 })
    await count(page, counted)
    await expect(page.getByRole('status').filter({ hasText: 'Moved 1.5 mm to the right. Moved 0.75 mm down. Download the check card again, and print that one: the file from before still has the old position. Download your name tags again, too.' })).toBeVisible()
    await expect(main(page)).toContainText('Saved now: 1.5 mm to the right, 0.75 mm down')
    await expect(main(page)).toContainText('The line “Position” on a card says which position it was printed for.')
    await hasButton(page, 'Download the check card again, and print that one')
    // The file from before is another than the one that is made now, which says for which position it is, and so does the page to print from.
    const now = await checkCard('last')
    const [edges, positions] = [4.5, 9].map((up) => [written(old, up), written(now, up, { right: 1.5, down: 0.75 })])
    for (const at of [0, 1]) expect(Math.abs(edges[0][at] - edges[1][at])).toBeLessThan(0.2)
    expect(Math.abs(positions[0][0] - positions[1][0]) + Math.abs(positions[0][1] - positions[1][1])).toBeGreaterThan(2)
    const onPaper = await page.context().newPage()
    await onPaper.goto(`/tags/trays/${tray}/print`)
    expect((await wordsOf(await onPaper.pdf({ preferCSSPageSize: true }))).flat().map(({ text }) => text).join(' ')).toContain('Position: 1.5 mm to the right, 0.75 mm down')
    // Back to the tags that were to be printed.
    await page.getByRole('link', { name: 'Back to the Name Tags' }).click()
    await expect(page).toHaveURL(`/tags/${batch}`)
    const after = inkIn(await backOf(page))!
    for (const [side, by] of [['left', 1.5], ['right', 1.5], ['top', 0.75], ['bottom', 0.75]] as const) expect(Math.abs(after[side] - before[side] - by), side).toBeLessThan(0.1)
    await expect(page.getByText('Check the position first.')).toHaveCount(0)
    // In the tab from before, the tray is asked for again for the PDF. With no answer it is as it was there, and nothing is said of that.
    await open.route('**/nametagtrays', (route) => route.abort())
    const inOpen = async () => inkIn((await pagesOf((await downloaded(open, 'Download PDF')).bytes))[1])!
    expect(await inOpen()).toEqual(before)
    await expect(main(open)).toContainText('Check the position first.')
    await expect(open.getByText('The file could not be made.')).toHaveCount(0)
    await open.unroute('**/nametagtrays')
    expect(await inOpen()).toEqual(after)
    await expect(open.getByText('Check the position first.')).toHaveCount(0)
    await expect(open.getByRole('button', { name: 'Download PDF' })).toBeFocused()
    // As good as it can be counted, once more: what was typed the first time isn't there to be added again.
    await page.goto(`/tags/trays/${tray}`)
    const again = await seen()
    expect(Math.min(...Object.values(again))).toBe(4)
    await count(page, again)
    await expect(page.getByText('The position is right. Nothing was moved.')).toBeVisible()

    // The other one has the page from before, and counted on a card from before: nothing is moved twice.
    await count(pat.page, counted)
    await expect(main(pat.page)).toContainText('Somebody has just changed this tray, so nothing was moved. Download the check card again, print that one, and count once more: the file from before has an old position.')
    await expect(main(pat.page)).toContainText('Saved now: 1.5 mm to the right, 0.75 mm down')
    await hasButton(pat.page, 'Download the check card again, print that one')
    await expect(pat.page.getByLabel('Left', { exact: true })).toHaveValue('2')
    // A card that was printed smaller, one that is far off, and a box with nothing in it.
    await count(pat.page, { left: 3, right: 3, top: 4, bottom: 4 })
    await expect(pat.page.getByText('Nothing was moved, as the card was printed at another size. Choose 100% in the printer’s settings, and print the same file again.')).toBeVisible()
    await pat.page.getByLabel('Top', { exact: true }).fill('')
    await pat.page.getByRole('button', { name: 'Correct the Position' }).click()
    await expect(pat.page.getByText('Enter 0 to 6 for each side.')).toHaveCount(1)
    expect((await api(page, 'get', 'nametagtrays')).body.items.find(({ metadata }: { metadata: { name: string } }) => metadata.name === tray).spec.move).toEqual({ right: 1.5, down: 0.75 })

    // By hand, which way is a choice and nothing is below zero. As close to what was typed as cards and printers are.
    await page.getByRole('button', { name: 'Move It Yourself' }).click()
    await expect(page.getByRole('radio', { name: 'To the right' })).toBeChecked()
    const [across, along] = [page.getByRole('group', { name: 'Left or right' }), page.getByRole('group', { name: 'Up or down' })]
    await expect(across.getByLabel('How Far')).toHaveValue('1.5')
    await across.getByLabel('How Far').fill('0.3')
    await along.getByRole('radio', { name: 'Up' }).check()
    await along.getByLabel('How Far').fill('0.5')
    await page.getByRole('button', { name: 'Save Position' }).click()
    await says(page, 'The position is saved.')
    await expect(main(page)).toContainText('Saved now: 0.25 mm to the right, 0.5 mm up')
    await expect(page.getByRole('status').filter({ hasText: 'Download the check card again, and print that one: the file from before still has the old position. Download your name tags again, too.' })).toBeVisible()
    await hasButton(page, 'Download the check card again, and print that one')
    await pat.page.getByRole('button', { name: 'Move It Yourself' }).click()
    await pat.page.getByRole('group', { name: 'Left or right' }).getByLabel('How Far').fill('2')
    await pat.page.getByRole('button', { name: 'Save Position' }).click()
    await expect(main(pat.page)).toContainText('Somebody has just changed this tray, so nothing was saved.')
    await expect(main(pat.page)).toContainText('Saved now: 0.25 mm to the right, 0.5 mm up')
    await expect(pat.page.getByRole('group', { name: 'Left or right' }).getByLabel('How Far')).toHaveValue('2')
    // From the browser's own window as well.
    const last = inkIn(await backOf(pat.page))!
    for (const [side, by] of [['left', 0.25], ['right', 0.25], ['top', -0.5], ['bottom', -0.5]] as const) expect(Math.abs(last[side] - before[side] - by), side).toBeLessThan(0.1)
    await pat.page.goto(`/tags/${batch}/print`)
    const printed = inkIn((await pagesOf(await pat.page.pdf({ preferCSSPageSize: true })))[1])!
    for (const side of ['left', 'top', 'right', 'bottom'] as const) expect(Math.abs(printed[side] - last[side]), side).toBeLessThan(APART)
  })

  test('is put right without JavaScript as well, and counts as checked where it was right all along', async ({ browser }) => {
    test.setTimeout(150_000)
    // Another that no other test here prints in.
    const tray = 'canon-j-alternate'
    const olu = await officer(browser)
    const options: BrowserContextOptions = { storageState: await olu.page.context().storageState(), javaScriptEnabled: false }
    const page = await (await browser.newContext(options)).newPage()
    await page.goto(`/tags/trays/${tray}`)
    await page.locator('noscript a').click()
    await expect(page).toHaveURL(`/tags/trays/${tray}/print`)
    // From tags that are to be printed in it, the way leads back to them, also after something is counted.
    const batch = await made(olu.page, [await somebody(browser, `Maya ${letters()}`)], { kind: 'Tray', tray })
    const at = `/tags/trays/${tray}/for/${batch}`
    await page.goto(at)
    await page.locator('noscript a').click()
    await expect(page).toHaveURL(`${at}/print`)
    await page.getByRole('link', { name: 'Back to the Name Tags' }).click()
    await expect(page).toHaveURL(`/tags/${batch}/print`)
    await page.getByRole('link', { name: 'Check the Position' }).click()
    await expect(page).toHaveURL(`${at}/print`)
    await expect(main(page)).toContainText('Nobody has checked the position on this tray yet.')
    await expect(main(page)).toContainText('Then print this page again, to see that it is right.')
    // The same card as in the PDF, as near as a browser prints it.
    const { paper, cards } = cardsIn(tray)
    const pages = await pagesOf(await page.pdf({ preferCSSPageSize: true }))
    expect(pages).toHaveLength(1)
    expect(Math.abs(pages[0].width - paper.width)).toBeLessThan(0.4)
    for (const card of cards) expect(linesOn(pages[0], { ...card, left: card.left + 1.1, top: card.top - 0.4 })).toMatchObject({ left: 3, right: expect.any(Number), top: expect.any(Number) })
    await page.getByRole('button', { name: 'It Is Right as It Is' }).click()
    await expect(page).toHaveURL(`${at}/print`)
    await expect(main(page)).toContainText('The position is right. Nothing was moved.')
    await expect(main(page)).toContainText('Saved now: nothing is moved')
    await expect(main(page)).toContainText('The line “Position” on a card says which position it was printed for.')
    const other = await (await browser.newContext(options)).newPage()
    await other.goto(`/tags/trays/${tray}/print`)
    await page.getByLabel('Left', { exact: true }).fill('3')
    await page.getByLabel('Bottom', { exact: true }).fill('2')
    await page.getByRole('button', { name: 'Correct the Position' }).click()
    await expect(main(page)).toContainText('Moved 0.75 mm to the right. Moved 1.5 mm up. Print this page again to see that it is right. Open the page with your name tags again, too.')
    await expect(main(page)).toContainText('Saved now: 0.75 mm to the right, 1.5 mm up')
    // Where each side is on the card is where its box is, in a language that is read from the right as well.
    await page.context().addCookies([{ name: 'locale', value: 'ar', domain: 'localhost', path: '/' }])
    await page.goto(`/tags/trays/${tray}/print`)
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
    const [leftBox, rightBox] = [await page.locator('input[name=left]').boundingBox(), await page.locator('input[name=right]').boundingBox()]
    expect(leftBox!.x + leftBox!.width).toBeLessThan(rightBox!.x)
    await page.context().addCookies([{ name: 'locale', value: 'en', domain: 'localhost', path: '/' }])
    // From before that, by somebody else; and from another site, which has nothing kept and nothing said.
    await other.getByLabel('Left', { exact: true }).fill('3')
    await other.getByRole('button', { name: 'Correct the Position' }).click()
    await expect(main(other)).toContainText('Somebody has just changed this tray, so nothing was moved. Print this page again, and count once more.')
    await expect(main(other)).toContainText('Saved now: 0.75 mm to the right, 1.5 mm up')
    const elsewhere = await page.request.post(`/tags/trays/${tray}/count`, { form: { left: 2, right: 4, top: 4, bottom: 4 }, headers: { 'sec-fetch-site': 'cross-site' }, maxRedirects: 0 })
    expect([elsewhere.status(), elsewhere.headers()['set-cookie']]).toEqual([303, undefined])
    await page.reload()
    await expect(main(page)).toContainText('Saved now: 0.75 mm to the right, 1.5 mm up')
    // With JavaScript the same tray is as it was put right here.
    await olu.page.goto(`/tags/trays/${tray}`)
    await expect(main(olu.page)).toContainText('Saved now: 0.75 mm to the right, 1.5 mm up')
    await olu.page.getByRole('button', { name: 'It Is Right as It Is' }).click()
    await expect(olu.page.getByText('The position is right. Nothing was moved.')).toBeVisible()
  })

  test('has a card to check it with, whose black line is on the edge of every card', async ({ browser }) => {
    test.setTimeout(180_000)
    const { page } = await officer(browser)
    for (const tray of TRAYS) {
      // Moved by other tests, and so by the time that this one gets there.
      if (tray.startsWith('canon-j')) continue
      await page.goto(`/tags/trays/${tray}`)
      const { bytes, called } = await downloaded(page, 'Download Check Card')
      expect(called).toBe(`check-${tray}.pdf`)
      const { paper, cards } = cardsIn(tray)
      const pages = await pagesOf(bytes)
      expect(pages, tray).toHaveLength(1)
      expect([pages[0].width, pages[0].height].map((side) => side.toFixed(1)), tray).toEqual([paper.width, paper.height].map((side) => side.toFixed(1)))
      for (const { left, top, width, height } of cards) {
        // Across the middle of each edge, a little of it: the line is where the card ends, and as far on either side of it.
        const [middle, beside] = [left + width / 2 + 8, top + height / 2 + 8]
        for (const [edge, part] of [[left, { left: left - 0.35, top: beside, width: 0.7, height: 0.5 }], [left + width, { left: left + width - 0.35, top: beside, width: 0.7, height: 0.5 }], [top, { left: middle, top: top - 0.35, width: 0.5, height: 0.7 }], [top + height, { left: middle, top: top + height - 0.35, width: 0.5, height: 0.7 }]] as const) {
          const ink = inkIn(pages[0], part)!
          const center = part.width > part.height ? (ink.left + ink.right) / 2 : (ink.top + ink.bottom) / 2
          expect(Math.abs(center - edge), `${tray}: a line at ${edge.toFixed(1)}`).toBeLessThan(0.12)
        }
      }
      // As many red lines on every card as are asked for, where it is printed right.
      for (const card of cards) for (const [side, many] of Object.entries(linesOn(pages[0], card))) expect(many, `${tray}: ${side}`).toBe(4)
    }
  })

  test('of their own is measured in inches or in millimeters, and prints where they said', async ({ browser }) => {
    test.setTimeout(120_000)
    const { page } = await officer(browser)
    const maya = await somebody(browser, `Maya ${letters()}`)
    await page.goto('/tags')
    await pick(page, maya.name, [maya])
    await choose(page, 'Cards, in a printer’s tray', { tray: 'A tray of our own' })
    await page.getByRole('button', { name: 'Make Name Tags' }).click()
    await expect(page.getByText('Measure this tray first.')).toBeVisible()
    await page.getByRole('link', { name: 'Set Up This Tray' }).click()
    await expect(page.getByRole('heading', { name: 'A tray of our own' })).toBeVisible()
    await expect(page.getByRole('radio', { name: 'Inches' })).toBeChecked()
    const save = page.getByRole('button', { name: 'Save Tray' })
    await save.click()
    await expect(page.getByText('Enter 2.4 in to 19.7 in.')).toHaveCount(2)
    await expect(page.getByText('Enter a number.')).toHaveCount(4)
    await page.getByLabel('Paper Width').fill('5')
    await page.getByLabel('Paper Height').fill('5')
    await page.getByLabel('Number of Cards').fill('1')
    await page.getByLabel('Number of Cards').blur()
    await page.getByLabel('From the Left').fill('2')
    await page.getByLabel('From the Top').fill('1.5')
    await save.click()
    await expect(page.getByText('This card is not all on the paper.')).toHaveCount(1)
    await expect(page.getByLabel('From the Left')).toHaveValue('2')
    // Nor over another one, where two would be printed on the same card.
    await page.getByLabel('Number of Cards').fill('2')
    await page.getByLabel('Number of Cards').blur()
    for (const [at, [left, top]] of [['0.5', '0.5'], ['1.5', '1']].entries()) {
      await page.getByLabel('From the Left').nth(at).fill(left)
      await page.getByLabel('From the Top').nth(at).fill(top)
    }
    await save.click()
    await expect(page.getByText('This card lies over another one.')).toHaveCount(1)
    await page.getByLabel('Number of Cards').fill('1')
    await page.getByLabel('Number of Cards').blur()
    await page.getByLabel('From the Left').fill('2')
    await page.getByLabel('From the Top').fill('1.5')
    await page.getByRole('radio', { name: 'Millimeters' }).check()
    await expect(page.getByLabel('Paper Width')).toHaveValue('127')
    await expect(page.getByLabel('From the Top')).toHaveValue('38.1')
    await page.getByLabel('From the Left').fill('20')
    await save.click()
    await says(page, 'The tray is saved.')
    await expect(page.getByRole('heading', { name: 'Check the position' })).toBeVisible()
    // Back to whom it was for, who are still picked.
    await main(page).getByRole('link', { name: 'Name tags' }).click()
    await expect(main(page)).toContainText(`1 picked: ${maya.name}`)
    await expect(page.getByRole('combobox', { name: 'Tray' })).toContainText('A tray of our own')
    await make(page)
    const pages = await pagesOf((await downloaded(page, 'Download PDF')).bytes)
    const card = { left: 20, top: 38.1, width: 85.725, height: 53.975 }
    expect(pages.map(({ width, height }) => [width, height].map(Math.round))).toEqual([[127, 127], [127, 127]])
    for (const one of pages) withinCards(one, [card], 1, 'in a tray of their own')
    expect(codeIn(pages[1], card)).toBe(`${MEMBERS}/${maya.username}`)
    // It is there for the next one, and there is no other.
    await page.goto('/tags/trays/canon-l')
    await expect(page.getByText('There is no such tray.')).toBeVisible()
  })
})

test('nothing moves and nothing runs past the window on the pages for name tags, in every width and in long words', async ({ browser }) => {
  test.setTimeout(300_000)
  const last = letters()
  const olu = await officer(browser)
  // One with a color, which has more to say of itself wherever it is.
  const whose = [await somebody(browser, `Maximiliana Featherstonehaugh-Cholmondeley ${last}`, { roles: ['Garden Committee'] }), await somebody(browser, `Maya ${last}`), await somebody(browser, `Bo ${last}`)]
  const [cards, pictures] = [await made(olu.page, whose), await made(olu.page, whose, { kind: 'Pictures' })]
  const out = await made(olu.page, whose)
  await whose[2].page.request.patch('/api/v1alpha1/accounts/me', { data: { spec: { preferredName: `Bodil ${last}` } } })
  await giveRoles(whose[1].page, [], 'lapsed')
  for (const path of ['/tags', `/tags/${cards}`, `/tags/${pictures}`, `/tags/${out}/print`, '/tags/trays/canon-m', '/tags/trays/canon-m/print', '/tags/trays/own']) {
    // The last as wide as a phone, with the text twice as large.
    for (const [language, width, margin, scale = 1] of [['en', 390, 24], ['en', 768, 32], ['en', 1500, 40], ['de', 320, 24], ['ru', 390, 24], ['ar', 390, 24], ['ar', 1100, 40], ['ur', 1500, 40], ['en', 320, 24, 2]] as const) {
      const page = await olu.page.context().newPage()
      await (await page.context().newCDPSession(page)).send('Page.setFontSizes', { fontSizes: { standard: 16 * scale, fixed: 13 * scale } })
      await page.setViewportSize({ width, height: 900 })
      await page.addInitScript(() => {
        const shifts: number[] = []
        Object.assign(window, { shifts })
        new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) shifts.push((entry as unknown as { value: number }).value)
        }).observe({ type: 'layout-shift', buffered: true })
      })
      // A font that was not there yet makes words wider or narrower on every page. So they are kept back until it is known what this one does by itself, however busy the machine is.
      const { promise: known, resolve: letFontsCome } = Promise.withResolvers<void>()
      await page.route('**/*.woff2*', async (route) => {
        await known
        await route.continue()
      })
      await page.context().addCookies([{ name: 'locale', value: language, domain: 'localhost', path: '/' }])
      await page.goto(path, { waitUntil: 'domcontentloaded' })
      await expect(page.locator('html')).toHaveAttribute('lang', language)
      await expect(page.locator('main [aria-busy=true]')).toHaveCount(0)
      await takenOver(page)
      await page.waitForTimeout(300)
      const shifted = await page.evaluate(() => (window as unknown as { shifts: number[] }).shifts.reduce((sum, one) => sum + one, 0))
      letFontsCome()
      await loaded(page)
      const { over, end, start, cut } = await page.evaluate(() => {
        const root = document.documentElement
        const main = document.querySelector('main')!
        const { left, right } = main.getBoundingClientRect()
        return {
          over: root.scrollWidth - root.clientWidth,
          end: Math.round(document.body.getBoundingClientRect().right - right),
          start: Math.round(left),
          // Nor past the page's own margin, which is not seen as running past the window.
          cut: [...main.querySelectorAll('*')].filter((one) => one.getBoundingClientRect().width > 1 && (one.getBoundingClientRect().right > right + 2 || one.getBoundingClientRect().left < left - 2)).map((one) => `${one.tagName} ${one.textContent?.slice(0, 40)}`),
        }
      })
      const where = `${path.replace(/[\da-f-]{36}/, '…')} in ${language} at ${width} px${scale === 2 ? ', in large text' : ''}`
      expect(over, `${where} runs past the window`).toBeLessThanOrEqual(0)
      expect(cut, `${where} runs past its margin`).toEqual([])
      if (width < 1360 && scale === 1) expect(language === 'ar' || language === 'ur' ? start : end, where).toBe(margin)
      expect(shifted, `${where} moves`).toBeLessThan(0.02)
      await page.close()
    }
  }
})
