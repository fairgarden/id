import { readFileSync } from 'node:fs'
import path from 'node:path'
import { inflateSync } from 'node:zlib'
import jsQR from 'jsqr'
import { getDocument, OPS, type PDFDocumentProxy, type PDFPageProxy } from 'pdfjs-dist/legacy/build/pdf.mjs'
import { describe, expect, it } from 'vitest'
import { APART, checkOf, INSIDE } from '@fairgarden/id/lib/tag/check'
import { countedFrom, moveFrom, SIDES, type Counted } from '@fairgarden/id/lib/tag/counted'
import { directionOf, fit, heldTogether } from '@fairgarden/id/lib/tag/fit'
import { LANGUAGES } from '@fairgarden/id/lib/languages'
import { returnPageOf } from '@fairgarden/id/lib/pages'
import { bytesOnChip, CHIP_ROOM, fitsOnChip } from '@fairgarden/id/lib/tag/chip'
import { colorCalled, groundOf, TAG_COLORS } from '@fairgarden/id/lib/tag/colors'
import { lengthIn } from '@fairgarden/id/lib/tag/length'
import { checkPage, laidOut, tagPages } from '@fairgarden/id/lib/tag/page'
import { onSheet, toFold } from '@fairgarden/id/lib/tag/paper'
import { pdfOf } from '@fairgarden/id/lib/tag/pdf'
import { pictureOf, pngOf, sumOf, type Picture } from '@fairgarden/id/lib/tag/picture'
import { qrOf } from '@fairgarden/id/lib/tag/qr'
import { backOf, frontOf, inWords, overEdges, type Mark, type Side, type Tag } from '@fairgarden/id/lib/tag/side'
import { BLEED, INCH, MARGIN, TAG_SIZES, TAGS_A_PAGE, toDots } from '@fairgarden/id/lib/tag/size'
import { placesIn, TRAY_NAMES, TRAYS, trayOf, type Layout, type Place } from '@fairgarden/id/lib/tag/trays'
import { zipOf } from '@fairgarden/id/lib/tag/zip'

const toMillimeters = (points: number) => (points / 72) * INCH

/** The layouts as the owner's own tool drew them, apart from what the app makes of them. */
const drawn = JSON.parse(readFileSync(path.join(import.meta.dirname, 'helpers', 'trays.json'), 'utf8')) as {
  trays: Record<string, { paper: [number, number]; cards: { left: number; top: number; lies: string }[] }>
}

const TAG: Tag = { name: 'Maya O.', role: null, since: 'Member since March 2019', address: 'https://members.acme.org/maya-o', organization: 'Acme Community Garden', emblem: null, color: 'White' }
/** As long as committees are called. */
const ROLE = 'Grievance and Accessibility Committee'
const words = (side: Side) => side.marks.filter((mark) => mark.is === 'words')
type Words = Extract<Mark, { is: 'words' }>

/** Names from three letters to the longest there can be. */
const NAMES = {
  short: 'Bo L',
  usual: 'Maya O.',
  long: 'Maximiliana Wolfeschlegelsteinhausen',
  longest: 'Maria José '.repeat(18).trim().slice(0, 200),
  unbroken: 'W'.repeat(200),
  arabic: 'محمد عبد الرحمن',
  longestArabic: 'عبد الرحمن '.repeat(18).trim(),
  urdu: 'محمد اقبال صدیقی',
  chinese: '李伟',
  longestChinese: '李'.repeat(200),
  bengali: 'রহিমা খাতুন',
}

describe('words on a tag', () => {
  it('are as large as all of them fit, whatever the name', () => {
    for (const [which, name] of Object.entries(NAMES)) {
      const { lines, tall, leading } = fit(heldTogether(name), { width: 75, height: 27, most: 17 })
      expect(lines.length * leading, which).toBeLessThanOrEqual(27)
      expect(lines.join('').replace(/\s/g, ''), which).toBe(name.replace(/\s/g, ''))
      expect(tall, which).toBeGreaterThanOrEqual(1)
    }
    const tall = (name: string) => fit(heldTogether(name), { width: 75, height: 27, most: 17 }).tall
    expect(tall('Maya O.')).toBeGreaterThanOrEqual(12)
    expect(tall('李伟')).toBe(17)
    expect(tall('Maximiliana Wolfeschlegelsteinhausen')).toBeLessThan(tall('Maya O.'))
    // Small, before a word is broken over two lines; and a line can end after a hyphen.
    expect(fit('Maximiliana Wolfeschlegelsteinhausen', { width: 75, height: 27, most: 17 }).lines).toEqual(['Maximiliana', 'Wolfeschlegelsteinhausen'])
    expect(tall('Oswald Featherstonehaugh-Cholmondeley')).toBeGreaterThan(tall('Oswald FeatherstonehaughCholmondeley'))
    // Vowels beside their letter take room, and lines of letters with signs over and under them take more of it.
    expect(tall('রহিমা খাতুন')).toBeLessThan(tall('Rahima Khatun'))
    const apart = (name: string) => (({ tall, leading }) => leading / tall)(fit(name, { width: 75, height: 27, most: 17 }))
    expect(apart('রহিমা খাতুন')).toBeGreaterThan(apart('Rahima Khatun'))
    expect(apart('محمد اقبال صدیقی')).toBeGreaterThan(apart('محمد عبد الرحمن'))
    expect(apart('Renée')).toBeCloseTo(apart('Renee'))
  })

  it('never leave one initial alone on a line', () => {
    const held = (name: string) => heldTogether(name).replaceAll('\u00A0', '_')
    expect(held('Maya O.')).toBe('Maya_O.')
    expect(held('J. Okafor')).toBe('J._Okafor')
    expect(held('Mary J. Watson Lee')).toBe('Mary_J. Watson Lee')
    expect(held('J. R. R. Tolkien')).toBe('J._R._R. Tolkien')
    expect(held('Samuel L. K. Okafor')).toBe('Samuel L._K. Okafor')
    expect(held('রহিমা খ.')).toBe('রহিমা_খ.')
    expect(held('Maya Ortiz')).toBe('Maya Ortiz')
  })

  it('go the way that they start, and an address breaks where it can be read', () => {
    expect(['Maya', 'محمد', '李伟', '2019 مارس', 'Maya محمد', ''].map(directionOf)).toEqual(['ltr', 'rtl', 'ltr', 'rtl', 'ltr', 'ltr'])
    const address = inWords(`https://acme.org/members/${encodeURIComponent('maria-josé-de-la-cruz')}`)
    expect(address).toBe('acme.org/members/maria-josé-de-la-cruz')
    const { lines } = fit(address, { width: 40, height: 20, most: 4, parts: 'address' })
    expect(lines.length).toBeGreaterThan(1)
    expect(lines.join('')).toBe(address)
    for (const line of lines.slice(0, -1)) expect(line).toMatch(/[/-]$/)
  })
})

