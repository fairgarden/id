import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { nameFrom, sameLetters, sameName, showsLegalName } from '@fairgarden/id/lib/display-name'
import { faultIn, isUnsure } from '@fairgarden/id/lib/preferred-name'
import { ROOT } from './helpers/database'

const LEGAL = 'Somebody Else'
const fault = (name: string) => faultIn(name, LEGAL)
/** Whatever the letters are made of: as typed here, taken apart, and as a wide keyboard gives them. */
const encoded = (name: string) => [name, name.normalize('NFD')]

describe('a preferred name', () => {
  it('is one people read, in any script, with whatever is written in one', () => {
    for (const name of [
      'Bo', 'Al', 'Ng', 'Maya O.', "O'Neill", 'O’Neill', 'Jean-Luc', 'María José', 'Ñ. Ruiz', 'J. R. Hartley', 'Mary-Jane W', 'Nguyễn Thị', 'Þóra', 'Dʼarcy', 'Gal·la', 'Maya\u00a0O.',
      'Анна К.', 'Ия', 'Ζωή', 'Մարի', 'ليلى', 'أم سامي', 'م. ع.', 'רות', 'রহিমা', 'আ', 'عائشہ', '지민', '김', '李', '美玲', '陈先生', 'さくら', 'มะลิ', 'நிலா', 'M 李',
    ]) {
      for (const typed of encoded(name)) {
        expect(fault(typed), name).toBeUndefined()
        expect(isUnsure(typed), name).toBe(false)
      }
    }
  })

  it('is not only initials, however they are divided', () => {
    for (const name of ['M', 'M.', 'M. O.', 'M-O', 'M O', 'M·O', 'm.o.', 'M.o.', 'M.O.J.K.', 'M. O. J.', 'Ñ.', 'Ñ. É.', 'А. К.', 'Մ.', 'M,O', 'M – O', '. M .', 'ㅈㅁ', 'ㅈ', 'ㅏ', 'ㅈ.ㅁ.', 'M ㅈ']) {
      for (const typed of encoded(name)) expect(fault(typed), name).toBe('Initials')
    }
  })

  it('is told to go without the dots where people may say the letters', () => {
    for (const name of ['T.J.', 'T.J', 'M.O.', 'J.R.R.', 'Ñ.O.', 'А.К.', 'Α.Ω.', 'Ｍ．Ｏ．']) {
      for (const typed of encoded(name)) expect(fault(typed), name).toBe('Dotted')
      // Which is then asked about.
      const without = name.normalize('NFKC').replaceAll('.', '')
      expect([fault(without), isUnsure(without)], without).toEqual([undefined, true])
    }
  })

  it('has letters in it, and nothing that no name has', () => {
    for (const name of ['123', '...', '-', '!', '٣', 'maya@home', 'maya_o', 'Maya/Max', 'Maya＠home', 'Maya 🌻', '🌻', '🇳🇿 Maya', 'Maya ❤️', 'Maya 1️⃣', 'Maya ★', 'Maya$$$', 'Maya™', 'Maya + Max', '~Maya~', 'Maya^']) expect(fault(name), name).toBe('Letters')
    for (const name of ['O`Neill', 'O´Neill', '지민ㅋ']) expect(fault(name), name).toBeUndefined()
    expect(fault('M'.repeat(201))).toBe('TooLong')
    expect(fault('Mo'.repeat(100))).toBeUndefined()
  })

  it('is asked about where it may be initials, or has a digit in it, and refused for neither', () => {
    for (const name of ['MO', 'TJ', 'MOJ', 'MO.', 'ÑO', 'АК', 'Maya 2', 'J4mes', 'Maya ٢']) {
      expect(isUnsure(name), name).toBe(true)
      expect(fault(name), name).toBeUndefined()
    }
    for (const name of ['Mo', 'MAYA', 'MO Reyes', 'Tj', '김민', 'MAYA O.']) expect(isUnsure(name), name).toBe(false)
  })

  it('is not the legal one again, letter for letter', () => {
    for (const again of ['Maya Ortiz', 'Maya  Ortiz', 'Maya\u00a0Ortiz', 'Ｍaya Ortiz']) {
      expect(faultIn(again, 'Maya Ortiz'), again).toBe('Legal')
      expect(showsLegalName({ legalName: 'Maya Ortiz', preferredName: again }), again).toBe(true)
    }
    expect(sameLetters('José', 'Jose\u0301')).toBe(true)
    // Another way to say the same, which people go by: it tells the legal one, and is a name like any other.
    for (const [legal, other] of [['MAYA ORTIZ', 'Maya Ortiz'], ['Wang Xiaoming', 'Xiaoming Wang'], ['Ortiz, Maya', 'Maya Ortiz'], ['Annmarie', 'Ann Marie'], ['Li Na', 'Lina']]) {
      expect(faultIn(other, legal), other).toBeUndefined()
      expect(showsLegalName({ legalName: legal, preferredName: other }), other).toBe(true)
    }
    for (const other of ['Maya O.', 'Maya', 'Maya Ortiz Reyes', 'Máya Ortiz']) expect(sameName(other, 'Maya Ortiz'), other).toBe(false)
    expect(faultIn('Maya', null)).toBeUndefined()
  })

  it('has nothing in it that cannot be seen, but what a script is written with', () => {
    expect(nameFrom('Ma\u200bya\u00ad \u2060O\ufeff.\u202e')).toBe('Maya O.')
    expect(nameFrom('M\u3164aya')).toBe('Maya')
    for (const name of ['می\u200cنا', 'ആര്\u200dദ്ര', 'क्\u200dष', '葛\u{e0100}城']) expect([nameFrom(name), fault(name)], name).toEqual([name, undefined])
  })

  it('is one as each language says to write it', () => {
    const folder = path.join(ROOT, 'app/[tenant]/[locale]/[prefs]/[flags]/_locales')
    const files = readdirSync(folder).filter((file) => file.endsWith('.ftl'))
    expect(files).toHaveLength(14)
    for (const file of files) {
      const text = readFileSync(path.join(folder, file), 'utf8')
      const said = ['preferred-name-note', 'preferred-name-initials', 'preferred-name-dotted'].map((key) => new RegExp(`^${key} = (.*)$`, 'm').exec(text)![1]).join(' ')
      const names = [...said.matchAll(/[“«„「”]\s?([^”»“」]+?)\s?[”»“」]/g)].map(([, name]) => name)
      expect(names.length, file).toBeGreaterThanOrEqual(2)
      // “TJ” is what is asked about, and a name if people say so.
      for (const name of names) expect([name, fault(name), isUnsure(name)], file).toEqual([name, undefined, name === 'TJ'])
    }
  })
})
