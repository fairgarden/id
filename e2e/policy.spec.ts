import { readFile } from 'node:fs/promises'
import { gunzipSync } from 'node:zlib'
import { expect, test } from '@playwright/test'
import { scope, signUp, uniqueEmail } from './fixtures'

// The server goes by examples/privacy: an organization's documents.

test.describe("the organization's policy", () => {
  test('is shown to anyone, in its own words and in full', async ({ page }) => {
    await page.goto('/policy')
    await expect(page.getByRole('heading', { name: 'Privacy policy', level: 1 })).toBeVisible()
    for (const part of ['What is kept about you', 'Who gets it', 'How long it is kept', 'What you can do']) await expect(page.getByRole('heading', { name: part, exact: true })).toBeVisible()

    // The organization's own policy on it, as its documents have it, with the rules it is read as folded away.
    await expect(page.getByRole('heading', { name: 'Passing on what we know about somebody', exact: true })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'What another service is given', exact: true })).toBeVisible()
    await expect(page.getByRole('listitem').filter({ hasText: 'what it asks for is not where they live;' }).last()).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Having something sent to somebody', exact: true })).toBeVisible()
    // Who is told where to reach them, which they don’t agree to first.
    await expect(page.getByText('Post Room delivers what the others have for you')).toBeVisible()
    await expect(page.getByRole('listitem').filter({ hasText: /^\(iii\)\s*the law requires it\.$/ })).toBeVisible()
    // The first of them is on having an account.
    await expect(page.getByText('guardian-agreed', { exact: false }).first()).toBeHidden()
    await page.getByRole('button', { name: 'Read the Rego' }).first().click()
    await expect(page.getByText('guardian-agreed', { exact: false }).first()).toBeVisible()
    await page.getByRole('button', { name: 'Hide the Rego' }).click()
    // How id goes by them is for reading a decision beside, and is not what somebody came for.
    await expect(page.getByRole('heading', { name: 'The rules behind this' })).toHaveCount(0)

    const { spec } = await (await page.request.get('/api/v1alpha1/policies/current')).json()
    await page.goto(`/policy?revision=${encodeURIComponent(spec.revision)}`)
    await expect(page.getByText('Who may see and change an account', { exact: true })).toBeVisible()
    await expect(page.getByText('What a service may ask you for', { exact: true })).toBeVisible()
    await page.getByRole('button', { name: 'Read examples/privacy/executive/records/giving-a-service-what-it-asks/giving-a-service-what-it-asks.rego' }).click()
    await expect(page.getByText('The organization’s', { exact: true }).filter({ visible: true })).toHaveCount(1)
  })

  test('is there to download whole, for anyone to check a decision with', async ({ page }) => {
    await page.goto('/policy')
    const downloading = page.waitForEvent('download')
    await page.getByRole('link', { name: 'Download for Open Policy Agent' }).click()
    const download = await downloading
    expect(download.suggestedFilename()).toMatch(/^policy-.+\+[0-9a-f]{12}\.tar\.gz$/)
    // With the rules as they were written, which the one that decides goes without.
    expect(gunzipSync(await readFile(await download.path())).toString('latin1')).toContain('Only a service of our own is told where somebody lives.')
    await expect(page).toHaveURL(/\/policy$/)

    // A past one is kept as what it said, so there is nothing to download.
    const { spec } = await (await page.request.get('/api/v1alpha1/policies/current')).json()
    await page.request.get('/api/v1alpha1/sessions/current')
    await page.goto(`/policy?revision=${encodeURIComponent(spec.revision)}`)
    await expect(page.getByRole('link', { name: 'Read the policy in force now' })).toBeVisible()
    await expect(page.getByRole('link', { name: 'Download for Open Policy Agent' })).toHaveCount(0)
  })

  test('is a resource anyone may read, now and as it was', async ({ request }) => {
    const current = await (await request.get('/api/v1alpha1/policies/current')).json()
    expect(current).toMatchObject({
      kind: 'Policy',
      metadata: { name: 'current' },
      spec: {
        engine: 'bundle',
        revision: expect.stringMatching(/\+[0-9a-f]{12}$/),
        organization: { organization: 'Maple Street Community Garden' },
        layers: [
          { path: 'examples/services', role: 'base' },
          { path: 'examples/privacy', role: 'organization' },
        ],
      },
      status: { phase: 'Active', signature: null },
    })

    // Its revision is kept as soon as it is loaded.
    await request.get('/api/v1alpha1/sessions/current')
    const revision = current.spec.revision as string
    const past = await request.get(`/api/v1alpha1/policies/${encodeURIComponent(revision)}`)
    expect(await past.json()).toMatchObject({ metadata: { name: revision }, spec: { revision } })

    const never = await request.get('/api/v1alpha1/policies/2020.01.01%2B000000000000')
    expect(never.status()).toBe(404)
    expect(await never.json()).toMatchObject({ kind: 'Status', reason: 'NotFound' })
  })

  test('keeps what it withholds from a service off the consent screen, and says why', async ({ page, request }) => {
    await signUp(page, { email: uniqueEmail('where'), scope: 'openid residential_address' })
    await expect(scope(page, 'Residential address')).toBeDisabled()
    await expect(page.getByText('Only a service of our own is told where somebody lives.')).toBeVisible()
    await expect(page.getByText('Not Available to Mock Service')).toBeVisible()
    await expect(page.getByRole('link', { name: 'the policy' })).toHaveAttribute('href', /\/policy$/)
  })
})
