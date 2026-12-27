'use client'

import { useMemo, useRef, useState, type ReactNode } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@fairgarden/design/actions/button'
import { IndexRow, IndexRowDek, IndexRows, IndexRowsList, IndexRowTitle, IndexRowTitleLink } from '@fairgarden/design/content/index-rows'
import { Skeleton } from '@fairgarden/design/feedback/skeleton'
import { Checkbox } from '@fairgarden/design/forms/checkbox'
import { Form, FormActions } from '@fairgarden/design/forms/form'
import type { NameTagBatch, NameTagBatchList, NameTagSearch } from '@fairgarden/id/lib/api/schemas'
import { ApiFailure, sendAndLook, useApi, useMessageOf, type Call } from '@fairgarden/id/lib/client/api'
import { useAccess } from '@fairgarden/id/lib/client/checking'
import { useMaking, type Pick } from '@fairgarden/id/lib/client/making'
import { localTime } from '@fairgarden/id/lib/client/time'
import { withoutIt, type Without } from '@fairgarden/id/lib/client/without'
import { Link, useHref } from '@fairgarden/id/lib/link'
import { Failure } from '@fairgarden/id/lib/ui/Failure'
import { Loading } from '@fairgarden/id/lib/ui/Loading'
import { Section, Stack } from '@fairgarden/id/lib/ui/Page'
import { SignedIn } from '@fairgarden/id/lib/ui/SignedIn'
import standing from '@fairgarden/id/lib/ui/standing.module.css'
import { useText } from '@fairgarden/localization/locale'
import { Locale } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/_locales'
import { LocaleTags } from './_locales'
import { Names } from './Names'
import { chosenFrom, On, toOn } from './On'
import { notKnown, People } from './People'
import { useTrayNames } from './trays'
import { Unknown, type NotKnown } from './Unknown'

interface Found {
  /** Or what nobody can say now, without which nobody is listed. */
  first: NameTagSearch | NotKnown
  batches: NameTagBatchList['items']
}
type Loaded = { found?: Found; without?: Without }

/** Where they may make tags and only this is not known, the rest of the page is there all the same. */
const unlessUnknown = (failure: unknown): NotKnown => {
  const unknown = notKnown(failure)
  if (!unknown) throw failure
  return unknown
}

const loadWith = (access: ReturnType<typeof useAccess>) => (call: Call): Promise<Loaded> =>
  Promise.all([call<NameTagSearch>('nametagsearches', { method: 'POST', body: { spec: {} } }).catch(unlessUnknown), call<NameTagBatchList>('nametagbatches')]).then(
    ([first, { items: batches }]) => ({ found: { first, batches } }),
    withoutIt(access)
  )

/** Those that tags could not be made for, and why, as far as it is said: `places` are theirs among the picked. */
interface Refused {
  impossible: Pick[]
  changed: Pick[]
}
const refusedOf = (failure: unknown, people: readonly Pick[]): Refused | undefined => {
  const causes = failure instanceof ApiFailure && failure.code === 409 ? (failure.status.details?.causes ?? []) : []
  const those = (wanted: string) => causes.flatMap(({ field, reason }) => (reason === wanted ? (people[Number(/^spec\.people\.(\d+)$/.exec(field ?? '')?.[1])] ?? []) : []))
  const refused = { impossible: those('NotPossible'), changed: those('DetailChanged') }
  return refused.impossible.length + refused.changed.length > 0 ? refused : undefined
}