describe('the sides of a tag', () => {
  it('are of a card’s size, with nothing that is read within an eighth of an inch of the edge', () => {
    expect([TAG_SIZES.Card.width, TAG_SIZES.Card.height].map((side) => side / INCH)).toEqual([3.375, 2.125])
    expect([toDots(TAG_SIZES.Card.width), toDots(TAG_SIZES.Card.height)]).toEqual([2025, 1275])
    const emblem = { address: '/brand/x.svg', width: 40, height: 40, hasName: false }
    for (const size of ['Card', 'Neck'] as const) {
      for (const name of Object.values(NAMES)) {
        for (const fromRight of [false, true]) {
          for (const over of [{}, { since: null }, { role: ROLE, color: 'Red' as const }, { role: 'Arbeitsgemeinschaftsversammlung '.repeat(4).trim(), since: null, color: 'Blue' as const }, { emblem }, { emblem: { ...emblem, width: 400, hasName: true } }, { organization: 'The Friends of the Upper East Side and Yorkville Community Gardens Association of New York City Inc' }]) {
            const address = `https://members.acme.org/${encodeURIComponent(name.toLowerCase().replaceAll(' ', '-'))}`
            const tag = { ...TAG, name, address, ...over }
            for (const side of [frontOf(tag, size, fromRight), backOf(tag, 'Scan the code, or go to', size)]) {
              expect([side.width, side.height]).toEqual([TAG_SIZES[size].width, TAG_SIZES[size].height])
              const say = `${size} ${name.slice(0, 12)} ${fromRight} ${JSON.stringify(over).slice(0, 30)}`
              for (const mark of side.marks) {
                const box = boxOf(mark)
                expect(Math.min(box.left, side.width - box.right), say).toBeGreaterThanOrEqual(MARGIN - 0.01)
                expect(Math.min(box.top, side.height - box.bottom), `${say} ${mark.is}`).toBeGreaterThanOrEqual(MARGIN - 0.05)
              }
            }
          }
        }
      }
    }
  })

  /** Where a mark is: letters stand 0.95 over their line at most, and hang 0.3 under it. */
  const boxOf = (mark: Mark) => {
    if (mark.is === 'box' || mark.is === 'picture') return { left: mark.x, right: mark.x + mark.width, top: mark.y, bottom: mark.y + mark.height }
    if (mark.is === 'shape') {
      const across = Number(/h1v1h-1z/.test(mark.path) ? Math.max(...[...mark.path.matchAll(/M(\d+) (\d+)h(\d+)/g)].map(([, x, , long]) => Number(x) + Number(long))) + 4 : 0)
      return { left: mark.x, right: mark.x + across * mark.each, top: mark.y, bottom: mark.y + across * mark.each }
    }
    const left = mark.at === 'left' ? mark.x : mark.at === 'right' ? mark.x - mark.most : mark.x - mark.most / 2
    return { left, right: left + mark.most, top: mark.y - 0.75 * mark.tall, bottom: mark.y + 0.25 * mark.tall }
  }

  it('say the organization, the name and since when, from the left or the right', () => {
    const front = frontOf(TAG, 'Card', false)
    expect(words(front).map(({ text, at, x }) => [text, at, x])).toEqual([['Acme Community Garden', 'left', 5], ['Maya\u00A0O.', 'left', 5], ['Member since March 2019', 'left', 5]])
    const right = frontOf(TAG, 'Card', true)
    expect(words(right).map(({ at, x }) => [at, x])).toEqual(Array(3).fill(['right', TAG_SIZES.Card.width - 5]))
    // Without since when, the name has its room.
    const none = frontOf({ ...TAG, name: 'Ana de la Cruz Ruiz', since: null }, 'Card', false)
    const some = frontOf({ ...TAG, name: 'Ana de la Cruz Ruiz' }, 'Card', false)
    expect(words(none)[1].tall).toBeGreaterThan(words(some)[1].tall)
    // A logo that has the name in it says it.
    const emblem = { address: '/brand/x.svg', width: 400, height: 40, hasName: true }
    expect(words(frontOf({ ...TAG, emblem }, 'Card', false)).map(({ text }) => text)).toEqual(['Maya\u00A0O.', 'Member since March 2019'])
  })

  it('say what the color is for under the name, over since when, and give the name what is left', () => {
    const front = frontOf({ ...TAG, role: 'Treasurer', color: 'Orange' }, 'Card', false)
    expect(words(front).map(({ text }) => text)).toEqual(['Acme Community Garden', 'Maya\u00A0O.', 'Treasurer', 'Member since March 2019'])
    expect(front.ground).toBe(groundOf('Orange'))
    expect(backOf({ ...TAG, color: 'Orange' }, 'Scan the code, or go to', 'Card').ground).toBe(front.ground)
    // One line of a tag is under the one before it, whichever there are.
    for (const over of [{ role: ROLE }, { role: ROLE, since: null }, { role: null }, { role: 'لجنة العضوية' }]) {
      for (const size of ['Card', 'Neck'] as const) {
        const lines = words(frontOf({ ...TAG, ...over, name: NAMES.long, color: 'Red' }, size, true))
        for (const [at, { y, tall }] of lines.entries()) if (at > 0) expect(y - 0.75 * tall, `${size} ${lines[at].text}`).toBeGreaterThan(lines[at - 1].y + 0.2 * lines[at - 1].tall)
        expect(Math.min(...lines.map(({ tall }) => tall)), JSON.stringify(over)).toBeGreaterThanOrEqual(2.5)
      }
    }
    // A color that every member has is for no role, and white has nothing to say.
    expect(words(frontOf({ ...TAG, color: 'Purple' }, 'Card', false))).toEqual(words(frontOf(TAG, 'Card', false)))
    expect(frontOf(TAG, 'Card', false)).not.toHaveProperty('ground')
  })

  it('have as much over the code as under the address', () => {
    for (const size of ['Card', 'Neck'] as const) {
      const { marks, height } = backOf(TAG, 'Scan the code, or go to', size)
      const [code, ...lines] = marks.map(boxOf)
      // The code has its own white edge, and a line of words stands in the middle of its room.
      expect(Math.abs(code.top - (height - Math.max(...lines.map(({ bottom }) => bottom)))), size).toBeLessThan(1.5)
    }
  })

  it('have a code whose squares are whole dots, that reads back as the address, with some of it worn off', () => {
    const readBack = (path_: string, across: number, cover?: (x: number, y: number) => boolean) => {
      const dark = new Set<string>()
      for (const [, x, y, long] of path_.matchAll(/M(\d+) (\d+)h(\d+)v1h-\d+z/g)) for (let at = 0; at < Number(long); at += 1) dark.add(`${Number(x) + at} ${y}`)
      const scale = 5
      const pixels = new Uint8ClampedArray((across * scale) ** 2 * 4)
      for (let row = 0; row < across * scale; row += 1) {
        for (let column = 0; column < across * scale; column += 1) {
          const [x, y] = [Math.floor(column / scale), Math.floor(row / scale)]
          const value = cover?.(x, y) || !dark.has(`${x} ${y}`) ? 255 : 0
          pixels.set([value, value, value, 255], (row * across * scale + column) * 4)
        }
      }
      return jsQR(pixels, across * scale, across * scale)?.data
    }
    for (const username of ['maya-o', '李伟', 'maximiliana-wolfeschlegelsteinhausen', `${'maria-'.repeat(20)}ruiz`, 'محمد-عبد-الرحمن']) {
      const address = `https://members.acme.org/${encodeURIComponent(username)}`
      const { marks } = backOf({ address, color: 'White' }, 'Scan the code, or go to', 'Card')
      const code = marks.find((mark) => mark.is === 'shape')!
      const across = qrOf(address, Infinity).across
      expect((code.each / INCH) * 600, username).toBeCloseTo(Math.round((code.each / INCH) * 600), 6)
      if (username.length < 40) expect(code.each, username).toBeGreaterThanOrEqual(0.48)
      const used = Math.max(...[...code.path.matchAll(/M(\d+) (\d+)h(\d+)/g)].map(([, x, , long]) => Number(x) + Number(long))) + 4
      expect(used).toBeLessThanOrEqual(across)
      expect(readBack(code.path, used), username).toBe(address)
    }
    // With a blot of 15% of its face, anywhere but on the corners a camera finds it by.
    const { path: code, across } = qrOf(TAG.address, Infinity)
    const places = [0.35, 0.45, 0.5, 0.55, 0.65]
    const read = places.flatMap((left) => places.map((top) => readBack(code, across, (x, y) => Math.hypot(x + 0.5 - 4 - left * (across - 8), y + 0.5 - 4 - top * (across - 8)) < Math.sqrt(0.15 / Math.PI) * (across - 8))))
    expect(read.filter((one) => one === TAG.address).length).toBeGreaterThanOrEqual(20)
  })
})

