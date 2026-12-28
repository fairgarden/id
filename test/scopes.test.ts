import { describe, expect, it } from 'vitest'
import { parseServices } from '@fairgarden/id/lib/server/config'
import { accountClaims, type Account } from '@fairgarden/id/lib/server/accounts'
import { askAgainFor } from '@fairgarden/id/lib/server/provider'
import { askedIn, claimsByScope, isAlwaysShared, isShowing, previewOwnScope, scopeCatalog } from '@fairgarden/id/lib/server/scopes'

const MAYA = {
  id: 'maya',
  email: 'maya@example.com',
  emailVerified: true,
  legalName: 'Maya Ortiz',
  preferredName: 'Maya O.',
  gender: 'female',
  pronouns: null,
  locale: 'es',
  phoneNumber: '+1 555 010 0000',
  address: null,
  residentialAddress: null,
  updatedAt: new Date(0),
  joiningSince: new Date('2026-12-01'),
  username: 'maya-o',
  usernameAgreed: false,
  usernameTaken: null,
  usernames: [{ username: 'maya-o', insteadOf: null }],
  verified: { legal_name: false, mailing_address: false, residential_address: false },
} as unknown as Account

/** What a service is told that is let have these scopes, as oidc-provider keeps to them. */
const told = (scopes: string[], account = MAYA, services = parseServices({})) => {
  const released = scopes.flatMap((scope) => claimsByScope(services)[scope] ?? [])
  return Object.fromEntries(Object.entries(accountClaims(account)).filter(([claim]) => released.includes(claim)))
}

describe('what each scope releases', () => {
  const profile = { gender: 'female', pronouns: 'she / her / her / herself', locale: 'es', updated_at: 0 }

  it('is the name they are shown by, and that one again as the one they prefer, where they gave one', () => {
    expect(told(['profile'])).toEqual({ ...profile, name: 'Maya O.', nickname: 'Maya O.', preferred_username: 'maya-o' })
    // Without the one it was made of, their username is none either, whatever is kept.
    expect(told(['profile'], { ...MAYA, preferredName: null })).toEqual({ ...profile, name: 'Maya Ortiz' })
    expect(told(['profile'], { ...MAYA, preferredName: '\u200b' })).toEqual({ ...profile, name: 'Maya Ortiz' })
    expect(told(['legal_name'])).toEqual({ legal_name: 'Maya Ortiz', legal_name_verified: false })
    expect(told(['profile', 'legal_name'])).toEqual({ ...profile, name: 'Maya O.', nickname: 'Maya O.', preferred_username: 'maya-o', legal_name: 'Maya Ortiz', legal_name_verified: false })
  })

  it('never has their legal name in it but by the scope that is for that, nor does what they are shown first', () => {
    const others = scopeCatalog([]).map(({ name }) => name).filter((name) => name !== 'legal_name')
    expect(JSON.stringify(told(others))).not.toContain('Ortiz')
    expect(JSON.stringify(others.map((scope) => previewOwnScope(scope, MAYA)))).not.toContain('Ortiz')
    expect(previewOwnScope('legal_name', MAYA)).toEqual(['Maya Ortiz'])
    // Even by a service enrolled, before it was ours, as the one that supplies it.
    const enrolled = { ...parseServices({ FG_ID_SERVICE_TRAINING_URL: 'https://training.test', FG_ID_SERVICE_TRAINING_CLAIMS: 'training' })[0], claims: { training: ['training', 'legal_name', 'nickname'], legal_name: ['anything'] } }
    expect(claimsByScope([enrolled])).toMatchObject({ training: ['training'], legal_name: ['legal_name', 'legal_name_verified'] })
  })

  it('says apart what a service has to write to somebody with, and what it may show', () => {
    expect(told(['email'])).toEqual({ email: 'maya@example.com', email_verified: true })
    expect(told(['email_shown'])).toEqual({ email_shown: 'maya@example.com' })
    expect(told(['phone'])).toEqual({ phone_number: '+1 555 010 0000', phone_number_verified: false })
    expect(told(['phone_shown'])).toEqual({ phone_number_shown: '+1 555 010 0000' })
    expect(told(['openid', 'email', 'phone'])).not.toHaveProperty('email_shown')
    // Nobody is shown an address that may be somebody else's.
    expect(told(['email_shown'], { ...MAYA, emailVerified: false })).toEqual({})
    expect(told(['phone_shown'], { ...MAYA, phoneNumber: null })).toEqual({})
  })

  it('is never ticked for them, of those that say more', () => {
    const sensitive = scopeCatalog([]).filter((scope) => scope.sensitive).map(({ name }) => name)
    expect(sensitive).toEqual(expect.arrayContaining(['legal_name', 'email_shown', 'phone_shown']))
  })

  it('is this service’s own to answer', () => {
    for (const claims of ['legal_name', 'email_shown:shown', 'phone_shown:shown', 'training:legal_name', 'training:legal_name_verified', 'training:address_verified', 'training:nickname', 'training:preferred_username', 'training:email_shown', 'training:phone_number_shown']) {
      expect(() => parseServices({ FG_ID_SERVICE_TRAINING_URL: 'https://training.test', FG_ID_SERVICE_TRAINING_CLAIMS: claims }), claims).toThrow(/this service/)
    }
  })
})

