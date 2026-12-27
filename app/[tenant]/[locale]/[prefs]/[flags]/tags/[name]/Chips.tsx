'use client'

import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react'
import { Button } from '@fairgarden/design/actions/button'
import { useToastManager } from '@fairgarden/design/feedback/toast'
import type { NameTagBatch } from '@fairgarden/id/lib/api/schemas'
import { useApi, useMessageOf } from '@fairgarden/id/lib/client/api'
import { focusOnceGone } from '@fairgarden/id/lib/client/focus'
import { localTime } from '@fairgarden/id/lib/client/time'
import { fitsOnChip } from '@fairgarden/id/lib/tag/chip'
import { Failure } from '@fairgarden/id/lib/ui/Failure'
import { Note, Section } from '@fairgarden/id/lib/ui/Page'
import { Said } from '@fairgarden/id/lib/ui/Standing'
import { Locale } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/_locales'
import styles from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/tags/tags.module.css'
import { LocaleTags as LocaleBatch } from './_locales'

type Tag = NameTagBatch['status']['tags'][number]

/** Writing to a chip, in the few browsers that do: not in TypeScript's own list of what a browser has. */
interface NdefWriter {
  write(message: { records: { recordType: 'url'; data: string }[] }, options: { overwrite: boolean; signal: AbortSignal }): Promise<void>
}
type WithNdef = typeof globalThis & { NDEFReader?: new () => NdefWriter }

const never = () => () => {}
/** Whether the chips can be written with this. */
export const useWrites = () => useSyncExternalStore(never, () => 'NDEFReader' in globalThis, () => false)

type Step = 'hold' | 'written' | 'taken' | 'refused' | 'off' | 'unfit' | 'failed'
const SAYS: Record<Step, ReactNode> = {
  hold: <LocaleBatch.ChipHold />,
  written: <LocaleBatch.ChipWritten />,
  taken: <LocaleBatch.ChipTaken />,
  refused: <LocaleBatch.ChipRefused />,
  off: <LocaleBatch.ChipOff />,
  unfit: <LocaleBatch.ChipUnfit />,
  failed: <LocaleBatch.ChipFailed />,
}

/** By the name of what a browser throws, where it means one thing. */
const WHY: Record<string, Step> = { NotSupportedError: 'unfit', NotReadableError: 'off' }
/** Whether this site may use NFC, as far as the browser says. */
const isAllowed = async (): Promise<boolean> => {
  try {
    // Not in TypeScript's own list of what there is to ask about, either.
    return (await navigator.permissions.query({ name: 'nfc' as PermissionName })).state === 'granted'
  } catch {
    return false
  }
}
/**
 * What went wrong. A browser has one name for a site that may not and for a
 * chip with something on it, and another for a phone without NFC and for a
 * card that can't be written: that one is told as both.
 */
const whyOf = async ({ name }: Error): Promise<Step> => {
  if (name === 'NotAllowedError') return (await isAllowed()) ? 'taken' : 'refused'
  return WHY[name] ?? 'failed'
}

/**
 * The chips in the cards, one after the other: whose card is next, its
 * address to write to the chip, and what became of each, which is kept, as
 * the phone that writes them is often not where they were printed. Nothing
 * here locks a chip.
 *
 * No browser says that a card was taken away, and one that is still there is
 * written at once. So a chip that has something on it is left as it is, or
 * the card just written would get the next one's address: to write over it is
 * a press of its own, for each.
 */