describe('the color of a tag', () => {
  const styles = (name: string) => readFileSync(path.join(import.meta.dirname, '..', 'node_modules/@fairgarden/design/utils', name), 'utf8')
  const GROUNDS = { Blue: 'tide', Green: 'meadow', Yellow: 'pollen', Orange: 'apricot', Red: 'rose', Purple: 'heather' }
  const [colors, roles] = [styles('colors.css'), styles('roles.css')]

  it('is that of a page of the design system in the light, two steps darker', () => {
    // The first of each is the light one, without what a wider screen shows.
    const lightOf = (scale: string) => new RegExp(`--${scale}: (#[0-9a-f]{6});`).exec(colors)?.[1]
    for (const [color, ground] of Object.entries(GROUNDS) as [keyof typeof GROUNDS, string][]) {
      const [, scale, step] = new RegExp(`\\[data-ground='${ground}'\\] \\{\\s*--role-ground: var\\(--([a-z]+)(\\d+)\\)`).exec(roles)!
      expect(groundOf(color), color).toBe(lightOf(`${scale}${Number(step) + 2}`))
    }
    expect(groundOf('White')).toBeUndefined()
    expect(Object.keys(GROUNDS)).toEqual(TAG_COLORS.filter((color) => color !== 'White'))
  })

  it('leaves the letters and the code easy to read, which are black', () => {
    const lightness = (hex: string) => {
      const [red, green, blue] = [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255).map((part) => (part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4))
      return 0.2126 * red + 0.7152 * green + 0.0722 * blue
    }
    const against = (hex: string) => (lightness(hex) + 0.05) / 0.05
    for (const color of TAG_COLORS.filter((one) => one !== 'White')) {
      // Twice what the smallest letters need, by the stricter rule.
      expect(against(groundOf(color)!), color).toBeGreaterThan(14.8)
      for (const mark of [frontOf({ ...TAG, color, role: ROLE }, 'Card', false), backOf({ ...TAG, color }, 'Scan the code, or go to', 'Card')].flatMap(({ marks }) => marks)) expect('color' in mark && mark.color, color).toBeFalsy()
    }
  })

  it('is white where it is called something else', () => {
    expect(['blue', 'purple', 'white', 'Blue', 'pink', '', undefined, null, 3, {}].map(colorCalled)).toEqual(['Blue', 'Purple', 'White', 'White', 'White', 'White', 'White', 'White', 'White', 'White'])
  })

  it('goes over the edges by a sixteenth of an inch, and leaves all else where it was', () => {
    for (const size of ['Card', 'Neck'] as const) {
      for (const side of [frontOf({ ...TAG, color: 'Red', role: ROLE }, size, false), backOf({ ...TAG, color: 'Red' }, 'Scan the code, or go to', size)]) {
        const over = overEdges(side)
        expect([over.width - side.width, over.height - side.height].map((more) => more / INCH)).toEqual([expect.closeTo(1 / 8), expect.closeTo(1 / 8)])
        expect(over.ground).toBe(side.ground)
        over.marks.forEach((mark, at) => {
          // Half a dot at most, so that the squares of the code are whole ones here too.
          for (const way of ['x', 'y'] as const) expect(Math.abs(mark[way] - side.marks[at][way] - BLEED)).toBeLessThan(INCH / 600)
          if (mark.is === 'shape') expect((mark.x / INCH) * 600).toBeCloseTo(Math.round((mark.x / INCH) * 600), 6)
        })
      }
      expect(overEdges(frontOf(TAG, size, false))).toEqual(frontOf(TAG, size, false))
    }
    const { width, height } = overEdges(frontOf({ ...TAG, color: 'Blue' }, 'Card', false))
    expect([width / INCH, height / INCH]).toEqual([expect.closeTo(3.5), expect.closeTo(2.25)])
    expect([toDots(width), toDots(height)]).toEqual([2100, 1350])
  })

  it('is printed over the edges of a card in every tray, wherever it is moved, and never on another card', async () => {
    const picture = await flag(28, 18)
    const colored = { front: picture, back: picture, isOver: true }
    for (const name of TRAY_NAMES) {
      const tray = TRAYS[name]
      for (const move of [{ right: 0, down: 0 }, { right: -6, down: 3 }]) {
        const places = placesIn(tray, move)
        const pages = tagPages(tray, move, tray.cards.map((_, at) => (at === 1 ? { ...colored, isOver: false } : colored)))
        for (const { printed } of pages) {
          printed.forEach(({ left, top, width, height, within, onSide }, at) => {
            const { rooms, ...card } = places[at]
            expect(onSide, name).toBe(tray.lies === 'Upright')
            // One that is white beside it is as it always was.
            if (at === 1) return expect({ left, top, width, height, within }).toEqual({ ...card, within: undefined })
            expect([card.left - left, card.top - top, left + width - card.left - card.width, top + height - card.top - card.height].map(toMillimeters), name).toEqual(Array(4).fill(expect.closeTo(BLEED)))
            expect(within, name).toEqual({ left: card.left - rooms.left, top: card.top - rooms.top, width: rooms.left + card.width + rooms.right, height: rooms.top + card.height + rooms.bottom })
            return expect(Math.min(...Object.values(rooms)), name).toBeGreaterThan(0)
          })
        }
      }
    }
  })

  it('never comes together with another where paper is cut, and marks to cut by are clear of it', () => {
    const PAPERS = { A4: [210, 297], Letter: [215.9, 279.4] }
    const linesIn = (path_: string) => [...path_.matchAll(/M([\d.]+) ([\d.]+)([hv])([\d.]+)/g)].map(([, x, y, way, long]) => ({ x: Number(x), y: Number(y), way, long: Number(long) }))
    for (const size of ['Card', 'Neck'] as const) {
      const { width, height } = TAG_SIZES[size]
      for (const count of [1, 2, 3, TAGS_A_PAGE[size]]) {
        const [front, back] = [onSheet(size, count, 'front', true), onSheet(size, count, 'back', true)]
        for (const [paper, [wide, high]] of Object.entries(PAPERS)) {
          expect(front.width, `${size} on ${paper}`).toBeLessThanOrEqual(wide - 20)
          expect(front.height, `${size} on ${paper}`).toBeLessThanOrEqual(high - 20)
        }
        expect([back.width, back.height, back.cuts]).toEqual([front.width, front.height, undefined])
        // Turned on the long edge, a back is behind its front.
        back.tags.forEach(({ x, y }, at) => expect([front.width - x - width, y]).toEqual([expect.closeTo(front.tags[at].x), expect.closeTo(front.tags[at].y)]))
        for (const [at, one] of front.tags.entries()) {
          for (const other of front.tags.slice(at + 1)) expect(Math.max(Math.abs(one.x - other.x) - width, Math.abs(one.y - other.y) - height)).toBeGreaterThanOrEqual(2 * BLEED - 0.001)
        }
        const marks = linesIn(front.cuts!)
        const edges = (starts: number[], long: number) => [...new Set(starts.flatMap((start) => [start, start + long]))].sort((one, other) => one - other)
        for (const [way, wanted] of [['v', edges(front.tags.map(({ x }) => x), width)], ['h', edges(front.tags.map(({ y }) => y), height)]] as const) {
          const there = [...new Set(marks.filter((one) => one.way === way).map((one) => (way === 'v' ? one.x : one.y)))].sort((one, other) => one - other)
          expect(there, `${size} ${count} ${way}`).toEqual(wanted.map((one) => expect.closeTo(one)))
        }
        for (const { x, y, way, long } of marks) {
          const [right, bottom] = way === 'h' ? [x + long, y] : [x, y + long]
          for (const tag of front.tags) expect(Math.max(tag.x - BLEED - right, x - tag.x - width - BLEED, tag.y - BLEED - bottom, y - tag.y - height - BLEED)).toBeGreaterThan(0.9)
          expect(Math.min(x, y, front.width - right, front.height - bottom)).toBeGreaterThanOrEqual(-0.001)
        }
      }
      const fold = toFold(size, true)
      expect(fold.width).toBeLessThanOrEqual(190)
      expect(fold.tags[1].x - fold.tags[0].x).toBeCloseTo(width)
      for (const { x, y, long } of linesIn(fold.folds)) {
        expect(x).toBeCloseTo(fold.tags[1].x)
        expect(Math.max(fold.tags[0].y - BLEED - y - long, y - fold.tags[0].y - height - BLEED)).toBeGreaterThan(0.9)
      }
      // White ones lie edge to edge, with lines around them, as they always did.
      const white = onSheet(size, TAGS_A_PAGE[size], 'front', false)
      expect(white).toEqual({ width: 2 * width + 2, height: (TAGS_A_PAGE[size] / 2) * height + 2, tags: white.tags.map((_, at) => ({ x: 1 + (at % 2) * width, y: 1 + Math.floor(at / 2) * height })) })
      expect(toFold(size, false)).toEqual({ width: 2 * (width + 1), height: height + 2, tags: [{ x: 1, y: 1 }, { x: 1 + width, y: 1 }], folds: `M${1 + width} 1v${height}` })
    }
  })
})

