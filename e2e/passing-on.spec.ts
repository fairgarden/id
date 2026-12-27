import http from 'node:http'
import { expect, test, type Browser, type BrowserContext, type Page } from '@playwright/test'
import { ask, emailFor, giveEmail, mockClaims, MOCK, signUp, startSignIn, uniqueEmail } from './fixtures'

/**
 * An account nobody has proven goes to whoever proves its address, and
 * whoever had it is put out. Here that happens while a request of theirs is
 * under way: what it loaded before must not be kept, or work, after.
 */

const ID = 'http://localhost:3110'
const EVERYTHING = 'openid email profile offline_access'

/** What a browser would send with a request here. */
const cookiesOf = async (context: BrowserContext) => (await context.cookies(`${ID}/`)).map(({ name, value }) => `${name}=${value}`).join('; ')

/** Who a browser is signed in as, if anybody. */
const signedInAs = async (page: Page): Promise<string | undefined> =>
  (await (await page.request.get('/api/v1alpha1/sessions/current')).json()).status.account?.name

/** Somebody made an account with an address that is not theirs, and is in it; and whose it is has the code that proves it, and has yet to send it. */
const aboutToPass = async (page: Page, browser: Browser, label: string) => {
  const address = uniqueEmail(label)
  await page.context().clearCookies()
  await signUp(page, { email: address, name: 'Mallory Mistype', scope: EVERYTHING })
  await page.getByRole('button', { name: 'Allow' }).click()
  const { sub } = await mockClaims(page)
  const his = await (await browser.newContext()).newPage()
  await startSignIn(his, EVERYTHING)
  await giveEmail(his, address)
  await expect(his.getByRole('heading', { name: 'Check your email' })).toBeVisible()
  const { code } = await emailFor(page.request, address)
  const uid = his.url().split('/').pop()!
  return {
    account: String(sub),
    his,
    /** He sends it: from when this answers, the account is his. */
    prove: async () => {
      const answer = await his.request.post(`/api/v1alpha1/interactions/${uid}/login`, { data: { spec: { method: 'EmailCode', code } } })
      expect(answer.status()).toBe(200)
      return (await answer.json()).status.returnTo as string
    },
  }
}

/** A request whose body is on its way for as long as it takes: whatever comes before reading it is done, and the rest is not. */
const held = async (path: string, cookie: string, body: string) => {
  let answered: (answer: { status: number; cookies: string[] }) => void
  const answer = new Promise<{ status: number; cookies: string[] }>((resolve) => (answered = resolve))
  const request = http.request(`${ID}${path}`, {
    method: 'POST',
    headers: { cookie, 'content-type': 'application/x-www-form-urlencoded', 'content-length': body.length },
  })
  request.on('response', (response) => {
    response.resume()
    response.on('end', () => answered({ status: response.statusCode!, cookies: response.headers['set-cookie'] ?? [] }))
  })
  request.write(body.slice(0, 1))
  // Long enough for it to have been read who is signed in.
  await new Promise((resolve) => setTimeout(resolve, 400))
  return async () => {
    request.end(body.slice(1))
    return answer
  }
}

