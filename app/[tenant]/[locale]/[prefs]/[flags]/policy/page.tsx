'use client'

import { Suspense, useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { Link as TextLink } from '@fairgarden/design/actions/link'
import { ScrollArea } from '@fairgarden/design/data/scroll-area'
import { Alert } from '@fairgarden/design/feedback/alert'
import { Skeleton } from '@fairgarden/design/feedback/skeleton'
import { Tag } from '@fairgarden/design/feedback/tag'
import { SpecList, SpecListItem } from '@fairgarden/design/data/spec-list'
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from '@fairgarden/design/disclosure/collapsible'
import type from '@fairgarden/design/utils/type.module.css'
import { resourcePath } from '@fairgarden/id/lib/api/group'
import type { Policy } from '@fairgarden/id/lib/api/schemas'
import { useApi, useMessageOf } from '@fairgarden/id/lib/client/api'
import { useSession } from '@fairgarden/id/lib/client/session'
import { localTime } from '@fairgarden/id/lib/client/time'
import { Link, useHref } from '@fairgarden/id/lib/link'
import { Loading } from '@fairgarden/id/lib/ui/Loading'
import { NoScripts } from '@fairgarden/id/lib/ui/NoScripts'
import { Note, Page, Section, Stack } from '@fairgarden/id/lib/ui/Page'
import { Words } from '@fairgarden/id/lib/ui/Words'
import { useText } from '@fairgarden/localization/locale'
import { Locale } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/_locales'
import { LocalePolicy } from './_locales'
import { PrivacySections, Services } from './Privacy'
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
      <pre className={type.typeData} dir="ltr">
        {children}
      </pre>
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

/**
 * The organization's own policies on this, as its documents are read: the
 * words that were adopted, and under them, folded away, the Rego a program
 * reads them as. Where a policy has no page, what its Rego says in words.
 */
function OwnPolicies({ policy }: { policy: Policy }) {
  // Each is where a link to it says, once there is something there.
  useEffect(() => {
    const { hash } = window.location
    if (hash.length > 1) document.getElementById(decodeURIComponent(hash.slice(1)))?.scrollIntoView()
  }, [])
  return policy.spec.pages.map(({ id, title, words, packages, ...page }) => {
    const read = policy.spec.packages.filter(({ name }) => packages.includes(name))
    return (
      <Stack key={id}>
        <h3 id={id} className={type.typeSubhead}>
          <bdi>{title}</bdi>
        </h3>
        {words ? <Words>{words}</Words> : null}
        <Cited documents={policy.spec.documents} {...page} />
        {read.map((pkg) => (
          <Stack key={pkg.name}>
            {read.length > 1 ? (
              <strong>
                <bdi>{pkg.title ?? pkg.name}</bdi>
              </strong>
            ) : null}
            {words
              ? null
              : pkg.decisions.map(({ path, description }) =>
                  description ? (
                    <p key={path} dir="auto" className={styles.words}>
                      {description}
                    </p>
                  ) : null
                )}
            <RelatedLinks related={[...pkg.related, ...pkg.decisions.flatMap(({ related }) => related)]} />
            {pkg.sources.map((source) => (
              <Source key={source.path} policy={policy} source={source} named={pkg.sources.length > 1} />
            ))}
          </Stack>
        ))}
      </Stack>
    )
  })
}

/**
 * Where it is in the organization's documents, for somebody who can open them
 * there: they are for its members, and this says so to whoever is signed in,
 * as nothing here knows who is one.
 */
function Cited({ documents, cited, policy }: Pick<Policy['spec']['pages'][number], 'cited' | 'policy'> & { documents: string | undefined }) {
  const { session } = useSession()
  if (!documents || !cited || !policy || !session?.status.account) return null
  const number = `${cited.number ?? ''}${cited.item ? `(${cited.item})` : ''}`
  const place = [cited.chapter, number].filter(Boolean).join(', ')
  if (!place) return null
  return (
    <span className={type.typeCaption}>
      <TextLink href={`${documents}/${policy.of ? `parents/${encodeURIComponent(policy.of)}/` : ''}policies/${encodeURIComponent(policy.id)}`}>
        {cited.in === 'bylaws' ? <LocalePolicy.CitedBylaws number={number} /> : <LocalePolicy.CitedProcedures place={place} />}
      </TextLink>
    </span>
  )
}

/** A file of rules, folded away: by its name, where there is more than one to tell apart. */
function Source({ policy, source, named = true }: { policy: Policy; source: Package['sources'][number]; named?: boolean }) {
  return (
    <Collapsible>
      <CollapsibleTrigger openLabel={<span className={styles.path}>{named ? <LocalePolicy.HideSource path={source.path} /> : <LocalePolicy.HideRego />}</span>}>
        <span className={styles.path}>{named ? <LocalePolicy.ReadSource path={source.path} /> : <LocalePolicy.ReadRego />}</span>
      </CollapsibleTrigger>
      <CollapsiblePanel>
        <div className={styles.source}>
          <LayerTag policy={policy} path={source.layer} />
          <Code label={source.path}>{source.text}</Code>
        </div>
      </CollapsiblePanel>
    </Collapsible>
  )
}

function PackageSection({ policy, pkg }: { policy: Policy; pkg: Package }) {
  return (
    <Stack>
      <h3 className={type.typeSubhead}>{pkg.title ?? pkg.name}</h3>
      {pkg.description ? <p dir="auto">{pkg.description}</p> : null}
      <RelatedLinks related={pkg.related} />
      <ul className={styles.list}>
        {pkg.decisions.map((decision) => (
          <li key={decision.path} className={styles.decision}>
            <strong>{decision.title ?? decision.name}</strong>
            {decision.description ? <span className={styles.words} dir="auto">{decision.description}</span> : null}
            <RelatedLinks related={decision.related} />
            <span className={`${type.typeData} ${styles.muted}`}>{decision.path}</span>
          </li>
        ))}
      </ul>
      {pkg.sources.map((source) => (
        <Source key={source.path} policy={policy} source={source} />
      ))}
    </Stack>
  )
}

/** The page as it usually is. What is the same everywhere is there from the start. */
function PolicySkeleton() {
  return (
    <Page title={<Locale.Policy />} lede={<LocalePolicy.PrivacyLede />}>
      <NoScripts />
      <PrivacySections privacy={undefined} />
      <div className={styles.waits}>
        <Loading>
          {/* Which version it is, what it was built from and where it is kept, as `fg-dist policy build` says of each, and the whole of it. */}
          <SpecList>
            {['9ch', '10ch', '7ch', '11ch'].map((width) => (
              <SpecListItem key={width} label={<Skeleton width={width} />}>
                <Skeleton width="24ch" />
              </SpecListItem>
            ))}
          </SpecList>
        </Loading>
      </div>
    </Page>
  )
}

/**
 * A privacy policy, for everyone who has an account here or is thinking of
 * it: what is kept about them, who gets it, how long for and what they can do
 * about it, and what the organization's own policies say of that, which are
 * the ones id goes by. The rest of the organization's policy is not id's to
 * show. `?revision=` shows the rules that were in force, for reading a past
 * decision beside them. Anyone may read it, signed in or not.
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
  const source = text(spec.organization.source)
  const settings = spec.settings && typeof spec.settings === 'object' && Object.keys(spec.settings).length > 0

  return (
    <Page
      title={<Locale.Policy />}
      lede={revision ? <LocalePolicy.RulesNote /> : <LocalePolicy.PrivacyLede />}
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
      {revision ? null : (
        <>
          <PrivacySections privacy={spec.privacy} />
          {spec.privacy ? <Services services={spec.privacy.services} /> : null}
          {spec.pages.length > 0 ? (
            <Section title={<LocalePolicy.About />}>
              <OwnPolicies policy={policy} />
            </Section>
          ) : null}
        </>
      )}

      {revision ? (
        <Section title={<LocalePolicy.Rules />}>
          {spec.engine === 'builtin' ? (
            <Note>
              <LocalePolicy.PolicyBuiltinNote />
            </Note>
          ) : null}
          {spec.packages.map((pkg) => (
            <PackageSection key={pkg.name} policy={policy} pkg={pkg} />
          ))}
        </Section>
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

      {revision && settings ? (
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
