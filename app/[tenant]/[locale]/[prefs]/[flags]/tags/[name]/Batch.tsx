'use client'

import { Fragment, useId, useMemo, useRef, useState, type ReactNode } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@fairgarden/design/actions/button'
import { Link as TextLink } from '@fairgarden/design/actions/link'
import { Alert } from '@fairgarden/design/feedback/alert'
import { Skeleton } from '@fairgarden/design/feedback/skeleton'
import type { NameTagBatch, NameTagTray, NameTagTrayList } from '@fairgarden/id/lib/api/schemas'
import { ApiFailure, LESS_PATIENCE, sendAndLook, useApi, useMessageOf, type Call } from '@fairgarden/id/lib/client/api'
import { useAccess } from '@fairgarden/id/lib/client/checking'
import { keepPictures, keepTags } from '@fairgarden/id/lib/client/files'
import { focusOnceGone } from '@fairgarden/id/lib/client/focus'
import { localTime } from '@fairgarden/id/lib/client/time'
import { withoutIt } from '@fairgarden/id/lib/client/without'
import { Link, useHref } from '@fairgarden/id/lib/link'
import { trayPage } from '@fairgarden/id/lib/pages'
import { laidOut } from '@fairgarden/id/lib/tag/page'
import type { TagSize } from '@fairgarden/id/lib/tag/size'
import { Drawn } from '@fairgarden/id/lib/ui/Drawn'
import { Failure } from '@fairgarden/id/lib/ui/Failure'
import { Loading } from '@fairgarden/id/lib/ui/Loading'
import { Note, Section, Stack } from '@fairgarden/id/lib/ui/Page'
import { SignedIn } from '@fairgarden/id/lib/ui/SignedIn'
import { useText } from '@fairgarden/localization/locale'
import { Locale } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/_locales'
import { LocaleTags } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/tags/_locales'
import { Download } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/tags/Download'
import { ColorOf } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/tags/ColorOf'
import { PrintWithout } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/tags/PrintWithout'
import { Names, NamesOrCount } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/tags/Names'
import { notKnown } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/tags/People'
import { useSides, useSince } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/tags/Organization'
import styles from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/tags/tags.module.css'
import { useTrayNames } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/tags/trays'
import { Unknown, type WithoutTags } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/tags/Unknown'
import { LocaleTags as LocaleBatch } from './_locales'
import { Chips, useWrites } from './Chips'
import { CheckFirst, TraySteps } from './TraySteps'
import { useStillRight } from './useStillRight'

type Tag = NameTagBatch['status']['tags'][number]
type Person = NameTagBatch['status']['outdated'][number]
interface Found {
  batch: NameTagBatch
  trays: NameTagTray[]
}
type Loaded = { found?: Found; without?: WithoutTags }
/** Have something made of these tags, once it is known that all of them are still right. */
type OnceRight = (tags: readonly Tag[], make: () => Promise<void>) => () => Promise<ReactNode | void>

const loadWith = (name: string, access: ReturnType<typeof useAccess>) => (call: Call): Promise<Loaded> =>
  Promise.all([call<NameTagBatch>(`nametagbatches/${name}`), call<NameTagTrayList>('nametagtrays')]).then(([batch, { items: trays }]) => ({ found: { batch, trays } }), async (failure: unknown): Promise<Loaded> => {
    const unknown = notKnown(failure)
    return unknown ? { without: unknown } : withoutIt(access)(failure)
  })

const useTagSides = () => {
  const [sides, sinceOf] = [useSides(), useSince()]
  return (tag: Tag, size: TagSize) => sides({ ...tag, since: sinceOf(tag.memberSince) }, size)
}

/** Stands for a name in words that are asked for once and used for each. */
const NAME = '\uE000'
const useSideNames = () => {
  const front = useText(LocaleBatch.FrontOf, { name: NAME })
  const back = useText(LocaleBatch.BackOf, { name: NAME })
  return { front: (name: string) => front.replace(NAME, name), back: (name: string) => back.replace(NAME, name) }
}