/** Red, with a blue square in its top left corner, so that it is seen which way it lies. */
const flag = async (width = 40, height = 24): Promise<Picture> => {
  const shown = new Uint8ClampedArray(width * height * 4)
  for (let y = 0; y < height; y += 1) for (let x = 0; x < width; x += 1) shown.set(x < width / 4 && y < height / 4 ? [0, 0, 255, 255] : [255, 0, 0, 255], (y * width + x) * 4)
  return pictureOf(shown, width, height)
}

/** What is printed on a page, by pdf.js: each picture's corners in points from the top left. */
const printedOn = async (page: PDFPageProxy) => {
  const [, , , height] = page.view
  const { fnArray, argsArray } = await page.getOperatorList()
  const found: { left: number; top: number; right: number; bottom: number; onSide: boolean }[] = []
  let at = [1, 0, 0, 1, 0, 0]
  fnArray.forEach((operation, index) => {
    if (operation === OPS.save) at = [1, 0, 0, 1, 0, 0]
    if (operation === OPS.transform) at = [...(argsArray[index] as number[])]
    if (operation === OPS.paintImageXObject) {
      const [a, b, c, d, e, f] = at
      const [xs, ys] = [[e, e + a, e + c, e + a + c], [f, f + b, f + d, f + b + d]]
      found.push({ left: Math.min(...xs), right: Math.max(...xs), top: height - Math.max(...ys), bottom: height - Math.min(...ys), onSide: a === 0 })
    }
  })
  return found
}
const opened = async (bytes: Uint8Array, look: (document: PDFDocumentProxy) => Promise<void>) => {
  const opening = getDocument({ data: bytes.slice(), verbosity: 0 })
  await look(await opening.promise)
  await opening.destroy()
}

