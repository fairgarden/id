'use client'

import { use, useState, type ReactNode, type SetStateAction } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@fairgarden/design/actions/button'
import { useToastManager } from '@fairgarden/design/feedback/toast'
import { Checkbox } from '@fairgarden/design/forms/checkbox'
import { Field, FieldDescription, FieldError, FieldLabel } from '@fairgarden/design/forms/field'
import { Fieldset, FieldsetLegend } from '@fairgarden/design/forms/fieldset'
import { Form, FormActions } from '@fairgarden/design/forms/form'
import { Input } from '@fairgarden/design/forms/input'
import type { Account, Address, DetailName, DetailRequest, DetailRequestList, DetailValue } from '@fairgarden/id/lib/api/schemas'
import { ApiFailure, LESS_PATIENCE, sendAndLook, useApi, useMessageOf } from '@fairgarden/id/lib/client/api'
import { plainDigits } from '@fairgarden/id/lib/client/digits'
import { aboutLegalNameToo, useNameCheck } from '@fairgarden/id/lib/client/preferred-name'
import { displayNameOf, nameFrom, showsLegalName } from '@fairgarden/id/lib/display-name'
import { DEFAULT_LANGUAGE, type LanguageTag } from '@fairgarden/id/lib/languages'
import { useIndicators, useLocale, useSetLocale } from '@fairgarden/id/lib/link'
import { GenderField, useGender } from '@fairgarden/id/lib/ui/GenderField'
import { LanguageSelect } from '@fairgarden/id/lib/ui/LanguageSelect'
import { Loading } from '@fairgarden/id/lib/ui/Loading'
import { NameQuestion } from '@fairgarden/id/lib/ui/NameQuestion'
import { Refused } from '@fairgarden/id/lib/ui/Refused'
import { useText } from '@fairgarden/localization/locale'
import { Locale } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/_locales'
import { Whole } from '@fairgarden/id/lib/ui/Standing'
import { LocaleAccount } from './_locales'
import { ADDRESS_PARTS, AddressFields, Answer, sameAddress, tidy, Waiting } from './AddressFields'
import { AskingDialog, DetailStanding, valueOf, type Asks } from './DetailStanding'
import { UsernameDialog } from './UsernameDialog'
import { UsernameStanding, type Settling } from './UsernameStanding'

/** Every part, so a merge patch clears the parts left empty. */
const addressPatch = (address: Address | null) =>
  address ? Object.fromEntries(ADDRESS_PARTS.map((part) => [part, address[part] ?? null])) : null

const DETAILS = ['LegalName', 'PreferredName', 'MailingAddress', 'ResidentialAddress'] as const satisfies DetailName[]

/** What is in the form that somebody else can change too: they put a detail right, or it is open in another window. */
interface Typed {
  legalName: string
  preferredName: string
  phoneNumber: string
  mailing: Address
  residential: Address
  sameAsMailing: boolean
}
const typedFrom = ({ spec }: Account): Typed => ({
  legalName: spec.legalName ?? '',
  preferredName: spec.preferredName ?? '',
  phoneNumber: spec.phoneNumber ?? '',
  mailing: spec.mailingAddress ?? {},
  residential: spec.residentialAddress ?? {},
  sameAsMailing: Boolean(spec.residentialAddress) && sameAddress(spec.mailingAddress, spec.residentialAddress),
})
/** Each detail as the form would have it, in the shape it is asked for in. */
const wantedIn = (typed: Typed): Record<DetailName, DetailValue> => ({
  LegalName: { name: nameFrom(typed.legalName) },
  PreferredName: { name: nameFrom(typed.preferredName) },
  MailingAddress: { address: tidy(typed.mailing) },
  ResidentialAddress: { address: tidy(typed.sameAsMailing ? typed.mailing : typed.residential) },
})
const sameValue = (a: DetailValue | null, b: DetailValue | null) => nameFrom(a?.name) === nameFrom(b?.name) && sameAddress(a?.address ?? null, b?.address ?? null)
const sameGender = (a: Pick<Account['spec'], 'gender' | 'pronouns'>, b: typeof a) => a.gender === b.gender && a.pronouns === b.pronouns
/** What is said of a username that the name they saved has them without, where there is anything to do or to wait for about it. */
const NOW_WITHOUT: Partial<Record<NonNullable<Account['status']['usernameHeld']>['reason'], ReactNode>> = {
  LegalName: <LocaleAccount.UsernameLegalNow />,
  Taken: <LocaleAccount.UsernameTakenNow />,
  TooMany: <LocaleAccount.UsernameNoneNow />,
  NotMade: <LocaleAccount.UsernameNoneNow />,
  TooManyTries: <LocaleAccount.UsernameNoneNow />,
  Unavailable: <LocaleAccount.UsernameNoneNow />,
}
const isLockedIn = (account: Account, detail: DetailName) => account.status.locks.some((lock) => lock.detail === detail)