export function Chips({ batch, tags, onChanged }: { batch: string; tags: readonly Tag[]; onChanged: (username: string, writtenAt: string | null) => void }) {
  const call = useApi()
  const messageOf = useMessageOf()
  const { add } = useToastManager()
  const writes = useWrites()
  /** Whose card it is: the first that is not written, until they go to another. */
  const [chosen, setChosen] = useState<string>()
  const [step, setStep] = useState<{ of: string; is: Step }>()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string>()
  const card = useRef<HTMLDivElement>(null)
  const writing = useRef<AbortController>(undefined)
  useEffect(() => () => writing.current?.abort(), [])

  const left = tags.filter(({ chipTimestamp }) => chipTimestamp === null)
  const next = tags.find(({ username }) => username === chosen) ?? left[0]
  const goTo = (username: string | undefined) => {
    writing.current?.abort()
    setStep(undefined)
    setError(undefined)
    setChosen(username)
    focusOnceGone(() => card.current)
  }
  /** The one after it that is not written, from the first again after the last. */
  const after = ({ username }: Tag): string | undefined => {
    const at = tags.findIndex((one) => one.username === username)
    return [...tags.slice(at + 1), ...tags.slice(0, at)].find(({ chipTimestamp }) => chipTimestamp === null)?.username
  }

  /** Keep that it was written, or was not after all. */
  const mark = async ({ username }: Tag, written: boolean): Promise<boolean> => {
    setBusy(true)
    setError(undefined)
    let done = false
    try {
      await call(`nametagbatches/${batch}/chip`, { method: 'POST', body: { spec: { username, written } } })
      onChanged(username, written ? new Date().toISOString() : null)
      done = true
    } catch (failure) {
      setError(messageOf(failure))
    }
    setBusy(false)
    return done
  }
  const copy = async ({ address }: Tag) => {
    try {
      await navigator.clipboard.writeText(address)
      add({ id: 'copied', status: 'success', title: <LocaleBatch.AddressCopied /> })
    } catch {
      add({ id: 'copied', status: 'warning', title: <LocaleBatch.AddressNotCopied /> })
    }
  }
  const write = async (tag: Tag, over = false) => {
    // Pressed again, it starts over: one chip is written at a time.
    writing.current?.abort()
    const mine = (writing.current = new AbortController())
    // It stays with this card, as the next is only for them to go to once they have it in their hand.
    setChosen(tag.username)
    setStep({ of: tag.username, is: 'hold' })
    // The button to write over it goes with what is said of the chip.
    if (over) focusOnceGone(() => card.current)
    let ended: Step = 'written'
    try {
      await new (globalThis as WithNdef).NDEFReader!().write({ records: [{ recordType: 'url', data: tag.address }] }, { overwrite: over, signal: mine.signal })
    } catch (failure) {
      ended = await whyOf(failure as Error)
    }
    if (mine.signal.aborted) return
    setStep({ of: tag.username, is: ended })
    if (ended === 'written') await mark(tag, true)
  }

  const following = next && after(next)
  const isWritten = next !== undefined && next.chipTimestamp !== null
  return (
    <Section id="chips" title={<LocaleBatch.Chips />}>
      <p>
        <LocaleBatch.ChipsNote />
      </p>
      {left.length === 0 ? (
        <p>
          <LocaleBatch.ChipsDone />
        </p>
      ) : null}
      {next && (left.length > 0 || chosen) ? (
        // Another for each, so that whatever was said of the last one is gone with it, and the keyboard goes on at the next.
        <div key={next.username} ref={card} tabIndex={-1} className={styles.card}>
          <div>
            <Said>{isWritten ? <LocaleBatch.ChipWrittenAt at={localTime(next.chipTimestamp!)} /> : <LocaleBatch.NextCard />}</Said>
            <p className={styles.whose}>
              <bdi>{next.person}</bdi>
            </p>
            <p className={styles.address}>
              <bdi dir="ltr">{next.address}</bdi>
            </p>
          </div>
          {fitsOnChip(next.address) ? null : (
            <p>
              <LocaleBatch.ChipTooLong />
            </p>
          )}
          <div className={styles.ways}>
            {writes && fitsOnChip(next.address) ? (
              <Button variant="solid" onClick={() => write(next)} aria-busy={step?.is === 'hold' || undefined}>
                <LocaleBatch.WriteToChip />
              </Button>
            ) : null}
            <Button onClick={() => copy(next)}>
              <LocaleBatch.CopyAddress />
            </Button>
            <Button disabled={busy} focusableWhenDisabled onClick={async () => (await mark(next, !isWritten)) && !isWritten && goTo(following)}>
              {isWritten ? <LocaleBatch.MarkUnwritten /> : <LocaleBatch.MarkWritten />}
            </Button>
            {following ? (
              <Button variant="text" onClick={() => goTo(following)}>
                {isWritten ? <LocaleBatch.GoToNext /> : <LocaleBatch.SkipCard />}
              </Button>
            ) : null}
          </div>
          {writes ? (
            <p role="status" className={styles.told}>
              {step?.of === next.username ? SAYS[step.is] : null}
            </p>
          ) : (
            <Note>
              <LocaleBatch.ChipElsewhere />
            </Note>
          )}
          {step?.of === next.username && step.is === 'taken' ? (
            <div>
              <Button onClick={() => write(next, true)}>
                <LocaleBatch.WriteOver />
              </Button>
            </div>
          ) : null}
          {error ? <Failure title={<Locale.SaveFailed />}>{error}</Failure> : null}
        </div>
      ) : null}
      <ul className={styles.chips}>
        {tags.map(({ username, person, chipTimestamp }) => (
          <li key={username}>
            <Button variant="text" size="sm" aria-current={username === next?.username || undefined} onClick={() => goTo(username)}>
              <bdi>{person}</bdi>
            </Button>
            <Said>{chipTimestamp ? <LocaleBatch.ChipWrittenAt at={localTime(chipTimestamp)} /> : <LocaleBatch.ChipUnwritten />}</Said>
          </li>
        ))}
      </ul>
    </Section>
  )
}