describe('the chip', () => {
  it('has room for the address of all but the longest names, counted as it is written', () => {
    // What it is and how long, that it is a link, the address itself, and the end.
    expect(bytesOnChip('https://acme.org/maya-o')).toBe(2 + 4 + 1 + 23 + 1)
    // From here on, one and then three more to say how long it is.
    const long = (letters: number) => `https://acme.org/${'a'.repeat(letters - 17)}`
    expect([249, 250, 254, 255].map((letters) => bytesOnChip(long(letters)) - letters)).toEqual([8, 10, 10, 13])
    expect([491, 492].map((letters) => fitsOnChip(long(letters)))).toEqual([true, false])
    expect(bytesOnChip(long(491))).toBe(CHIP_ROOM)
  })
})

describe('the files', () => {
  it('are a PNG that says how large it is, and has every dot', async () => {
    const width = 7
    const shown = Uint8ClampedArray.from({ length: width * 5 * 4 }, (_, at) => (at % 4 === 3 ? 255 : (at * 37) % 256))
    const png = Buffer.from(pngOf(await pictureOf(shown, width, 5)))
    expect(png.subarray(1, 4).toString()).toBe('PNG')
    const chunks: Record<string, Buffer> = {}
    for (let at = 8; at < png.length; ) {
      const long = png.readUInt32BE(at)
      const name = png.subarray(at + 4, at + 8).toString()
      chunks[name] = png.subarray(at + 8, at + 8 + long)
      expect(png.readUInt32BE(at + 8 + long)).toBe(sumOf(png.subarray(at + 4, at + 8 + long)))
      at += 12 + long
    }
    expect([chunks.IHDR.readUInt32BE(0), chunks.IHDR.readUInt32BE(4)]).toEqual([7, 5])
    // Dots to the meter.
    expect([chunks.pHYs.readUInt32BE(0), chunks.pHYs.readUInt32BE(4), chunks.pHYs[8]]).toEqual([23622, 23622, 1])
    expect((23622 * INCH) / 1000).toBeCloseTo(600, 1)
    const rows = inflateSync(chunks.IDAT)
    const line = width * 3 + 1
    const back = Array.from({ length: 5 }, () => Array<number>(width * 3).fill(0))
    for (let y = 0; y < 5; y += 1) for (let x = 0; x < width * 3; x += 1) back[y][x] = (rows[y * line + 1 + x] + (y === 0 ? 0 : back[y - 1][x])) & 255
    expect(back.flat()).toEqual([...shown].filter((_, at) => at % 4 !== 3))
  })

  it('are a ZIP that unpacks to the files in it', async () => {
    const files = [{ name: 'maya-o-front.png', bytes: new TextEncoder().encode('one') }, { name: '李伟-back.png', bytes: new TextEncoder().encode('another') }]
    const zip = Buffer.from(zipOf(files))
    const end = zip.length - 22
    expect([zip.readUInt32LE(end), zip.readUInt16LE(end + 10)]).toEqual([0x06054b50, 2])
    let at = zip.readUInt32LE(end + 16)
    for (const { name, bytes } of files) {
      expect([zip.readUInt32LE(at), zip.readUInt32LE(at + 16), zip.readUInt32LE(at + 24)]).toEqual([0x02014b50, sumOf(bytes), bytes.length])
      const long = zip.readUInt16LE(at + 28)
      expect(zip.subarray(at + 46, at + 46 + long).toString()).toBe(name)
      const start = zip.readUInt32LE(at + 42)
      expect(zip.readUInt32LE(start)).toBe(0x04034b50)
      expect(zip.subarray(start + 30 + long, start + 30 + long + bytes.length)).toEqual(Buffer.from(bytes))
      at += 46 + long
    }
    expect(at).toBe(end)
  })

  it('are a PDF of every tray, whose page and cards are where the layouts have them, to a tenth of a millimeter', async () => {
    expect(TRAY_NAMES).toHaveLength(9)
    expect(TRAY_NAMES[0]).toBe('canon-mp')
    expect([...TRAY_NAMES].sort()).toEqual(Object.keys(drawn.trays).sort())
    const picture = await flag()
    for (const name of TRAY_NAMES) {
      const { paper, cards } = drawn.trays[name]
      for (const move of [{ right: 0, down: 0 }, { right: 1, down: -1 }, { right: -6, down: 3 }]) {
        const bytes = pdfOf(tagPages(TRAYS[name], move, TRAYS[name].cards.map(() => ({ front: picture, back: picture }))))
        await opened(bytes, async (document) => {
          const page = await document.getPage(1)
          for (const [side, is] of [[page.view[2], paper[0]], [page.view[3], paper[1]]]) expect(Math.abs(toMillimeters(side - is)), name).toBeLessThan(0.01)
          const found = await printedOn(page)
          expect(found, name).toHaveLength(cards.length)
          cards.forEach((card, at) => {
            const isUpright = card.lies.startsWith('upright')
            const [width, height] = isUpright ? [153, 243] : [243, 153]
            expect(found[at].onSide, name).toBe(isUpright)
            for (const [is, wanted] of [[found[at].left, card.left], [found[at].right, card.left + width]]) expect(Math.abs(toMillimeters(is - wanted) - move.right / 4), name).toBeLessThan(0.01)
            for (const [is, wanted] of [[found[at].top, card.top], [found[at].bottom, card.top + height]]) expect(Math.abs(toMillimeters(is - wanted) - move.down / 4), name).toBeLessThan(0.01)
          })
        })
      }
    }
  })

  it('have the fronts of the first cards on page 1 and their backs on page 2, each in the place of its own front, and so on', async () => {
    const some = await flag()
    for (const name of TRAY_NAMES) {
      const each = TRAYS[name].cards.length
      const places = placesIn(TRAYS[name], { right: 0, down: 0 }).map(({ left, top }) => [left, top])
      for (const people of [1, 2, 3, 9]) {
        const tags = Array.from({ length: people }, () => ({ front: { ...some }, back: { ...some } }))
        const pages = tagPages(TRAYS[name], { right: 0, down: 0 }, tags)
        const turns = Math.ceil(people / each)
        expect(pages, `${name} ${people}`).toHaveLength(2 * turns)
        for (let at = 0; at < people; at += 1) {
          const [turn, place] = [Math.floor(at / each), at % each]
          for (const [page, side] of [[pages[2 * turn], tags[at].front], [pages[2 * turn + 1], tags[at].back]] as const) {
            expect(page.printed[place].picture === side, `${name} ${people} ${at}`).toBe(true)
            expect([page.printed[place].left, page.printed[place].top]).toEqual(places[place])
          }
        }
        // Nothing in a place that is left over.
        expect(pages.map(({ printed }) => printed.length).reduce((all, one) => all + one)).toBe(2 * people)
      }
    }
  })

  it('are a PDF of the first kind that can say not to fit it to the paper, and says so', async () => {
    const text = Buffer.from(pdfOf(tagPages(TRAYS['canon-mp'], { right: 0, down: 0 }, [{ front: await flag(), back: await flag() }]))).toString('latin1')
    expect(text.slice(0, 9)).toBe('%PDF-1.6\n')
    expect(text).toContain('/ViewerPreferences << /PrintScaling /None >>')
  })

  it('are a PDF whose cards lie the right way round, as another reader draws it', async () => {
    const picture = await flag()
    for (const name of ['canon-mp', 'canon-g'] as const) {
      await opened(pdfOf(tagPages(TRAYS[name], { right: 0, down: 0 }, TRAYS[name].cards.map(() => ({ front: picture, back: picture })))), async (document) => {
        const page = await document.getPage(1)
        const viewport = page.getViewport({ scale: 1 })
        // What pdf.js draws with where there is no browser.
        const { canvas, context } = (document as unknown as { canvasFactory: { create(width: number, height: number): { canvas: HTMLCanvasElement; context: CanvasRenderingContext2D } } }).canvasFactory.create(viewport.width, viewport.height)
        await page.render({ canvas, canvasContext: context, viewport }).promise
        const colorAt = (x: number, y: number) => [...context.getImageData(Math.round(x), Math.round(y), 1, 1).data].slice(0, 3)
        for (const { left, top, width, height } of placesIn(TRAYS[name], { right: 0, down: 0 })) {
          const corners = { 'top left': colorAt(left + 8, top + 8), 'top right': colorAt(left + width - 8, top + 8), 'bottom left': colorAt(left + 8, top + height - 8), 'bottom right': colorAt(left + width - 8, top + height - 8) }
          // On its side with its top edge to the left, its own top left corner is at the bottom.
          const blue = Object.entries(corners).filter(([, color]) => color[2] > 200 && color[0] < 50).map(([corner]) => corner)
          expect(blue, name).toEqual([name === 'canon-g' ? 'bottom left' : 'top left'])
          expect(colorAt(left - 6, top + 20), name).toEqual([255, 255, 255])
        }
      })
    }
  })
})