describe('what a service may show others', () => {
  it('is asked about in a request for nothing else, and in no other', () => {
    for (const scopes of [['openid', 'email_shown', 'phone_shown'], ['phone_shown', 'openid'], ['email_shown']]) {
      expect(isShowing(scopes)).toBe(true)
      expect(askedIn(scopes)).toEqual(scopes)
    }
    expect(askedIn(['openid', 'email', 'profile', 'email_shown', 'phone_shown', 'membership'])).toEqual(['openid', 'email', 'profile', 'membership'])
    expect(askedIn(['openid', 'offline_access', 'phone_shown'])).toEqual(['openid', 'offline_access'])
    expect(isShowing(['openid'])).toBe(false)
  })
})

describe('what a service is no use without', () => {
  const services = parseServices({
    FG_ID_SERVICE_MEMBERS_URL: 'https://members.test',
    FG_ID_SERVICE_MEMBERS_CLAIMS: 'membership',
    FG_ID_SERVICE_PROCEDURE_URL: 'https://procedure.test',
    FG_ID_SERVICE_PROCEDURE_REQUIRES: 'membership',
    FG_ID_SERVICE_EVENTS_URL: 'https://events.test',
  })
  const everything = new Set(['openid', 'email', 'membership'])

  it('is always shared with it, and with no other', () => {
    expect(isAlwaysShared(services, 'procedure', 'membership', everything)).toBe(true)
    expect(isAlwaysShared(services, 'procedure', 'email', everything)).toBe(false)
    expect(isAlwaysShared(services, 'events', 'membership', everything)).toBe(false)
    expect(isAlwaysShared(services, 'somebody-else', 'membership', everything)).toBe(false)
    expect(isAlwaysShared(services, 'events', 'openid', everything)).toBe(true)
  })

  it('is kept from it all the same where policy says so', () => {
    expect(isAlwaysShared(services, 'procedure', 'membership', new Set(['openid', 'email']))).toBe(false)
  })

  it('is asked again of somebody who had refused it, with nothing else they refused', () => {
    /** As oidc-provider's own keeps it. */
    const grant = (refused: string) => ({
      rejected: { openid: { scope: refused } } as { openid: { scope: string } } | undefined,
      getRejectedOIDCScope() {
        return this.rejected?.openid.scope ?? ''
      },
      rejectOIDCScope(scope: string) {
        this.rejected = { openid: { scope } }
        return undefined
      },
    })
    const refusing = (refused: string, required: string[]) => {
      const given = grant(refused)
      askAgainFor(given, required)
      return given.getRejectedOIDCScope()
    }
    expect(refusing('membership phone', ['membership'])).toBe('phone')
    expect(refusing('membership', ['membership'])).toBe('')
    expect(refusing('phone', ['membership'])).toBe('phone')
    expect(refusing('membership', [])).toBe('membership')
  })
})