/**
 * Cards in a tray: the PDF, and how it is printed. `batch` is what they are
 * called, for the way back from the tray's page. The tray is read again for
 * the PDF: it may have been put right since this page was opened, in another
 * tab or by somebody else. With no answer it is as it was here.
 */
function InTray({ name, batch, tray: before, tags, onceRight }: { name: string; batch: string; tray: NameTagTray; tags: readonly Tag[]; onceRight: OnceRight }) {
  const sides = useTagSides()
  const names = useTrayNames()
  const call = useApi()
  const [tray, setTray] = useState(before)
  const trayName = tray.metadata.name!
  const download = async () => {
    const now = await call<NameTagTrayList>('nametagtrays', { patience: LESS_PATIENCE }).then(({ items }) => items.find(({ metadata }) => metadata.name === trayName), () => undefined)
    const newest = now && laidOut(now) ? now : tray
    setTray(newest)
    await keepTags(`${name}-${trayName}`, laidOut(newest)!, tags.map((tag) => sides(tag, 'Card')))
  }
  return (
    <>
      <p>
        {names[trayName]}.{' '}
        <TextLink render={<Link href={trayPage(trayName, batch)} />}>
          <LocaleTags.SetUpTray />
        </TextLink>
      </p>
      <CheckFirst tray={tray} to={trayPage(trayName, batch)} />
      <div>
        <Download solid make={onceRight(tags, download)}>
          <LocaleBatch.DownloadPdf />
        </Download>
      </div>
      <TraySteps tray={tray} people={tags} open={<LocaleTags.StepOpen />} />
    </>
  )
}

/**
 * Make tags again, for some of those in a batch: a batch of their own, the
 * same otherwise, and on to that. `onChanged` is for where one of them can't
 * have a tag any more, or goes by another name since they were shown.
 */
const useAgain = ({ on, memberSince }: NameTagBatch['spec'], onChanged: () => Promise<void>) => {
  const call = useApi()
  const messageOf = useMessageOf()
  const router = useRouter()
  const toHref = useHref()
  /** Whose are being made, or could not be. */
  const [{ busy, failed, error }, setState] = useState<{ busy?: string; failed?: string; error?: string }>({})
  /** Of what is being made for whom: the same when it is tried again, as it may have been made and nobody heard. */
  const names = useRef(new Map<string, string>())
  const again = async (people: readonly Pick<Person, 'username' | 'person'>[]) => {
    const whose = people.map(({ username }) => username).join(' ')
    setState({ busy: whose })
    const next = names.current.get(whose) ?? crypto.randomUUID()
    names.current.set(whose, next)
    try {
      await sendAndLook(
        () => call<NameTagBatch>('nametagbatches', { method: 'POST', body: { metadata: { name: next }, spec: { on, memberSince, people: people.map(({ username, person }) => ({ username, person })) } } }),
        () => call<NameTagBatch>(`nametagbatches/${next}`)
      )
      names.current.delete(whose)
      router.push(toHref(`/tags/${next}`))
    } catch (failure) {
      if (failure instanceof ApiFailure && failure.code === 409) await onChanged()
      setState({ failed: whose, error: messageOf(failure) })
    }
  }
  return { again, busy, failed, error }
}
type Again = ReturnType<typeof useAgain>