describe('the trays', () => {
  const gaps = (places: Place[]) => places.map(({ rooms }) => Object.fromEntries(Object.entries(rooms).map(([side, room]) => [side, Number(toMillimeters(room).toFixed(2))])))

  it('have room for ink over every edge but between cards that lie close, where it ends in the middle', () => {
    const full = Number(BLEED.toFixed(2))
    for (const name of TRAY_NAMES) {
      const places = placesIn(TRAYS[name], { right: 0, down: 0 })
      const narrow = gaps(places).flatMap((rooms) => Object.values(rooms)).filter((room) => room < full)
      expect(narrow.length, name).toBe({ 'canon-m': 2, 'canon-m-120': 2, 'epson-1430': 8 }[name as string] ?? 0)
      // Nothing of one card is on another, nor on its ink.
      places.forEach((one, at) => {
        for (const other of places.slice(at + 1)) {
          const across = Math.min(one.left + one.width + one.rooms.right, other.left + other.width + other.rooms.right) - Math.max(one.left - one.rooms.left, other.left - other.rooms.left)
          const down = Math.min(one.top + one.height + one.rooms.bottom, other.top + other.height + other.rooms.bottom) - Math.max(one.top - one.rooms.top, other.top - other.rooms.top)
          expect(Math.min(across, down), name).toBeLessThan(0.01)
        }
      })
    }
    expect(gaps(placesIn(TRAYS['canon-m'], { right: 0, down: 0 }))[0]).toEqual({ left: full, right: full, top: full, bottom: 1.1 })
  })

  it('are found by name, and by nothing else', () => {
    expect(trayOf('canon-mp')).toBe(TRAYS['canon-mp'])
    for (const none of ['', 'own', 'canon-l', 'toString', '__proto__']) expect(trayOf(none)).toBeUndefined()
  })
})

