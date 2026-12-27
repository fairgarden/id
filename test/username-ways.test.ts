import { describe, expect, it } from 'vitest'
import { faultIn } from '@fairgarden/id/lib/preferred-name'
import { usernameFrom } from '@fairgarden/id/lib/username'
import { initialFor, lastNameFor, withInitial, withLastName } from '@fairgarden/id/lib/username-ways'

const of = (preferredName: string | null, legalName: string | null = null) => ({ preferredName, legalName })

describe('going by a name that makes another username', () => {
  it('with a middle initial, which their legal name may have', () => {
    const maya = of('Maya O.', 'Maya Jo Ortiz')
    expect(initialFor(maya)).toBe('J')
    expect(withInitial(maya, 'J')).toBe('Maya J. O.')
    for (const typed of ['j', ' J. ', 'Jo']) expect(withInitial(maya, typed), typed).toBe('Maya J. O.')
    for (const typed of ['', ' ', '.', '7', '😀']) expect(withInitial(maya, typed), typed).toBeNull()
    expect(withInitial(of('Maya O'), 'j')).toBe('Maya J O')
    expect(withInitial(of('Maya Ortiz'), 'j')).toBe('Maya J. Ortiz')
    expect(withInitial(of('Maya'), 'j')).toBe('Maya J.')
    expect(withInitial(of(null, 'Maya Ortiz'), 'j')).toBe('Maya J. Ortiz')
    expect(withInitial(of('Майя О.', 'Майя Юрьевна Орлова'), initialFor(of('Майя О.', 'Майя Юрьевна Орлова'))!)).toBe('Майя Ю. О.')
  })

  it('and none is made up, nor offered where there is one or names have none', () => {
    for (const names of [of('Maya O.', 'Maya Ortiz'), of('Maya O.'), of('May O.', 'Maya Jo Ortiz')]) expect(initialFor(names)).toBe('')
    for (const names of [of('Maya J. O.'), of('李伟'), of('مايا أ'), of('মায়া অ'), of('김민지'), of(null)]) expect(initialFor(names), String(names.preferredName)).toBeUndefined()
  })

  it('with more of their last name, as much as they like', () => {
    const maya = of('Maya O.', 'Maya Jo Ortiz')
    expect(lastNameFor(maya)).toBe('Or')
    expect(withLastName(maya, 'Or')).toBe('Maya Or.')
    expect(withLastName(maya, 'or.')).toBe('Maya or.')
    expect(withLastName(maya, ' Ortiz ')).toBe('Maya Ortiz')
    expect(withLastName(maya, '')).toBeNull()
    expect(lastNameFor(of('Maya Orti', 'Maya Ortiz'))).toBe('Ortiz')
    expect(lastNameFor(of('Maya', 'Maya Ortiz'))).toBe('O')
    expect(withLastName(of('Maya', 'Maya Ortiz'), 'O')).toBe('Maya O.')
    // Of a name that is in another order, or that says nothing of what they go by.
    expect(lastNameFor(of('Wei L.', 'Li Wei'))).toBe('Li')
    expect(lastNameFor(of('Maya O.', 'Someone Else'))).toBe('')
    expect(withLastName(of('Maya O.'), 'Or')).toBe('Maya Or')
    expect(lastNameFor(of('Núria Ò.', 'Nuria Òrrius'))).toBe('Òr')
  })

  it('where there is more of it, and in the scripts where names are written like that', () => {
    for (const names of [of('Maya Ortiz', 'Maya Ortiz-Lee X'), of('Maya Ortiz', 'Maya Jo Ortiz'), of('Maya Garden', 'Someone Else'), of(null, 'Maya Ortiz'), of('李伟', '李伟明'), of('김 민', '김 민지')]) {
      expect(lastNameFor(names), String(names.preferredName)).toBe(names.legalName === 'Maya Ortiz-Lee X' ? 'Ortiz-L' : undefined)
    }
    // Letters with all that is written on them.
    expect(lastNameFor(of('মায়া', 'মায়া চৌধুরী'))).toBe('চৌ')
    expect(withLastName(of('مايا', 'مايا أورتيز'), 'أو')).toBe('مايا أو')
  })

  it('makes names that can be preferred ones, and another username each time', () => {
    for (const names of [of('Maya O.', 'Maya Jo Ortiz'), of('Maya', 'Maya Jo Ortiz'), of('Łukasz Ż.', 'Łukasz Jan Żółć'), of('Майя О.', 'Майя Юрьевна Орлова')]) {
      const made = [withInitial(names, initialFor(names)!), withLastName(names, lastNameFor(names)!)]
      for (const name of made) expect(faultIn(name!, names.legalName), name!).toBeUndefined()
      expect(new Set([names.preferredName, ...made].map((name) => usernameFrom(name!))).size).toBe(3)
    }
  })
})