/** The tags as they are printed, how each name stands, and the way to another of one, whose card is spoiled or lost. As pictures, each side can be downloaded by itself. */
function Tags({ tags, size, pictures, onceRight, making: { again, busy, failed, error } }: { tags: readonly Tag[]; size: TagSize; pictures: boolean; onceRight: OnceRight; making: Again }) {
  const sides = useTagSides()
  const names = useSideNames()
  const words = { front: useText(LocaleBatch.Front), back: useText(LocaleBatch.Back) }
  const id = useId()
  return (
    <Section title={<LocaleBatch.TheTags />}>
      <ul className={styles.tags}>
        {tags.map((tag, place) => {
          const drawn = sides(tag, size)
          return (
            <li key={tag.username}>
              <div className={styles.sides}>
                {(['front', 'back'] as const).map((which) => {
                  const its = `${id}-${place}-${which}`
                  return (
                    <div key={which} className={styles.group}>
                      <Drawn id={its} side={drawn[which]} label={names[which](tag.person)} className={styles.side} />
                      {pictures ? (
                        <div>
                          <Download of={its} make={onceRight([tag], () => keepPictures(tag.username, [{ name: `${tag.username}-${words[which]}`, side: drawn[which] }]))}>
                            <LocaleBatch.Download />
                          </Download>
                        </div>
                      ) : null}
                    </div>
                  )
                })}
              </div>
              <span className={styles.facts}>
                <span id={`${id}-${place}-whose`} className={styles.username}>
                  <bdi>{tag.username}</bdi>
                </span>
                <span>{tag.checked ? <LocaleTags.NameChecked /> : <LocaleTags.NameUnchecked />}</span>
                <span>{tag.locked ? <LocaleTags.NameLocked /> : <LocaleBatch.NameUnlocked />}</span>
                <ColorOf color={tag.color} role={tag.role} />
              </span>
              <div>
                <Button
                  size="sm"
                  id={`${id}-${place}-again`}
                  aria-labelledby={`${id}-${place}-again ${id}-${place}-whose`}
                  onClick={() => again([tag])}
                  disabled={busy !== undefined}
                  focusableWhenDisabled
                  aria-busy={busy === tag.username || undefined}
                >
                  {busy === tag.username ? <LocaleTags.Making /> : <LocaleBatch.MakeThisAgain />}
                </Button>
              </div>
              {failed === tag.username ? <Failure title={<LocaleTags.NoTagMade />}>{error}</Failure> : null}
            </li>
          )
        })}
      </ul>
    </Section>
  )
}

function AllPictures({ name, tags, onceRight }: { name: string; tags: readonly Tag[]; onceRight: OnceRight }) {
  const sides = useTagSides()
  const words = { front: useText(LocaleBatch.Front), back: useText(LocaleBatch.Back) }
  const colored = tags.filter(({ color }) => color !== 'White').length
  return (
    <>
      <p>{colored === 0 ? <LocaleBatch.PicturesNote /> : colored === tags.length ? <LocaleBatch.PicturesNoteColor /> : <LocaleBatch.PicturesNoteBoth />}</p>
      <div>
        <Download
          solid
          make={onceRight(tags, () =>
            keepPictures(
              name,
              tags.flatMap((tag) => {
                const { front, back } = sides(tag, 'Card')
                return [
                  { name: `${tag.username}-${words.front}`, side: front },
                  { name: `${tag.username}-${words.back}`, side: back },
                ]
              })
            )
          )}
        >
          <LocaleBatch.DownloadAll />
        </Download>
      </div>
    </>
  )
}

/**
 * One step for all of their names, as each is on a tag now. Whoever may lock is
 * another question than whoever may make them. Where one of them goes by
 * another name by now, or is gone, their tag is wrong: `onChanged` is told
 * whose, and takes it off the page.
 */