describe('the card to check a tray with', () => {
  const WORDS = { left: 'Left', right: 'Right', top: 'Top', bottom: 'Bottom', edge: 'The top edge of a tag', count: 'Four red lines belong on the card on every side. For each one that is missing, move everything 0.75 mm away from that side.', position: 'Position: 1.5 mm to the right, 0.75 mm down' }
  /** The lines on one side, by how far each is from the edge: the black one is at none. */
  const linesOn = (place: Place, side: Side, which: 'left' | 'right' | 'top' | 'bottom') => {
    const isTall = which === 'left' || which === 'right'
    const [across, tall] = [toMillimeters(place.width), toMillimeters(place.height)]
    return side.marks
      .filter((mark) => mark.is === 'box')
      .filter(({ width, height }) => height > width === isTall)
      .map((mark) => ({ color: mark.color, from: isTall ? mark.x + mark.width / 2 - BLEED : mark.y + mark.height / 2 - BLEED }))
      .map(({ color, from }) => ({ color, from: which === 'right' ? across - from : which === 'bottom' ? tall - from : from }))
      .filter(({ from }) => Math.abs(from) < 4)
      .sort((one, other) => one.from - other.from)
  }

  it('has a black line on the edge, two red ones outside it where there is room, and four on the card', () => {
    for (const name of TRAY_NAMES) {
      const tray = TRAYS[name]
      for (const place of placesIn(tray, { right: 0, down: 0 })) {
        const side = checkOf(place, tray.lies, WORDS)
        expect([side.width, side.height].map((one) => Number((one / INCH).toFixed(4))).sort()).toEqual([2.25, 3.5])
        for (const which of ['left', 'right', 'top', 'bottom'] as const) {
          const lines = linesOn(place, side, which)
          expect(lines.filter(({ color }) => color === '#000000').map(({ from }) => Math.abs(from) < 0.05), `${name} ${which}`).toEqual([true])
          const red = lines.filter(({ color }) => color !== '#000000').map(({ from }) => from)
          const outside = red.filter((from) => from < 0)
          expect(red.filter((from) => from > 0).map((from) => Math.round(from / APART)), `${name} ${which}`).toEqual([1, 2, 3, 4])
          for (const from of red) expect(Math.abs(from / APART - Math.round(from / APART))).toBeLessThan(0.06)
          const room = toMillimeters(place.rooms[which])
          expect(outside, `${name} ${which}`).toHaveLength(room >= 1.57 ? 2 : room >= 0.82 ? 1 : 0)
        }
        // Its words are inside the lines.
        for (const mark of side.marks.filter((one) => one.is === 'words') as Words[]) {
          expect(mark.y - 0.75 * mark.tall).toBeGreaterThan(BLEED + 4 * APART)
          expect(mark.y + 0.25 * mark.tall).toBeLessThan(side.height - BLEED - 4 * APART)
        }
      }
    }
  })

  it('says for which position it was made, large enough to read and clear of all else, whatever the language', () => {
    const folder = path.join(import.meta.dirname, '..', 'app/[tenant]/[locale]/[prefs]/[flags]/tags')
    const messagesIn = (file: string) => Object.fromEntries(readFileSync(path.join(folder, file), 'utf8').split('\n').flatMap((line) => (/^[a-z-]+ = /.test(line) ? [line.split(' = ', 2)] : [])))
    for (const { locale } of LANGUAGES) {
      const messages = messagesIn(`trays/[tray]/_locales/${locale}.ftl`)
      const comma = JSON.parse(messagesIn(`_locales/${locale}.ftl`).comma.slice(1, -1)) as string
      expect(comma.trim(), locale).toBe(/^(ar|ur)$/.test(locale) ? '،' : locale.startsWith('zh') ? '，' : ',')
      const way = (name: string) => messages[name].replace('{ $length }', lengthIn(locale, 9.75, 2))
      const said = {
        ...{ left: messages['edge-left'], right: messages['edge-right'], top: messages['edge-top'], bottom: messages['edge-bottom'] },
        ...{ edge: messages['edge-of-tag'], count: messages['count-lines'], position: `${messages['card-position']} ${way('now-left')}${comma}${way('now-down')}` },
      }
      for (const lies of ['Flat', 'Upright'] as const) {
        const tray = Object.values(TRAYS).find((one) => one.lies === lies)!
        const all = checkOf(placesIn(tray, { right: -39, down: 39 })[0], lies, said).marks.filter((one) => one.is === 'words') as Words[]
        const letters = (some: readonly Words[]) => some.map(({ text }) => text).join('').replace(/\s/g, '')
        /** The lines that say it, wherever they are among the others. */
        const line = all.flatMap((_, from) => [1, 2, 3].map((count) => all.slice(from, from + count))).find((some) => letters(some) === said.position.replace(/\s/g, ''))!
        expect(line, `${locale} ${lies}`).toBeDefined()
        const others = all.filter((one) => !line.includes(one))
        // The middle of what is under the sides' names is for it and for what to count.
        for (const { tall } of line) expect(tall >= 2.2 && tall <= 3, `${locale} ${lies}: ${tall}`).toBe(true)
        // A length is on one line.
        for (const { text } of line) expect(text, `${locale} ${lies}`).not.toMatch(/[\d٠-٩۰-۹০-৯]$/)
        for (const { text, tall } of others) if (said.count.includes(text)) expect(tall, `${locale} ${lies}: ${text}`).toBeGreaterThanOrEqual(1.8)
        const [top, bottom] = [Math.min(...line.map(({ y, tall }) => y - 0.8 * tall)), Math.max(...line.map(({ y, tall }) => y + 0.25 * tall))]
        for (const { text, y, tall } of others) expect(y + 0.25 * tall <= top || y - 0.8 * tall >= bottom, `${locale} ${lies}: ${text}`).toBe(true)
      }
    }
  })

  it('is printed over the edge, and where two lie close as far as the middle between them', async () => {
    const one = async (color: number[]) => pictureOf(Uint8ClampedArray.from({ length: 16 * 4 }, (_, at) => [...color, 255][at % 4]), 4, 4)
    const colors = [[200, 0, 0], [0, 0, 200], [0, 120, 0], [120, 0, 120]]
    const pictures = await Promise.all(colors.map(one))
    for (const name of TRAY_NAMES) {
      const tray = TRAYS[name]
      const move = { right: 1, down: 2 }
      const page = checkPage(tray, move, pictures)
      expect([page.width, page.height]).toEqual([tray.paper.width, tray.paper.height])
      expect(page.printed.map(({ width, height }) => [width / 72, height / 72].map((side) => Number(side.toFixed(4))).sort()), name).toEqual(tray.cards.map(() => [2.25, 3.5]))
      await opened(pdfOf([page]), async (document) => {
        const first = await document.getPage(1)
        const scale = 6
        const viewport = first.getViewport({ scale })
        const { canvas, context } = (document as unknown as { canvasFactory: { create(width: number, height: number): { canvas: HTMLCanvasElement; context: CanvasRenderingContext2D } } }).canvasFactory.create(viewport.width, viewport.height)
        await first.render({ canvas, canvasContext: context, viewport }).promise
        const colorAt = (x: number, y: number) => [...context.getImageData(Math.floor(x * scale), Math.floor(y * scale), 1, 1).data].slice(0, 3)
        const near = 0.4
        placesIn(tray, move).forEach(({ left, top, width, height, rooms }, at) => {
          const [middle, beside] = [left + width / 2, top + height / 2]
          const last = [[left - rooms.left + near, beside], [left + width + rooms.right - near, beside], [middle, top - rooms.top + near], [middle, top + height + rooms.bottom - near]]
          for (const [x, y] of last) expect(colorAt(x, y), `${name} ${at}`).toEqual(colors[at])
          const beyond = [[left - rooms.left - near, beside], [left + width + rooms.right + near, beside], [middle, top - rooms.top - near], [middle, top + height + rooms.bottom + near]]
          for (const [x, y] of beyond) expect(colorAt(x, y), `${name} ${at}`).not.toEqual(colors[at])
        })
      })
    }
  })
})

