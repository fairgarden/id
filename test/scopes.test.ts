import { describe, expect, it } from 'vitest'
import { parseServices } from '@fairgarden/id/lib/server/config'
import { askAgainFor } from '@fairgarden/id/lib/server/provider'
import { isAlwaysShared } from '@fairgarden/id/lib/server/scopes'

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