function Locking({ tags, onLocked, onChanged }: { tags: readonly Tag[]; onLocked: (username: string) => void; onChanged: (usernames: readonly string[]) => Promise<void> }) {
  const call = useApi()
  const messageOf = useMessageOf()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string>()
  const [not, setNot] = useState<{ changed: boolean; refused: Tag[] }>({ changed: false, refused: [] })
  const said = useRef<HTMLDivElement>(null)
  const own = tags.some((tag) => tag.own && !tag.locked)
  const open = tags.filter((tag) => !tag.locked && !tag.own)

  const lock = async () => {
    setBusy(true)
    setError(undefined)
    const [changed, refused]: [string[], Tag[]] = [[], []]
    for (const tag of open) {
      try {
        // Sent twice it is done once.
        await call('detaillocks', { method: 'POST', body: { spec: { detail: 'PreferredName', username: tag.username, person: tag.person } } })
        onLocked(tag.username)
      } catch (failure) {
        const code = failure instanceof ApiFailure ? failure.code : 0
        if (code === 409 || code === 404) changed.push(tag.username)
        else if (code === 403) refused.push(tag)
        else {
          setError(messageOf(failure))
          break
        }
      }
    }
    if (changed.length > 0) await onChanged(changed)
    setNot({ changed: changed.length > 0, refused })
    setBusy(false)
    focusOnceGone(() => said.current)
  }

  return (
    <Section title={<LocaleBatch.LockTitle />}>
      <div ref={said} tabIndex={-1} className={styles.group}>
        <p>
          <LocaleBatch.LockNote />
        </p>
        <p role="status">{open.length === 0 && !own ? <LocaleBatch.AllLocked /> : null}</p>
        {not.changed ? (
          <p>
            <LocaleBatch.LockChanged />
          </p>
        ) : null}
        {not.refused.length > 0 ? (
          <p>
            <LocaleBatch.LockRefused /> <Names people={not.refused} />
          </p>
        ) : null}
        {own ? (
          <Note>
            <LocaleBatch.LockOwn />
          </Note>
        ) : null}
        {error ? <Failure title={<Locale.SaveFailed />}>{error}</Failure> : null}
      </div>
      {open.length > 0 ? (
        <div>
          <Button onClick={lock} disabled={busy} focusableWhenDisabled aria-busy={busy || undefined}>
            {busy ? <Locale.Saving /> : <LocaleBatch.LockNames />}
          </Button>
        </div>
      ) : null}
    </Section>
  )
}

/** Those whose tags are not printed as they are: out of date, to be made again as they are now, or not possible any more. */
function LeftOut({ status: { tags, outdated, impossible }, making: { again, busy, failed, error } }: { status: NameTagBatch['status']; making: Again }) {
  const whose = outdated.map(({ username }) => username).join(' ')
  const whys = [
    { note: <LocaleBatch.OutdatedNote />, people: outdated.filter(({ reason }) => reason === 'DetailChanged') },
    { note: <LocaleBatch.OutdatedColor />, people: outdated.filter(({ reason }) => reason === 'ColorChanged') },
  ].flatMap(({ note, people }) => (people.length > 0 ? [<Fragment key={people[0].reason}>{note} <Names people={people} /></Fragment>] : []))
  return (
    <>
      {outdated.length > 0 ? (
        <Alert
          status="warning"
          statusLabel={<Locale.StatusWarning />}
          title={<LocaleBatch.OutdatedTitle />}
          action={
            <Button onClick={() => again(outdated)} disabled={busy !== undefined} focusableWhenDisabled aria-busy={busy === whose || undefined}>
              {busy === whose ? <LocaleTags.Making /> : <LocaleBatch.MakeAgain />}
            </Button>
          }
        >
          {whys.length === 1 ? (
            whys
          ) : (
            <Stack tight>
              {whys.map((why) => (
                <p key={why.key}>{why}</p>
              ))}
            </Stack>
          )}
        </Alert>
      ) : null}
      {failed !== undefined && !tags.some(({ username }) => username === failed) ? <Failure title={<LocaleTags.NoTagMade />}>{error}</Failure> : null}
      {impossible.length > 0 ? (
        <Alert status="warning" statusLabel={<Locale.StatusWarning />} title={<LocaleBatch.ImpossibleTitle />}>
          <LocaleBatch.ImpossibleNote /> <NamesOrCount people={impossible} />
        </Alert>
      ) : null}
    </>
  )
}

