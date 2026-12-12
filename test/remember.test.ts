import { describe, expect, it } from 'vitest'
import { genderOf } from '@fairgarden/id/lib/gender'
import { LANGUAGES, languageOf } from '@fairgarden/id/lib/languages'
import type { Account } from '@fairgarden/id/lib/server/accounts'
import { chosenLocale, forgetGender, localePath, rememberAccount } from '@fairgarden/id/lib/server/remember'
import { siteFor } from '@fairgarden/id/lib/server/site'

const SITE = siteFor('acme.org', { base: 'https://id.acme.org' })
const request = (cookie?: string) => new Request('https://id.acme.org', cookie ? { headers: { cookie } } : undefined)
const account = (given: Partial<Account>) => ({ gender: null, locale: null, ...given }) as Account

/** `name=value`, and how far each reaches. */
const written = (cookies: string[]) =>
  // The last of each name is the one for the whole site.
  Object.fromEntries(cookies.map((cookie) => [cookie.split(/[=;]/)[0], cookie]))

describe('what a browser goes by after signing in', () => {
  it('takes the account’s language and gender, for the whole site', () => {
    const { locale, gender } = written(rememberAccount(SITE, request(), account({ locale: 'ht', gender: 'female' })))
    expect(locale).toMatch(/^locale=ht; Domain=acme\.org; /)
    expect(gender).toMatch(/^gender=female; Domain=acme\.org; /)
  })

  it('keeps the language the browser shows, unless they just said which they prefer', () => {
    const theirs = account({ locale: 'pl' })
    expect(written(rememberAccount(SITE, request('locale=bn'), theirs)).locale).toMatch(/^locale=bn;/)
    expect(written(rememberAccount(SITE, request('locale=bn'), theirs, { locale: 'pl' })).locale).toMatch(/^locale=pl;/)
  })

  it('writes one of three genders and never pronouns, and forgets the last person’s', () => {
    const theirs = rememberAccount(SITE, request(), account({ gender: 'other', pronouns: 'ze / zir / zir / zirself' }))
    expect(written(theirs).gender).toMatch(/^gender=other;/)
    expect(theirs.join()).not.toContain('zir')
    expect(written(rememberAccount(SITE, request('gender=male'), account({}))).gender).toMatch(/^gender=; .*Max-Age=0/)
    expect(genderOf('male')).toBe('male')
    expect(genderOf('')).toBeUndefined()
  })

  it('forgets how to address someone who signs out, and keeps the language', () => {
    expect(forgetGender(SITE).every((cookie) => /^gender=; .*Max-Age=0/.test(cookie))).toBe(true)
    expect(written(forgetGender(SITE)).gender).toContain('Domain=acme.org')
  })

  it('reads no language there is not', () => {
    expect(chosenLocale('theme=dark; locale=zh-Hant')).toBe('zh-Hant')
    expect(chosenLocale('locale=tlh')).toBeUndefined()
    expect(chosenLocale('locale=%E0%A4%A')).toBeUndefined()
    expect(chosenLocale(null)).toBeUndefined()
    expect(localePath('en', '/account')).toBe('/account')
    expect(localePath('ur', '/account')).toBe('/ur/account')
  })
})

describe('the languages', () => {
  it('are English, New York City’s designated citywide ones, Italian and German', () => {
    expect(LANGUAGES.map(({ locale }) => locale).sort()).toEqual(
      ['ar', 'bn', 'de', 'en', 'es', 'fr', 'ht', 'it', 'ko', 'pl', 'ru', 'ur', 'zh-Hans', 'zh-Hant'].sort()
    )
  })

  it('suggest the one a browser asks for first', () => {
    const first = (header: string) =>
      LANGUAGES.filter(({ accepts }) => accepts && new RegExp(`^${accepts}$`).test(header)).map(({ locale }) => locale)
    expect(first('es-US,es;q=0.9,en;q=0.8')).toEqual(['es'])
    expect(first('zh-TW,zh;q=0.9,en-US;q=0.8')).toEqual(['zh-Hant'])
    expect(first('zh-CN,zh;q=0.9')).toEqual(['zh-Hans'])
    expect(first('zh')).toEqual(['zh-Hans'])
    expect(first('ar')).toEqual(['ar'])
    // English is there already, and the rest of the list is not asked for first.
    expect(first('en-US,es;q=0.9')).toEqual([])
    expect(first('est')).toEqual([])
    expect(languageOf('tlh')).toBeUndefined()
  })
})
