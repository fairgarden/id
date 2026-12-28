import { Button } from '@fairgarden/design/email/button'
import { Section } from '@fairgarden/design/email/section'
import { Stack } from '@fairgarden/design/email/stack'
import { Text } from '@fairgarden/design/email/text'
import { AccountEmail, type AccountEmailProps } from './AccountEmail'

export interface SignInProps extends AccountEmailProps {
  /** What the code is, over it. */
  heading: string
  /** Six digits, to type where they are signing in. */
  code: string
  /** What the link is for, over it. */
  note: string
  link: { url: string; label: string }
  /** How long both are good, and what to do about an email that nobody asked for. */
  ignore: string
}

/** A code to sign in with, and a link for the browser that asked. */
export function SignIn({ heading, code, note, link, ignore, ...frame }: SignInProps) {
  return (
    <AccountEmail {...frame} title={heading}>
      <Section density="compact" gap={7}>
        <Stack gap={3}>
          <Text type="lead" as="h1">
            {heading}
          </Text>
          <Text type="stat">{code}</Text>
        </Stack>
        <Stack gap={4}>
          <Text>{note}</Text>
          <Button variant="solid" size="lg" href={link.url}>
            {link.label}
          </Button>
        </Stack>
        <Text type="small" muted>
          {ignore}
        </Text>
      </Section>
    </AccountEmail>
  )
}
