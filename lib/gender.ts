/**
 * A person's gender, as this service keeps and shares it: one of three, or
 * none when they prefer not to share it. It is asked for because many
 * languages agree with it, and a message can only choose among a few forms.
 * The same three are all that ever go in the cookie every app reads, as each
 * is a copy of every page.
 */
export const GENDERS = ['male', 'female', 'other'] as const
export type Gender = (typeof GENDERS)[number]

/** Which of the three something says; `other` for anything else it may say. */
export const genderOf = (gender: string | null | undefined): Gender | undefined => {
  if (!gender) return undefined
  return gender === 'male' || gender === 'female' ? gender : 'other'
}

/**
 * The pronouns to write about someone with, in English: "she already did the
 * chores". Who reads that decides its language, not who it is about, so these
 * are asked for in every language, and are only for English; another
 * language's own would be a claim of their own, `pronouns#fr`.
 *
 * Four forms, in this order, with ` / ` between them:
 *
 *     they   / them   / their       / themself
 *     subject  object   possessive    reflexive
 *
 * For sentences about one person, written when they are needed. Never for a
 * page everyone sees: there is no end of sets, and each would be a copy.
 */
export const PRONOUN_SET = /^[\p{L}\p{M}'’-]+(?: \/ [\p{L}\p{M}'’-]+){3}$/u

/** What English uses for someone who has not said, and what `other` starts as. */
export const THEY = 'they / them / their / themself'

/** Those that go with the other two answers. */
const USUAL = { male: 'he / him / his / himself', female: 'she / her / her / herself' }

/**
 * Sets to suggest to someone who answered `other`, so without the two that go
 * with the other answers. Nobody is held to them: the field takes any four
 * forms, those two as well. From the UCSF and LSU LGBTQ centers' lists, the
 * possessive and reflexive filled in where those give three forms.
 */
export const PRONOUN_SUGGESTIONS = [
  THEY,
  'ze / hir / hir / hirself',
  'ze / zir / zir / zirself',
  'xe / xir / xir / xirself',
  'fae / faer / faer / faerself',
]

/** What someone typed, as it is kept: `They/them/their/themself` has the right four forms. */
export const tidyPronouns = (typed: string): string =>
  typed
    .split('/')
    .map((form) => form.trim().toLowerCase())
    .join(' / ')

/**
 * What to write about someone with in English: always a set, so nobody has to
 * make one up. Theirs, where they or their gender say, and otherwise `they`,
 * which says nothing about them. Their gender tells the two apart: without
 * one, this is not something they told anyone.
 */
export const pronounsOf = (person: { gender: string | null; pronouns: string | null }): string => {
  const gender = genderOf(person.gender)
  if (gender === 'male' || gender === 'female') return USUAL[gender]
  return (gender && person.pronouns) || THEY
}
