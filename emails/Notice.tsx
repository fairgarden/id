import { Button } from '@fairgarden/design/email/button'
import { Section } from '@fairgarden/design/email/section'
import { Stack } from '@fairgarden/design/email/stack'
import { Text } from '@fairgarden/design/email/text'
import { AccountEmail, type AccountEmailProps } from './AccountEmail'

export interface NoticeProps extends AccountEmailProps {
  heading: string
  paragraphs: readonly string[]
  /** One of their details, and each thing that was done to it. */
  about?: { what: string; said: readonly string[] }
  link: { url: string; label: string }
  /** What to do about an email that nobody expected. */
  ignore: string
}

/** Something about their account that leads to one page: an address to verify, an invitation, or a detail that somebody checked. */
export function Notice({ heading, paragraphs, about, link, ignore, ...frame }: NoticeProps) {
  return (
    <AccountEmail {...frame} title={heading}>
      <Section density="compact" gap={6}>
        <Text type="h2" as="h1">
          {heading}
        </Text>
        <Stack gap={4}>
          {paragraphs.map((paragraph, place) => (
            <Text key={place}>{paragraph}</Text>
          ))}
        </Stack>
        {about ? (
          <Stack gap={1}>
            <Text type="itemhead" as="h2">
              {about.what}
            </Text>
            {about.said.map((said, place) => (
              <Text key={place}>{said}</Text>
            ))}
          </Stack>
        ) : null}
        <Button variant="solid" size="lg" href={link.url}>
          {link.label}
        </Button>
        <Text type="small" muted>
          {ignore}
        </Text>
      </Section>
    </AccountEmail>
  )
}
