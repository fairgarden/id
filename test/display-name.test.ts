import { describe, expect, it } from 'vitest'
import { displayNameOf, nameFrom, showsLegalName } from '@fairgarden/id/lib/display-name'

describe('what somebody is called', () => {
  it('is the name they prefer, or else their legal one, or nothing', () => {
    expect(displayNameOf({ legalName: 'Maya Ortiz', preferredName: 'Maya O.' })).toBe('Maya O.')
    expect(displayNameOf({ legalName: 'Maya Ortiz', preferredName: null })).toBe('Maya Ortiz')
    expect(displayNameOf({ legalName: 'Maya Ortiz', preferredName: '  ' })).toBe('Maya Ortiz')
    expect(displayNameOf({ legalName: null, preferredName: 'Maya O.' })).toBe('Maya O.')
    expect(displayNameOf({ legalName: null, preferredName: null })).toBeNull()
  })

  it('is no name with nothing in it to see', () => {
    for (const blank of ['', '   ', '\t\n', '\u00a0', '\u200b\u200d', '\u2060', '\ufeff', '\u202e\u202c', '\u00ad', '\u3164', '\uffa0', '\u2800', '\u0301', '\ufe0f', '\ud800', undefined, null, 42]) {
      expect(nameFrom(blank), JSON.stringify(blank)).toBeNull()
    }
    for (const name of ['O', '王美玲', 'مايا', 'মায়া', '지민 K.', '!', '7', '🌻', 'José']) expect(nameFrom(` ${name}\n`)).toBe(name)
  })

  it('says their legal name where it is all there is, or the same again', () => {
    expect(showsLegalName({ legalName: 'Maya Ortiz', preferredName: null })).toBe(true)
    expect(showsLegalName({ legalName: 'Maya Ortiz', preferredName: 'Maya Ortiz ' })).toBe(true)
    expect(showsLegalName({ legalName: 'Maya Ortiz', preferredName: 'Maya O.' })).toBe(false)
    expect(showsLegalName({ legalName: null, preferredName: 'Maya O.' })).toBe(false)
  })
})
