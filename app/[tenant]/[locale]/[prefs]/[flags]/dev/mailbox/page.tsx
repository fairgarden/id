'use client'

import { useCallback, useEffect, useState } from 'react'
import { Alert } from '@fairgarden/design/feedback/alert'
import { Button } from '@fairgarden/design/actions/button'
import type { MockMessageList } from '@fairgarden/id/lib/api/schemas'
import { ApiFailure, useApi, useMessageOf } from '@fairgarden/id/lib/client/api'
import { localTime } from '@fairgarden/id/lib/client/time'
import { Note, Panel, Section, Stack } from '@fairgarden/id/lib/ui/Panel'
import { Locale } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/_locales'
import { LocaleDevMailbox } from './_locales'
import styles from './mailbox.module.css'

const linkIn = (text: string) => /https?:\/\/\S+/.exec(text)?.[0]

/**
 * The mock mailbox: every email this service would have sent, while it runs
 * on a local host without SMTP. Checks for new mail every few seconds.
 */
export default function Mailbox() {
  const call = useApi()
  const messageOf = useMessageOf()
  const [messages, setMessages] = useState<MockMessageList['items']>()
  const [error, setError] = useState<{ message: string; off: boolean }>()

  const load = useCallback(async () => {
    try {
      const { items } = await call<MockMessageList>('mockmessages')
      setMessages(items)
      setError(undefined)
    } catch (failure) {
      setError({ message: messageOf(failure), off: failure instanceof ApiFailure && failure.code === 404 })
    }
  }, [call, messageOf])

  // Check now, then every few seconds, for mail a sign-in just sent.
  useEffect(() => {
    const timer = window.setInterval(load, 3000)
    const first = window.setTimeout(load, 0)
    return () => {
      window.clearInterval(timer)
      window.clearTimeout(first)
    }
  }, [load])

  const empty = async () => {
    await call('mockmessages', { method: 'DELETE' })
    await load()
  }

  if (error?.off) {
    return (
      <Panel title={<LocaleDevMailbox.Mailbox />} lede={<LocaleDevMailbox.MailboxOffLede />}>
        <Note>
          <LocaleDevMailbox.MailboxOffNote />
        </Note>
      </Panel>
    )
  }

  return (
    <Panel wide title={<LocaleDevMailbox.Mailbox />} lede={<LocaleDevMailbox.MailboxLede />}>
      {error ? (
        <Alert status="danger" statusLabel={<Locale.StatusError />}>
          {error.message}
        </Alert>
      ) : null}
      <Stack row>
        <Button onClick={empty} disabled={!messages?.length}>
          <LocaleDevMailbox.EmptyMailbox />
        </Button>
      </Stack>
      {messages?.length === 0 ? (
        <Note>
          <LocaleDevMailbox.NothingYet />
        </Note>
      ) : null}
      {messages?.map((message) => {
        const link = linkIn(message.spec.text)
        return (
          <Section key={message.metadata.name} title={message.spec.subject}>
            <p className={styles.meta}>
              <LocaleDevMailbox.SentTo
                address={message.spec.to}
                at={localTime(message.metadata.creationTimestamp ?? '')}
              />
            </p>
            <pre className={styles.body}>{message.spec.text}</pre>
            {link ? (
              <Stack row>
                <Button variant="solid" render={<a href={link} />} nativeButton={false}>
                  <LocaleDevMailbox.OpenLink />
                </Button>
              </Stack>
            ) : null}
          </Section>
        )
      })}
    </Panel>
  )
}
