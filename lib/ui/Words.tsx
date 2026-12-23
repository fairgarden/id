import type { ComponentProps, ReactNode } from 'react'
import Markdown from 'react-markdown'
import { Link as TextLink } from '@fairgarden/design/actions/link'
import type from '@fairgarden/design/utils/type.module.css'
import styles from './words.module.css'

const Heading = ({ children }: { children?: ReactNode }) => <h4 className={type.typeFieldLabel}>{children}</h4>

const COMPONENTS: ComponentProps<typeof Markdown>['components'] = {
  // The page has headings of its own over these.
  h1: Heading,
  h2: Heading,
  h3: Heading,
  h4: Heading,
  h5: Heading,
  h6: Heading,
  // Another of the policies on this page, or somewhere on the web. Anything else is among the organization's files, and nowhere to go from here.
  a: ({ href, children }) =>
    href?.startsWith('#') ? (
      <TextLink href={href}>{children}</TextLink>
    ) : href && /^(?:https?|mailto):/i.test(href) ? (
      <TextLink href={href} rel="noreferrer">
        {children}
      </TextLink>
    ) : (
      children
    ),
  // "(a)" is its marker, as a section of the bylaws is cited: it needs no bullet beside it.
  li: ({ children }) => {
    const [first, ...rest] = Array.isArray(children) ? (children as ReactNode[]) : [children]
    const [, marker, said] = (typeof first === 'string' && /^(\([a-z]+\))\s+([\s\S]*)$/.exec(first)) || []
    if (!marker) return <li>{children}</li>
    return (
      <li className={styles.lettered}>
        <span className={styles.marker}>{marker}</span>
        {said}
        {rest}
      </li>
    )
  },
  // Whoever reads this is not to be known of by wherever a picture is.
  img: ({ alt }) => alt,
}

/** An organization's own words, as its documents keep them: Markdown, in whatever language and direction those are. */
export function Words({ children }: { children: string }) {
  return (
    <div dir="auto" className={styles.words}>
      <Markdown components={COMPONENTS}>{children}</Markdown>
    </div>
  )
}