test.describe('an account that passes to whoever proves its address', () => {
  test('keeps nobody in it by a request that was under way', async ({ page, browser }) => {
    const { account, his, prove } = await aboutToPass(page, browser, 'held-open')
    expect(await signedInAs(page)).toBe(account)
    const finish = await held('/oidc/session/end/confirm', await cookiesOf(page.context()), 'xsrf=not-this-one')
    const returnTo = await prove()
    expect(await signedInAs(page)).toBeUndefined()
    // It ends as it will, and saves the session it had.
    const { cookies } = await finish()
    expect(await signedInAs(page)).toBeUndefined()
    const context = await browser.newContext()
    await context.addCookies(cookies.map((cookie) => ({ url: ID, name: cookie.slice(0, cookie.indexOf('=')), value: cookie.slice(cookie.indexOf('=') + 1).split(';')[0] })))
    expect(await signedInAs(await context.newPage())).toBeUndefined()
    await context.close()
    expect(await ask(`select id from id_sessions where account_id = '${account}'`)).toEqual([])

    // And he is in it, as after any sign-in.
    await his.goto(returnTo)
    expect(await mockClaims(his)).toMatchObject({ sub: account })
    await his.goto('/account')
    expect(await signedInAs(his)).toBe(account)
    await his.context().close()
  })

  test('leaves nothing issued, begun or signed in to of whoever had it, whenever they send what', async ({ page, browser }) => {
    test.setTimeout(240_000)
    const tries = Number(process.env.E2E_PASSING_TRIES ?? 6)
    const soon = (within: number) => new Promise((resolve) => setTimeout(resolve, Math.random() * within))
    for (let attempt = 0; attempt < tries; attempt += 1) {
      const { account, his, prove } = await aboutToPass(page, browser, `any-time-${attempt}`)
      const cookie = await cookiesOf(page.context())
      // All there is that saves something: signing in to the service, which has a code, then tokens; asking for more; and one held open.
      const again = async () => {
        await soon(60)
        await page.request.get(`${MOCK}/login?scope=${encodeURIComponent(EVERYTHING)}`).catch(() => undefined)
      }
      const more = async () => {
        await soon(60)
        await page.request.get(`${MOCK}/login?scope=${encodeURIComponent('openid phone address')}`).catch(() => undefined)
      }
      const open = async () => {
        const finish = await held('/oidc/session/end/confirm', cookie, 'xsrf=not-this-one')
        await soon(60)
        await finish()
      }
      const passing = soon(60).then(prove)
      await Promise.all([passing, again(), again(), more(), open()])

      const left = await ask(`
        select 'session' as what from id_sessions where account_id = '${account}'
        union all select 'sign-in' from id_interactions where session_account_id = '${account}'
        union all select 'code' from id_authorization_codes c join id_grants g on g.id = c.grant_id where g.account_id = '${account}'
        union all select 'access token' from id_access_tokens t join id_grants g on g.id = t.grant_id where g.account_id = '${account}'
        union all select 'refresh token' from id_refresh_tokens t join id_grants g on g.id = t.grant_id where g.account_id = '${account}'`)
      expect(left, `try ${attempt}`).toEqual([])
      expect(await signedInAs(page), `try ${attempt}`).toBeUndefined()
      // Nor does the service learn more with what it was given.
      expect((await (await page.request.get(`${MOCK}/userinfo`)).json()).body?.sub, `try ${attempt}`).toBeUndefined()

      // It is his, by the same sign-in as ever.
      await his.goto(await passing)
      expect(await mockClaims(his), `try ${attempt}`).toMatchObject({ sub: account })
      expect(await signedInAs(his)).toBe(account)
      await his.context().close()
    }
  })

  test('changes nothing of an ordinary sign-in, a second one in the same browser, and signing out', async ({ page }) => {
    await signUp(page, { email: uniqueEmail('ordinary'), scope: EVERYTHING })
    await page.getByRole('button', { name: 'Allow' }).click()
    const { sub } = await mockClaims(page)
    for (let time = 0; time < 2; time += 1) {
      await page.goto(`${MOCK}/login?scope=${encodeURIComponent(EVERYTHING)}`)
      expect(await mockClaims(page)).toMatchObject({ sub })
      expect(await (await page.request.get(`${MOCK}/userinfo`)).json()).toMatchObject({ status: 200, body: { sub } })
    }
    // Two at once, in one browser: both are in, and it stays signed in.
    await Promise.all([0, 1].map(() => page.request.get(`${MOCK}/login?scope=${encodeURIComponent(EVERYTHING)}`)))
    expect(await signedInAs(page)).toBe(sub)

    // Signed out while something of theirs is held open: that does not sign them in again.
    const finish = await held('/oidc/session/end/confirm', await cookiesOf(page.context()), 'xsrf=not-this-one')
    await page.goto(`${MOCK}/logout`)
    await page.getByRole('button', { name: 'Sign Out' }).click()
    await expect(page.locator('#signed-out')).toBeVisible()
    await finish()
    expect(await signedInAs(page)).toBeUndefined()
    expect(await ask(`select id from id_sessions where account_id = '${sub}'`)).toEqual([])
  })
})