function Batch({ found: { batch, trays } }: { found: Found }) {
  const call = useApi()
  const name = batch.metadata.name!
  const { on } = batch.spec
  const { by, may } = batch.status
  /** With what is done here since they were read, and what turned out to be another by then. */
  const [status, setStatus] = useState(batch.status)
  const { tags } = status
  const tray = on.kind === 'Tray' ? trays.find(({ metadata }) => metadata.name === on.tray) : undefined
  const change = (username: string, to: Partial<Tag>) => setStatus((before) => ({ ...before, tags: before.tags.map((tag) => (tag.username === username ? { ...tag, ...to } : tag)) }))
  const leftOut = useRef<HTMLDivElement>(null)
  /** Read them again: some are not right any more, `those` for sure, which are gone from the page whether or not there is an answer. */
  const readAgain = async (those: readonly string[] = []) => {
    const now = await call<NameTagBatch>(`nametagbatches/${name}`).catch(() => undefined)
    setStatus((before) => now?.status ?? { ...before, tags: before.tags.filter(({ username }) => !those.includes(username)) })
    // Where what the keyboard was on went with them.
    focusOnceGone(() => leftOut.current)
  }
  const stillRight = useStillRight(name, (now) => {
    setStatus(now)
    focusOnceGone(() => leftOut.current)
  })
  const onceRight: OnceRight = (some, make) => async () => (await stillRight(some.map(({ username }) => username))) ?? make()
  const making = useAgain(batch.spec, readAgain)
  const made = localTime(batch.metadata.creationTimestamp!)
  /** On a phone that writes them, that is what this page was opened for. */
  const writes = useWrites()
  return (
    <>
      <p>
        {by ? <LocaleTags.MadeBy made={made} name={by} /> : <LocaleTags.MadeOn made={made} />} ·{' '}
        <TextLink render={<Link href="/tags" />}>
          <LocaleBatch.AllTags />
        </TextLink>
        {writes && tags.length > 0 ? (
          <>
            {' · '}
            <TextLink href="#chips">
              <LocaleBatch.Chips />
            </TextLink>
          </>
        ) : null}
      </p>
      <div ref={leftOut} tabIndex={-1} className={styles.leftOut}>
        <LeftOut status={status} making={making} />
      </div>
      {tags.length > 0 ? (
        <>
          <Section title={<LocaleBatch.Print />}>
            {tray ? <InTray name="name-tags" batch={name} tray={tray} tags={tags} onceRight={onceRight} /> : null}
            {on.kind === 'Pictures' ? <AllPictures name="name-tags" tags={tags} onceRight={onceRight} /> : null}
            {'size' in on ? (
              <Stack>
                <p>
                  <LocaleBatch.PaperNote />
                </p>
                <div>
                  <Button variant="solid" render={<Link href={`/tags/${name}/print`} />} nativeButton={false}>
                    <LocaleTags.OpenPrintPage />
                  </Button>
                </div>
              </Stack>
            ) : null}
          </Section>
          <Tags tags={tags} size={'size' in on ? on.size : 'Card'} pictures={on.kind === 'Pictures'} onceRight={onceRight} making={making} />
          {may.lock ? <Locking tags={tags} onLocked={(username) => change(username, { locked: true })} onChanged={readAgain} /> : null}
          <Chips batch={name} tags={tags} onChanged={(username, chipTimestamp) => change(username, { chipTimestamp })} />
        </>
      ) : null}
    </>
  )
}

export function BatchPage({ name }: { name: string }) {
  const access = useAccess()
  const load = useMemo(() => loadWith(name, access), [name, access])
  return (
    <SignedIn
      key={name}
      page="/tags"
      at={`/tags/${name}`}
      title={<Locale.NameTags />}
      without={<PrintWithout to={`/tags/${name}/print`} />}
      load={load}
      loading={() => (
        <Loading>
          <Section title={<LocaleBatch.Print />}>
            <Skeleton width="24ch" />
          </Section>
        </Loading>
      )}
    >
      {({ found, without }) =>
        found ? (
          <Batch found={found} />
        ) : without === 'gone' ? (
          <p>
            <LocaleTags.NoneSuch />{' '}
            <TextLink render={<Link href="/tags" />}>
              <LocaleBatch.AllTags />
            </TextLink>
          </p>
        ) : (
          <Unknown without={without!} />
        )
      }
    </SignedIn>
  )
}