function Making({ found: { first, batches } }: { found: Found }) {
  const call = useApi()
  const messageOf = useMessageOf()
  const router = useRouter()
  const toHref = useHref()
  const pickSomebody = useText(LocaleTags.PickSomebody)
  const unmeasured = useText(LocaleTags.TrayUnmeasured)
  /** The last that whoever is here made, or else anybody: what they were for is what the next are for. */
  const last = (batches.find(({ status }) => status.own) ?? batches[0])?.spec
  const [{ people, on = chosenFrom(last?.on), memberSince = last?.memberSince ?? true }, change] = useMaking()
  const [busy, setBusy] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [error, setError] = useState<ReactNode>()
  const [refused, setRefused] = useState<Refused>()
  /** Of the tags being made: the same when it is tried again, as they may have been made and nobody heard. */
  const name = useRef<string>(undefined)

  const forget = () => {
    setErrors({})
    setError(undefined)
    setRefused(undefined)
  }
  const pick = (next: (before: readonly Pick[]) => readonly Pick[]) => {
    forget()
    name.current = undefined
    change((before) => ({ ...before, people: next(before.people) }))
  }
  const submit = async () => {
    forget()
    if (people.length === 0) return setError(pickSomebody)
    setBusy(true)
    name.current ??= crypto.randomUUID()
    const batch = name.current
    try {
      await sendAndLook(
        () => call<NameTagBatch>('nametagbatches', { method: 'POST', body: { metadata: { name: batch }, spec: { on: toOn(on), memberSince, people } } }),
        () => call<NameTagBatch>(`nametagbatches/${batch}`)
      )
      change((before) => ({ ...before, people: [] }))
      router.push(toHref(`/tags/${batch}`))
      return
    } catch (failure) {
      const those = refusedOf(failure, people)
      const isTray = failure instanceof ApiFailure && failure.field('spec.on.tray') !== undefined
      setRefused(those)
      if (isTray) setErrors({ tray: unmeasured })
      else if (!those) setError(messageOf(failure))
    }
    setBusy(false)
  }

  return (
    <>
      <People first={first} picks={people} onPick={pick} />
      <Section title={<LocaleTags.CardsOrPaper />}>
        <Form errors={errors} onFormSubmit={submit} busy={busy}>
          <On chosen={on} onChange={(next) => (forget(), (name.current = undefined), change((before) => ({ ...before, on: { ...on, ...next } })))} />
          <Checkbox checked={memberSince} onCheckedChange={(checked) => ((name.current = undefined), change((before) => ({ ...before, memberSince: checked === true })))}>
            <LocaleTags.SaySince />
          </Checkbox>
          {error || refused ? (
            <Failure title={<LocaleTags.NoTagMade />}>
              {error}
              {refused ? (
                <Stack tight>
                  {refused.impossible.length > 0 ? (
                    <p>
                      <LocaleTags.NotPossible /> <Names people={refused.impossible} />
                    </p>
                  ) : null}
                  {refused.changed.length > 0 ? (
                    <p>
                      <LocaleTags.ChangedSince /> <Names people={refused.changed} />
                    </p>
                  ) : null}
                  <div>
                    <Button
                      size="sm"
                      onClick={() => {
                        const out = new Set([...refused.impossible, ...refused.changed].map(({ username }) => username))
                        pick((before) => before.filter(({ username }) => !out.has(username)))
                      }}
                    >
                      <LocaleTags.LeaveOut />
                    </Button>
                  </div>
                </Stack>
              ) : null}
            </Failure>
          ) : null}
          <FormActions>
            <Button type="submit" variant="solid" disabled={busy} aria-busy={busy || undefined}>
              {busy ? <LocaleTags.Making /> : <LocaleTags.MakeTags />}
            </Button>
          </FormActions>
        </Form>
      </Section>
      {batches.length > 0 ? <Before batches={batches} /> : null}
    </>
  )
}

/** What each was made for, in the words it was chosen by. */
function MadeFor({ on }: { on: NameTagBatch['spec']['on'] }) {
  const trays = useTrayNames()
  if (on.kind === 'Tray') return trays[on.tray]
  return { Pictures: <LocaleTags.OnPictures />, Fold: <LocaleTags.OnFold />, Sheets: <LocaleTags.OnSheets /> }[on.kind]
}

/** The last that were made, to print again, or to go on with their chips. */
function Before({ batches }: { batches: NameTagBatchList['items'] }) {
  return (
    <Section title={<LocaleTags.MadeBefore />}>
      <IndexRows kind="event" render={<div />}>
        <IndexRowsList>
          {batches.map(({ metadata, spec, status: { by, people } }) => {
            const made = localTime(metadata.creationTimestamp!)
            return (
              <IndexRow
                key={metadata.name}
                date={
                  <time dateTime={metadata.creationTimestamp} className={standing.when}>
                    {by ? <LocaleTags.MadeBy made={made} name={by} /> : <LocaleTags.MadeOn made={made} />}
                  </time>
                }
              >
                <IndexRowTitle>
                  <IndexRowTitleLink render={<Link href={`/tags/${metadata.name}`} prefetch={false} />}>
                    <Names people={people.map((person, at) => ({ person, username: String(at) }))} />
                  </IndexRowTitleLink>
                </IndexRowTitle>
                <IndexRowDek>
                  <MadeFor on={spec.on} />
                </IndexRowDek>
              </IndexRow>
            )
          })}
        </IndexRowsList>
      </IndexRows>
    </Section>
  )
}

/** Name tags, for whoever may make them: for whom, on what, and those that were made before. */
export default function TagsPage() {
  const access = useAccess()
  const load = useMemo(() => loadWith(access), [access])
  return (
    <SignedIn
      page="/tags"
      title={<Locale.NameTags />}
      lede={<LocaleTags.Lede />}
      load={load}
      loading={() => (
        <Loading>
          <Section title={<LocaleTags.Whose />}>
            <Skeleton width="24ch" />
          </Section>
        </Loading>
      )}
    >
      {({ found, without }) => (found ? <Making found={found} /> : <Unknown without={without!} />)}
    </SignedIn>
  )
}
