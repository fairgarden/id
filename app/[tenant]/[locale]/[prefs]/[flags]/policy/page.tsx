'use client'

import { Suspense, useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { Alert } from '@fairgarden/design/feedback/alert'
import { Tag } from '@fairgarden/design/feedback/tag'
import { SpecList, SpecListItem } from '@fairgarden/design/data/spec-list'
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from '@fairgarden/design/disclosure/collapsible'
import type from '@fairgarden/design/utils/type.module.css'
import type { Policy } from '@fairgarden/id/lib/api/schemas'
import { useApi, useMessageOf } from '@fairgarden/id/lib/client/api'
import { localTime } from '@fairgarden/id/lib/client/time'
import { Link } from '@fairgarden/id/lib/link'
import { Note, Panel, Section, Stack } from '@fairgarden/id/lib/ui/Panel'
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
        <a key={resource.ref} href={resource.ref} rel="noreferrer">
          {resource.description ?? resource.ref}
        </a>
      ))}
    </span>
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
          <CollapsibleTrigger openLabel={<LocalePolicy.HideSource path={source.path} />}>
            <LocalePolicy.ReadSource path={source.path} />
          </CollapsibleTrigger>
          <CollapsiblePanel>
            <div className={styles.source}>
              <LayerTag policy={policy} path={source.layer} />
              <pre className={`${type.typeData} ${styles.code}`}>{source.text}</pre>
            </div>
          </CollapsiblePanel>
        </Collapsible>
      ))}
    </Section>
  )
}

/**
 * The policy in force, for everyone it governs: what each decision is for,
 * in the organization's words, the rules themselves, and where they came
 * from. `?revision=` shows one that was in force, for reading a past
 * decision beside the rules that made it. Anyone may read it, signed in or
 * not.
 */
function PolicyDetails() {
  const call = useApi()
  const messageOf = useMessageOf()
  const none = useText(LocalePolicy.PolicyNone)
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
      <Panel title={<LocalePolicy.Policy />}>
        <Alert status="danger" statusLabel={<Locale.StatusError />} title={<Locale.LoadFailed />}>
          {error}
        </Alert>
      </Panel>
    )
  }
  if (!policy) return <Panel title={<LocalePolicy.Policy />} wide />

  const { spec, status } = policy
  const organization = text(spec.organization.organization)
  const source = text(spec.organization.source)
  const settings = spec.settings && typeof spec.settings === 'object' && Object.keys(spec.settings).length > 0

  return (
    <Panel
      wide
      eyebrow={organization}
      title={<LocalePolicy.Policy />}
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
          <Link href="/policy">
            <LocalePolicy.ReadCurrent />
          </Link>
        </Alert>
      ) : null}
      {spec.engine === 'builtin' ? (
        <Note>
          <LocalePolicy.PolicyBuiltinNote />
        </Note>
      ) : null}

      {spec.engine !== 'builtin' ? (
        <SpecList>
          {spec.revision ? <SpecListItem label={<LocalePolicy.Revision />}>{spec.revision}</SpecListItem> : null}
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
              <a href={source} rel="noreferrer">
                {source.replace(/^https?:\/\//, '')}
              </a>
            </SpecListItem>
          ) : null}
        </SpecList>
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
              <pre className={`${type.typeData} ${styles.code}`}>{JSON.stringify(spec.settings, null, 2)}</pre>
            </CollapsiblePanel>
          </Collapsible>
        </Section>
      ) : null}

      <Stack>
        <Note>
          <LocalePolicy.PolicyRecorded />
        </Note>
      </Stack>
    </Panel>
  )
}

export default function PolicyPage() {
  return (
    <Suspense>
      <PolicyDetails />
    </Suspense>
  )
}
