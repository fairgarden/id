import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const send = vi.fn()
vi.mock('resend', () => ({
  Resend: class {
    emails = { send }
  },
}))

describe('sendEmail through Resend', () => {
  const saved = { ...process.env }
  const message = { to: 'person@example.com', subject: 'Hello', text: 'Hi', html: '<p>Hi</p>' }

  beforeEach(() => {
    vi.resetModules()
    send.mockReset()
    process.env.FG_ID_URL = 'https://id.example.com'
    process.env.RESEND_API_KEY = 're_test'
    process.env.RESEND_EMAIL_DOMAIN = 'mail.example.org'
    delete process.env.FG_ID_SMTP_URL
    delete process.env.FG_ID_EMAIL_FROM
    process.env.FG_ID_NAME = 'FairGarden'
  })
  afterEach(() => {
    process.env = { ...saved }
  })

  const sendEmail = async () => {
    const { sendEmail: send } = await import('@fairgarden/id/lib/server/email')
    const { siteFor } = await import('@fairgarden/id/lib/server/site')
    const site = siteFor('id.example.com', { base: 'https://id.example.com' })
    return (message: Parameters<typeof send>[1]) => send(site, message)
  }

  it('sends from the domain the integration verified', async () => {
    send.mockResolvedValue({ data: { id: 'email-1' }, error: null })
    await (await sendEmail())(message)
    expect(send).toHaveBeenCalledWith({ from: 'FairGarden <no-reply@mail.example.org>', ...message })
  })

  it('throws when Resend refuses, since it answers rather than throwing', async () => {
    send.mockResolvedValue({ data: null, error: { name: 'validation_error', message: 'The domain is not verified.' } })
    await expect((await sendEmail())(message)).rejects.toThrow(/The domain is not verified/)
  })
})
