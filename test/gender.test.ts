import { describe, expect, it } from 'vitest'
import { AccountSpec } from '@fairgarden/id/lib/api/schemas'
import { genderOf, PRONOUN_SET, PRONOUN_SUGGESTIONS, pronounsOf, THEY, tidyPronouns } from '@fairgarden/id/lib/gender'

describe('pronouns', () => {
  it('are four forms, with “ / ” between them', () => {
    for (const set of PRONOUN_SUGGESTIONS) expect(set, set).toMatch(PRONOUN_SET)
    // He and she are answers of their own, and still theirs to type.
    expect(PRONOUN_SUGGESTIONS.filter((set) => /^(he|she) /.test(set))).toEqual([])
    expect('she / her / her / herself').toMatch(PRONOUN_SET)
    expect('elle / elle / sien / elle-même').toMatch(PRONOUN_SET)
    for (const wrong of ['they', 'they/them', 'they / them / theirs', 'they/them/their/themself', 'a / b / c / d / e', 'a / b / / d', ' / / / ', 'they / them / their / <b>']) {
      expect(wrong, wrong).not.toMatch(PRONOUN_SET)
    }
  })

  it('are tidied as they were typed, before they are checked', () => {
    expect(tidyPronouns(' They/them /their/  Themself ')).toBe('they / them / their / themself')
    // Tidying adds nothing that was not there.
    expect(tidyPronouns('they/them')).not.toMatch(PRONOUN_SET)
  })

  it('go with male and female, are someone’s own with other, and are “they” for anyone who has not said', () => {
    expect(pronounsOf({ gender: 'male', pronouns: null })).toBe('he / him / his / himself')
    expect(pronounsOf({ gender: 'other', pronouns: 'ze / zir / zir / zirself' })).toBe('ze / zir / zir / zirself')
    expect(pronounsOf({ gender: 'other', pronouns: null })).toBe(THEY)
    expect(pronounsOf({ gender: null, pronouns: null })).toBe(THEY)
  })

  it('are refused by the API unless they are a set, and so is any fourth gender', () => {
    const spec = { legalName: 'A', preferredName: null, gender: 'other', pronouns: null, locale: null, phoneNumber: null, mailingAddress: null, residentialAddress: null }
    expect(AccountSpec.safeParse(spec).success).toBe(true)
    expect(AccountSpec.safeParse({ ...spec, pronouns: 'they / them / their / themself' }).success).toBe(true)
    expect(AccountSpec.safeParse({ ...spec, pronouns: 'they/them' }).success).toBe(false)
    expect(AccountSpec.safeParse({ ...spec, gender: 'nonbinary' }).success).toBe(false)
    expect(genderOf('nonbinary')).toBe('other')
  })
})