describe('what somebody counts on that card', () => {
  /** What is seen on each side of a card that was printed so far to the right and down, and so much larger all around, in millimeters: the lines that are on it. */
  const seenOn = (right: number, down: number, larger = 0): Counted => {
    const lines = [-2, -1, 1, 2, 3, 4].map((line) => line * APART)
    const on = (moved: number) => lines.filter((from) => from + moved - larger > 0.01).length
    return { left: on(right), right: on(-right), top: on(down), bottom: on(-down) }
  }

  it('moves everything back to where the card is, whichever way it was off, by a line at a time', () => {
    for (const right of [-3, -1.5, -0.75, 0, 0.75, 1.5, 3]) {
      for (const down of [-2.25, 0, 0.75]) {
        const by = moveFrom(seenOn(right, down))!
        expect([by.right / 4, by.down / 4], `${right}, ${down}`).toEqual([-right || 0, -down || 0])
      }
    }
    // Nearer than that it is as near as can be counted, and never made worse.
    for (const off of [0.3, 0.5, 0.9, 1.7, -0.4, -1.2]) expect(Math.abs(off + moveFrom(seenOn(off, 0))!.right / 4), String(off)).toBeLessThanOrEqual(Math.max(0.75, Math.abs(off) - 0.5))
  })

  it('goes by the side where lines are missing, as those outside the card aren’t there in every tray', () => {
    expect(moveFrom({ left: 3, right: 4, top: 4, bottom: 2 })).toEqual({ right: 3, down: -6 })
    expect(moveFrom({ left: 3, right: 5, top: 6, bottom: 2 })).toEqual({ right: 3, down: -6 })
    expect(moveFrom({ left: 4, right: 4, top: 4, bottom: 4 })).toEqual({ right: 0, down: 0 })
    // One more on one side, by a hair, is nothing to move for.
    expect(moveFrom({ left: 5, right: 4, top: 4, bottom: 4 })).toEqual({ right: 0, down: 0 })
    expect(moveFrom({ left: 0, right: 6, top: 4, bottom: 4 })).toEqual({ right: 12, down: 0 })
  })

  it('moves nothing where the card was printed at another size', () => {
    expect(moveFrom(seenOn(0, 0, 1))).toBeUndefined()
    expect(moveFrom(seenOn(0, 0, -1))).toBeUndefined()
    expect(moveFrom({ left: 4, right: 6, top: 4, bottom: 4 })).toBeUndefined()
    expect(countedFrom({ right: 1, down: 0 }, { left: 3, right: 3, top: 4, bottom: 4 })).toEqual({ why: 'size' })
  })

  it('is added to what is saved already, as far as a tray can be off', () => {
    const count = { ...Object.fromEntries(SIDES.map((side) => [side, INSIDE])), left: 3 } as unknown as Counted
    expect(countedFrom({ right: 0.75, down: -0.25 }, count)).toEqual({ by: { right: 0.75, down: 0 }, to: { right: 1.5, down: -0.25 } })
    expect(countedFrom({ right: -0.75, down: 0 }, count)).toEqual({ by: { right: 0.75, down: 0 }, to: { right: 0, down: 0 } })
    expect(countedFrom({ right: 9.25, down: 0 }, count)).toMatchObject({ to: { right: 10 } })
    expect(countedFrom({ right: 9.5, down: 0 }, count)).toEqual({ why: 'far' })
  })
})

describe('where signing in comes back to', () => {
  it('is a page of the account, name tags that were made and a tray, also from those, each to print too, and nowhere else', () => {
    const id = '3f0c1a52-7f3b-4d8e-9a41-0c2f5b6d7e8f'
    const batch = `/tags/${id}`
    for (const page of ['/', '/account', '/tags', batch, '/tags/trays/canon-mp', '/tags/trays/own', `/tags/trays/canon-mp/for/${id}`, `${batch}/print`, '/tags/trays/canon-mp/print', `/tags/trays/canon-mp/for/${id}/print`]) expect(returnPageOf(page), page).toBe(page)
    for (const page of [null, '', '//evil.test', 'https://evil.test/', '/tags/', '/tags/anything', '/tags/print', `${batch}/print/print`, `${batch}?x`, `${batch}\n`, `/${batch}`, '/tags/../account', '/tags/trays/', '/tags/trays/../../oidc', '/tags/trays/a/b', '/tags/trays/A', '/tags/trays/canon-mp/for/', '/tags/trays/canon-mp/for/anything', `/tags/trays/canon-mp/for/print`, `/tags/trays/canon-mp/for/${id}/for/${id}`, `/tags/trays/${'a'.repeat(41)}`, '/oidc/auth', '/checks/3f0c1a52-7f3b-4d8e-9a41-0c2f5b6d7e8f']) {
      expect(returnPageOf(page), String(page)).toBeUndefined()
    }
  })
})

describe('a tray as the API has it', () => {
  const kept = (name: string, move: { right: number; down: number }, layout: Parameters<typeof laidOut>[0]['spec']['layout'] = null) => ({ metadata: { name }, spec: { move, layout } })

  it('is one that is known, moved as far as somebody said', () => {
    expect(laidOut(kept('canon-k', { right: -0.75, down: 0.25 }))).toEqual({ layout: TRAYS['canon-k'], move: { right: -3, down: 1 } })
  })

  it('is one of their own where somebody measured it, and nothing before', () => {
    const own = laidOut(kept('own', { right: 0, down: 1 }, { paper: { width: 120, height: 120 }, lies: 'Upright', cards: [{ left: 10, top: 20 }] }))!
    expect(own.move).toEqual({ right: 0, down: 4 })
    const [place] = placesIn(own.layout, own.move)
    expect([toMillimeters(own.layout.paper.width), toMillimeters(place.left), toMillimeters(place.top), toMillimeters(place.width), toMillimeters(place.height)].map((one) => Number(one.toFixed(3)))).toEqual([120, 10, 21, 53.975, 85.725])
    expect(laidOut(kept('own', { right: 0, down: 0 }))).toBeUndefined()
    expect(laidOut(kept('canon-l', { right: 0, down: 0 }))).toBeUndefined()
  })
})