/**
 * What they typed, over an account that is another by now: what they left
 * alone is as it is there, and so is what is locked. A residential address
 * that somebody else changed is shown, and not left under a ticked box that
 * would write over it.
 */
const typedOver = (typed: Typed, before: Account, now: Account): Typed => {
  const [was, is] = [typedFrom(before), typedFrom(now)]
  const mailing = isLockedIn(now, 'MailingAddress') || sameAddress(tidy(typed.mailing), before.spec.mailingAddress) ? is.mailing : typed.mailing
  const moved = !sameAddress(before.spec.residentialAddress, now.spec.residentialAddress)
  const residential =
    isLockedIn(now, 'ResidentialAddress') || (moved && typed.sameAsMailing) || sameAddress(tidy(typed.residential), before.spec.residentialAddress) ? is.residential : typed.residential
  const leftAlone = (name: 'legalName' | 'preferredName' | 'phoneNumber') => typed[name] === was[name]
  return {
    legalName: isLockedIn(now, 'LegalName') || leftAlone('legalName') ? is.legalName : typed.legalName,
    preferredName: isLockedIn(now, 'PreferredName') || leftAlone('preferredName') ? is.preferredName : typed.preferredName,
    phoneNumber: leftAlone('phoneNumber') ? is.phoneNumber : typed.phoneNumber,
    mailing,
    residential,
    sameAsMailing: moved
      ? Boolean(tidy(residential)) && sameAddress(tidy(mailing), tidy(residential))
      : // Theirs to say, where they said it; or meant with an address they typed.
        isLockedIn(now, 'ResidentialAddress') || (typed.sameAsMailing === was.sameAsMailing && mailing === is.mailing)
        ? is.sameAsMailing
        : typed.sameAsMailing,
  }
}

/** `spec.mailingAddress.locality` -> `mailing.locality`, the form's names. */
const formField = (field: string) =>
  field
    .replace(/^spec\./, '')
    .replace(/^mailingAddress/, 'mailing')
    .replace(/^residentialAddress/, 'residential')

/**
 * Names, gender, language, phone number and addresses. Only a service the person agreed to
 * share them with ever sees them.
 *
 * What they ask of a detail opens beside the form and not in it, though it is
 * drawn over the page either way: to send that would send this one too.
 */
