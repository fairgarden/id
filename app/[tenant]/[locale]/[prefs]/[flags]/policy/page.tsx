'use client'

import { Suspense, useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { Link as TextLink } from '@fairgarden/design/actions/link'
import { ScrollArea } from '@fairgarden/design/data/scroll-area'
import { Alert } from '@fairgarden/design/feedback/alert'
import { Skeleton, SkeletonText } from '@fairgarden/design/feedback/skeleton'
import { Tag } from '@fairgarden/design/feedback/tag'
import { SpecList, SpecListItem } from '@fairgarden/design/data/spec-list'
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from '@fairgarden/design/disclosure/collapsible'
import type from '@fairgarden/design/utils/type.module.css'
import { resourcePath } from '@fairgarden/id/lib/api/group'
import type { Policy } from '@fairgarden/id/lib/api/schemas'
import { useApi, useMessageOf } from '@fairgarden/id/lib/client/api'
import { localTime } from '@fairgarden/id/lib/client/time'
import { Link, useHref } from '@fairgarden/id/lib/link'
import { Loading } from '@fairgarden/id/lib/ui/Loading'
import { Note, Page, Section, Stack } from '@fairgarden/id/lib/ui/Page'
import { useText } from '@fairgarden/localization/locale'
import { Locale } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/_locales'
import { LocalePolicy } from './_locales'
import styles from './policy.module.css'

type Package = Policy['spec']['packages'][number]
type Related = Package['related']

const text = (value: unknown) => (typeof value === 'string' ? value : undefined)

function RelatedLinks({ related }: { related: Related }) {
  if (related.length === 0) return null
  return (
    <span className={styles.links}>
      {related.map((resource) => (
        <TextLink key={resource.ref} href={resource.ref} rel="noreferrer">
          {resource.description ?? resource.ref}
        </TextLink>
      ))}
    </span>
  )
}

/** Rules or settings as they are written. A long line is scrolled to, with the keyboard too, rather than broken. */
function Code({ label, children }: { label: string; children: string }) {
  return (
    <ScrollArea kind="wide" label={label} className={styles.code}>
      <pre className={type.typeData}>{children}</pre>
    </ScrollArea>
  )
}

/** Whose rules a file holds: the organization's, or the package they came from. */
function LayerTag({ policy, path }: { policy: Policy; path: string | undefined }) {
  const layer = policy.spec.layers.find((candidate) => candidate.path === path)
  if (!layer) return null
  const name = layer.package?.split('/').pop() ?? layer.path
  return (
    <span>
      <Tag>
        {layer.role === 'organization' ? (
          <LocalePolicy.LayerOrganization />
        ) : (
          <LocalePolicy.LayerFrom name={layer.version ? `${name} ${layer.version}` : name} />
        )}
      </Tag>
    </span>
  )
}

function PackageSection({ policy, pkg }: { policy: Policy; pkg: Package }) {
  return (
    <Section title={pkg.title ?? pkg.name}>
      {pkg.description ? <p>{pkg.description}</p> : null}
      <RelatedLinks related={pkg.related} />
      <ul className={styles.list}>
        {pkg.decisions.map((decision) => (
          <li key={decision.path} className={styles.decision}>
            <strong>{decision.title ?? decision.name}</strong>
            {decision.description ? <span>{decision.description}</span> : null}
            <RelatedLinks related={decision.related} />
            <span className={`${type.typeData} ${styles.muted}`}>{decision.path}</span>
          </li>
        ))}
      </ul>
      {pkg.sources.map((source) => (
        <Collapsible key={source.path}>
          <CollapsibleTrigger
            openLabel={
              <span className={styles.path}>
                <LocalePolicy.HideSource path={source.path} />
              </span>
            }
          >
            <span className={styles.path}>
              <LocalePolicy.ReadSource path={source.path} />
            </span>
          </CollapsibleTrigger>
          <CollapsiblePanel>
            <div className={styles.source}>
              <LayerTag policy={policy} path={source.layer} />
              <Code label={source.path}>{source.text}</Code>
            </div>
          </CollapsiblePanel>
        </Collapsible>
      ))}
    </Section>
  )
}

/** The policy as it usually is: what it is for, and what it decides. */
function PolicySkeleton() {
  return (
    <Page
      title={<Locale.Policy />}
      // One of three sentences, all about as long as this one: it takes their lines, at any width.
      lede={
        <SkeletonText>
          <LocalePolicy.PolicyUnnamedLede />
        </SkeletonText>
      }
    >
      <Loading>
        {/* Which version it is, what it was built from and where it is kept, as `fg-dist policy build` says of each, and the whole of it. */}
        <SpecList>
          {['9ch', '10ch', '7ch', '11ch'].map((width) => (
            <SpecListItem key={width} label={<Skeleton width={width} />}>
              <Skeleton width="24ch" />
            </SpecListItem>
          ))}
        </SpecList>
        <Section title={<Skeleton width="16ch" />}>
          <p>
            <Skeleton />
          </p>
          <ul className={styles.list}>
            {['20ch', '26ch'].map((title) => (
              <li key={title} className={styles.decision}>
                <strong>
                  <Skeleton width={title} />
                </strong>
                <Skeleton width="80%" />
                <span className={type.typeData}>
                  <Skeleton width="22ch" />
                </span>
              </li>
            ))}
          </ul>
        </Section>
      </Loading>
    </Page>
  )
}

/**
 * The policy id goes by, for everyone it governs: what each decision is for,
 * in the organization's words, the rules themselves, and where they came
 * from. The rest of the organization's policy is not id's to show, nor is
 * what the organization does not let everybody read. `?revision=` shows one that was in force, for reading a past
 * decision beside the rules that made it. Anyone may read it, signed in or
 * not.
 */
function PolicyDetails() {
  const call = useApi()
  const toHref = useHref()
  const messageOf = useMessageOf()
  const none = useText(LocalePolicy.PolicyNone)
  const settingsLabel = useText(LocalePolicy.Settings)
  const revision = useSearchParams()?.get('revision') ?? undefined
  const asked = revision ?? 'current'
  // Each answer is kept with what it answers, so going from one revision to
  // another never shows the last one's rules, or its error, under the next.
  const [answer, setAnswer] = useState<{ for: string; policy?: Policy; error?: string }>()

  useEffect(() => {
    call<Policy>(`policies/${encodeURIComponent(asked)}`).then(
      (policy) =>
        setAnswer(
          policy?.kind === 'Policy' ? { for: asked, policy } : { for: asked, error: none }
        ),
      (failure: unknown) => setAnswer({ for: asked, error: messageOf(failure) })
    )
  }, [asked, call, messageOf, none])

  const { policy, error } = answer?.for === asked ? answer : {}

  if (error) {
    return (
      <Page title={<Locale.Policy />}>
        <Alert status="danger" statusLabel={<Locale.StatusError />} title={<Locale.LoadFailed />}>
          {error}
        </Alert>
      </Page>
    )
  }
  if (!policy) return <PolicySkeleton />

  const { spec, status } = policy
  const organization = text(spec.organization.organization)
  const source = text(spec.organization.source)
  const settings = spec.settings && typeof spec.settings === 'object' && Object.keys(spec.settings).length > 0

  return (
    <Page
      title={<Locale.Policy />}
      lede={
        spec.engine === 'builtin' ? (
          <LocalePolicy.PolicyBuiltinLede />
        ) : organization ? (
          <LocalePolicy.PolicyLede organization={organization} />
        ) : (
          <LocalePolicy.PolicyUnnamedLede />
        )
      }
    >
      {status.phase === 'Refused' ? (
        <Alert status="danger" statusLabel={<Locale.StatusError />} title={<LocalePolicy.Refused />}>
          {status.message} <LocalePolicy.RefusedDetail />
        </Alert>
      ) : null}
      {status.phase === 'Unavailable' ? (
        <Alert status="danger" statusLabel={<Locale.StatusError />} title={<LocalePolicy.Unavailable />}>
          <LocalePolicy.UnavailableDetail />
        </Alert>
      ) : null}
      {status.phase === 'Undisclosed' ? (
        <Alert
          status="info"
          statusLabel={<Locale.StatusInformation />}
          title={<LocalePolicy.Undisclosed />}
        >
          <LocalePolicy.UndisclosedDetail />
        </Alert>
      ) : null}
      {revision ? (
        <Alert
          status="info"
          statusLabel={<Locale.StatusInformation />}
          title={<LocalePolicy.PastRevision revision={revision} />}
        >
          {policy.metadata.creationTimestamp ? (
            <>
              <LocalePolicy.PastRevisionSince since={localTime(policy.metadata.creationTimestamp)} />{' '}
            </>
          ) : null}
          <TextLink render={<Link href="/policy" />}>
            <LocalePolicy.ReadCurrent />
          </TextLink>
        </Alert>
      ) : null}
      {spec.engine === 'builtin' ? (
        <Note>
          <LocalePolicy.PolicyBuiltinNote />
        </Note>
      ) : null}

      {spec.engine !== 'builtin' ? (
        <SpecList>
          {spec.revision ? (
            <SpecListItem label={<LocalePolicy.Revision />}>
              {/* Its parts keep their order on a page read from right to left. */}
              <bdi>{spec.revision}</bdi>
            </SpecListItem>
          ) : null}
          {spec.commit ? (
            <SpecListItem label={<LocalePolicy.BuiltFrom />}>
              <LocalePolicy.BuiltFromCommit commit={spec.commit.slice(0, 7)} />
            </SpecListItem>
          ) : null}
          {status.signature ? (
            <SpecListItem label={<LocalePolicy.Signed />}>
              <LocalePolicy.SignedWith id={status.signature.keyId.slice(0, 12)} />
            </SpecListItem>
          ) : null}
          {source ? (
            <SpecListItem label={<LocalePolicy.KeptAt />}>
              <TextLink href={source} rel="noreferrer">
                {source.replace(/^https?:\/\//, '')}
              </TextLink>
            </SpecListItem>
          ) : null}
          {/* Only the one in force is kept whole: a past one is kept as what it said. */}
          {spec.engine === 'bundle' && status.phase === 'Active' && !revision ? (
            <SpecListItem label={<Locale.Policy />}>
              <TextLink href={toHref(resourcePath('', 'policies/current/bundle'))} download>
                <LocalePolicy.DownloadPolicy />
              </TextLink>
            </SpecListItem>
          ) : null}
        </SpecList>
      ) : null}
      {spec.withheld ? (
        <Note>
          <LocalePolicy.Withheld />
        </Note>
      ) : null}

      {spec.packages.map((pkg) => (
        <PackageSection key={pkg.name} policy={policy} pkg={pkg} />
      ))}

      {settings ? (
        <Section title={<LocalePolicy.Settings />}>
          <Collapsible>
            <CollapsibleTrigger openLabel={<LocalePolicy.HideSettings />}>
              <LocalePolicy.ReadSettings />
            </CollapsibleTrigger>
            <CollapsiblePanel>
              <Code label={settingsLabel}>{JSON.stringify(spec.settings, null, 2)}</Code>
            </CollapsiblePanel>
          </Collapsible>
        </Section>
      ) : null}

      <Stack>
        <Note>
          <LocalePolicy.PolicyRecorded />
        </Note>
      </Stack>
    </Page>
  )
}

export default function PolicyPage() {
  return (
    <Suspense fallback={<PolicySkeleton />}>
      <PolicyDetails />
    </Suspense>
  )
}