export function ProfileSection({
  account,
  requests,
  tagMade,
  onChanged,
}: {
  account: Account
  /** What they asked of the details that somebody can check. */
  requests: DetailRequest[]
  /** When a name tag was last made for them, where one was. */
  tagMade?: string
  onChanged: (change: { account?: Account; requests?: DetailRequest[] }) => void
}) {
  const call = useApi()
  const messageOf = useMessageOf()
  const checkThis = useText(LocaleAccount.CheckThis)
  const nameMissing = useText(Locale.LegalNameMissing)
  const action = useText(LocaleAccount.SaveDetails)
  const lockedMeanwhile = useText(LocaleAccount.LockedMeanwhile, { action: useText(LocaleAccount.AskChange) })
  const changedMeanwhile = useText(LocaleAccount.ChangedMeanwhile)
  const check = useNameCheck()
  const page = useLocale()
  const setPageLocale = useSetLocale()
  const router = useRouter()
  const { spec } = account
  const waiting = use(Waiting)
  const [legalLocked, preferredLocked, mailingLocked, residentialLocked] = DETAILS.map((detail) => isLockedIn(account, detail))
  const [typed, setTyped] = useState(() => typedFrom(account))
  const type = (change: Partial<Typed>) => setTyped((before) => ({ ...before, ...change }))
  const typeAddress = (of: 'mailing' | 'residential') => (change: SetStateAction<Address>) => setTyped((before) => ({ ...before, [of]: typeof change === 'function' ? change(before[of]) : change }))
  const { legalName, preferredName, sameAsMailing } = typed
  const wanted = wantedIn(typed)
  /** What they had typed for a detail as it turned out to be locked, for them to ask for. */
  const [drafts, setDrafts] = useState<Partial<Record<DetailName, DetailValue>>>({})
  const [asks, setAsks] = useState<Asks>()
  const [asking, setAsking] = useState(false)
  const [settles, setSettles] = useState<{ what: Settling; from?: HTMLElement }>({ what: 'ways' })
  const [settling, setSettling] = useState(false)
  const standing = (detail: DetailName) => (
    <DetailStanding
      detail={detail}
      account={account}
      requests={requests}
      changed={!sameValue(wanted[detail], valueOf(account, detail))}
      onAsk={(next) => {
        setAsks(next)
        setAsking(true)
      }}
    />
  )
  const names = { legalName, preferredName }
  /** The preferred name that was refused, until it is another. */
  const [refused, setRefused] = useState<string>()
  const [locale, setLocale] = useState<LanguageTag>(spec.locale ?? page)
  const gender = useGender(spec, { answered: !waiting })
  const [busy, setBusy] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [error, setError] = useState<string>()
  const toasts = useToastManager()

  /** The account that what is typed is over. When it is another, by whoever's doing, so is what they left alone. */
  const [under, setUnder] = useState(account)
  if (under !== account) {
    setUnder(account)
    setTyped(typedOver(typed, under, account))
    if (sameGender(under.spec, gender.answer)) gender.set(spec)
    if (locale === (under.spec.locale ?? page)) setLocale(spec.locale ?? page)
  }

  /** Both as they are now. */
  const refetch = async (): Promise<Account> => {
    const [now, asked] = await Promise.all([call<Account>('accounts/me'), call<DetailRequestList>('detailrequests')])
    // Somebody else signed in meanwhile, in another window: nothing that was typed here is theirs to save.
    if (now.metadata.name !== account.metadata.name) {
      window.location.replace(window.location.pathname)
      return new Promise(() => undefined)
    }
    onChanged({ account: now, requests: asked.items })
    return now
  }

  const submit = async () => {
    setError(undefined)
    setErrors({})
    const legal = nameFrom(legalName)
    const kept = spec.preferredName
    // It can be another, and not none, once there is one.
    const legalWrong = legal || !spec.legalName ? check.legalFault(legal) : nameMissing
    const preferredWrong = check.faultOf(preferredName, { legalName: legal, kept })
    setRefused(preferredWrong ? preferredName : undefined)
    const wrong = {
      ...(legalWrong ? { legalName: legalWrong } : {}),
      ...(preferredWrong ? { preferredName: preferredWrong } : {}),
      ...gender.errors,
    }
    if (Object.keys(wrong).length > 0) {
      check.forget()
      return setErrors(wrong)
    }
    if (check.asksOf(preferredName, { kept, action })) return
    setBusy(true)
    const phoneNumber = plainDigits(typed.phoneNumber).trim() || null
    // Nor what is locked: that is as it is, whatever has come of it since this loaded.
    const changed = DETAILS.filter((detail) => !isLockedIn(account, detail) && !sameValue(wanted[detail], valueOf(account, detail)))
    /** Whether all that is sent is there: then it is saved, whatever was or was not heard of it. */
    const isSaved = (now: Account) =>
      changed.every((detail) => sameValue(wanted[detail], valueOf(now, detail))) && sameGender(now.spec, gender.answer) && now.spec.phoneNumber === phoneNumber && now.spec.locale === locale
    const saved = async (updated: Account) => {
      // What they asked of a detail can be over with it. Where that can't be told now, it is saved all the same.
      const asked = await call<DetailRequestList>('detailrequests', { patience: LESS_PATIENCE }).catch(() => undefined)
      setTyped(typedFrom(updated))
      setUnder(updated)
      onChanged({ account: updated, ...(asked ? { requests: asked.items } : {}) })
      const { displayName, usernameHeld: held } = updated.status
      const isNews = held && (displayName !== account.status.displayName || held.reason !== account.status.usernameHeld?.reason)
      // At the foot of the window, as the button is: the top of the form may be a screen away.
      toasts.add({ id: 'saved', status: 'success', title: <LocaleAccount.Saved />, description: isNews ? NOW_WITHOUT[held.reason] : undefined })
      // The answer brought the cookies; this page is the one thing still in
      // the old language, or agreeing with the old gender.
      if (locale !== page) setPageLocale(locale)
      else router.refresh()
    }
    try {
      const updated = await sendAndLook(
        () =>
          call<Account>('accounts/me', {
            method: 'PATCH',
            merge: true,
            body: {
              // Refused if the account changed in another tab since this loaded.
              metadata: { resourceVersion: account.metadata.resourceVersion },
              // What they changed and nothing else, so that this undoes nothing somebody else did.
              spec: {
                ...(sameGender(spec, gender.answer) ? {} : gender.answer),
                ...(phoneNumber === spec.phoneNumber ? {} : { phoneNumber }),
                // To name a language is to choose it, for this browser too.
                locale,
                ...Object.fromEntries(
                  changed.map((detail) => {
                    const { name, address = null } = wanted[detail]
                    return [`${detail[0].toLowerCase()}${detail.slice(1)}`, name === undefined ? addressPatch(address) : name]
                  })
                ),
              },
            },
          }),
        () => call<Account>('accounts/me', { patience: LESS_PATIENCE }).then((now) => (isSaved(now) ? now : undefined))
      )
      await saved(updated)
    } catch (failure) {
      if (failure instanceof ApiFailure && failure.code === 409) {
        // Changed or locked meanwhile, by somebody who may or in another window: it is shown as it is now, for them to look at and save again.
        const now = await refetch().catch(() => undefined)
        // Or by them, just before, and nobody heard.
        if (now && isSaved(now)) return saved(now)
        const locked = now ? changed.filter((detail) => isLockedIn(now, detail)) : []
        setDrafts((before) => ({ ...before, ...Object.fromEntries(locked.map((detail) => [detail, wanted[detail]])) }))
        return setError(!now ? messageOf(failure) : locked.length > 0 ? lockedMeanwhile : changedMeanwhile)
      }
      if (failure instanceof ApiFailure && failure.status.details?.causes?.length) {
        const { causes } = failure.status.details
        if (causes.some(({ field }) => field === 'spec.preferredName')) setRefused(preferredName)
        setErrors(
          Object.fromEntries(
            causes.map((cause) => [
              formField(cause.field ?? ''),
              (page === DEFAULT_LANGUAGE ? cause.message : undefined) ?? checkThis,
            ])
          )
        )
      }
      setError(messageOf(failure))
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <Form errors={errors} onFormSubmit={submit} busy={busy}>
        <Field name="legalName">
          <FieldLabel>
            <Locale.LegalName />
          </FieldLabel>
          <Answer>
            <Input
              value={legalName}
              onValueChange={(name) => {
                type({ legalName: name })
                setErrors(aboutLegalNameToo)
              }}
              autoComplete="name"
              readOnly={legalLocked}
            />
          </Answer>
          {legalLocked ? <Whole>{legalName}</Whole> : null}
          <FieldDescription>
            <Locale.LegalNameNote />
          </FieldDescription>
          <FieldError />
          {standing('LegalName')}
        </Field>
        <Field name="preferredName">
          <FieldLabel marker={<Locale.Optional />}>
            <Locale.PreferredName />
          </FieldLabel>
          <Answer>
            <Input
              value={preferredName}
              onValueChange={(name) => {
                type({ preferredName: name })
                check.forget()
              }}
              autoComplete="nickname"
              readOnly={preferredLocked}
            />
          </Answer>
          {preferredLocked ? <Whole>{preferredName}</Whole> : null}
          <FieldDescription>
            <Locale.PreferredNameNote />
          </FieldDescription>
          {/* As it would be with what is typed: not with one that is refused, or in question. */}
          <Answer>
            <FieldDescription>
              {check.asked || refused === preferredName ? null : showsLegalName(names) ? (
                <LocaleAccount.ShownLegal />
              ) : (
                <LocaleAccount.ShownPreferred name={displayNameOf(names) ?? ''} />
              )}{' '}
              <LocaleAccount.ShownWhen />
            </FieldDescription>
          </Answer>
          <FieldError />
          {standing('PreferredName')}
        </Field>
        <GenderField
          field={gender}
          onChange={() => setErrors(({ gender: _answered, pronouns: _changed, ...rest }) => rest)}
          cover={waiting}
        />
        <LanguageSelect
          value={locale}
          onChange={setLocale}
          description={<LocaleAccount.LanguageNote />}
          cover={waiting}
        />
        <Field name="phoneNumber">
          <FieldLabel marker={<Locale.Optional />}>
            <Locale.PhoneNumber />
          </FieldLabel>
          <Answer>
            <Input type="tel" dir="ltr" value={typed.phoneNumber} onValueChange={(phoneNumber) => type({ phoneNumber })} autoComplete="tel" />
          </Answer>
          <FieldDescription>
            <Locale.PhoneNumberNote />
          </FieldDescription>
          <FieldError />
        </Field>
        <Fieldset>
          <FieldsetLegend>
            <LocaleAccount.MailingAddress />
          </FieldsetLegend>
          {standing('MailingAddress')}
          <AddressFields prefix="mailing" address={typed.mailing} onChange={typeAddress('mailing')} readOnly={mailingLocked} />
        </Fieldset>
        <Fieldset>
          <FieldsetLegend>
            <LocaleAccount.ResidentialAddress />
          </FieldsetLegend>
          {standing('ResidentialAddress')}
          {/* A way to fill it in, so not there where it can only be read. */}
          {residentialLocked ? null : (
            <Answer narrow>
              <Checkbox checked={sameAsMailing} onCheckedChange={(checked) => type({ sameAsMailing: checked === true })}>
                <LocaleAccount.SameAsMailing />
              </Checkbox>
            </Answer>
          )}
          {/* The answer to that says how much more there is, so nothing is drawn after it until it is known. */}
          {waiting || (sameAsMailing && !residentialLocked) ? null : (
            <AddressFields prefix="residential" address={typed.residential} onChange={typeAddress('residential')} readOnly={residentialLocked} />
          )}
        </Fieldset>
        {/* Whoever has not started to join has nothing of this, so it is under all that is there from the start: nothing moves once it is known. */}
        {account.status.username !== null || account.status.usernameHeld ? (
          <UsernameStanding
            account={account}
            requests={requests}
            tagMade={tagMade}
            typed={names}
            onSettle={(what, from) => {
              setSettles({ what, from })
              setSettling(true)
            }}
          />
        ) : null}
        <NameQuestion asked={check.asked} />
        {error ? <Refused>{error}</Refused> : null}
        {waiting ? null : (
          <FormActions>
            <Button type="submit" variant="solid" disabled={busy} aria-busy={busy || undefined}>
              {busy ? <Locale.Saving /> : <LocaleAccount.SaveDetails />}
            </Button>
          </FormActions>
        )}
      </Form>
      <AskingDialog
        open={asking}
        asks={asks}
        account={account}
        requests={requests}
        typed={asks && drafts[asks.detail]}
        onAsked={(asked) => {
          if (asks) setDrafts(({ [asks.detail]: _asked, ...others }) => others)
          onChanged({ requests: asked })
        }}
        onStale={refetch}
        onUnlocked={({ name, address }) => {
          if (!asks) return
          if (asks.detail === 'LegalName') type({ legalName: name ?? '' })
          else if (asks.detail === 'PreferredName') type({ preferredName: name ?? '' })
          else if (asks.detail === 'MailingAddress') type({ mailing: address ?? {} })
          else type({ residential: address ?? {}, sameAsMailing: false })
        }}
        onClose={() => setAsking(false)}
      />
      <UsernameDialog open={settling} {...settles} account={account} requests={requests} onChanged={onChanged} onStale={refetch} onClose={() => setSettling(false)} />
    </>
  )
}

/** The form itself, with nobody's answers in it. */
export function ProfileSkeleton() {
  // This browser was told, for messages to agree with, and it says how long the form is: `other` asks for pronouns too.
  const gender = useIndicators().prefs.gender ?? null
  return (
    <Loading>
      <Waiting value={true}>
        <ProfileSection
          account={{
            apiVersion: 'id.fairgarden.org/v1alpha1',
            kind: 'Account',
            metadata: { name: 'me' },
            spec: {
              legalName: null,
              preferredName: null,
              gender,
              pronouns: null,
              locale: null,
              phoneNumber: null,
              mailingAddress: null,
              residentialAddress: null,
            },
            status: {
              displayName: null,
              legalNameVerified: false,
              preferredNameVerified: false,
              mailingAddressVerified: false,
              residentialAddressVerified: false,
              username: null,
              usernameHeld: null,
              locks: [],
              email: '',
              emailVerified: true,
            },
          }}
          requests={[]}
          onChanged={() => undefined}
        />
      </Waiting>
    </Loading>
  )
}
