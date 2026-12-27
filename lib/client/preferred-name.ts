import { useState } from 'react'
import { nameFrom } from '@fairgarden/id/lib/display-name'
import { faultIn, isUnsure, NAME_LENGTH, type NameFault } from '@fairgarden/id/lib/preferred-name'
import { Locale } from '@fairgarden/id/app/[tenant]/[locale]/[prefs]/[flags]/_locales'
import { useText } from '@fairgarden/localization/locale'

/** A name they were asked about, and what the button says that they pressed. */
export interface AskedAbout {
  name: string
  action: string
}

/** A form's errors as another legal name is typed: a preferred one may have been refused for being the same. */
export const aboutLegalNameToo = ({ legalName: _legal, preferredName: _preferred, ...others }: Record<string, string>): Record<string, string> => others

/**
 * What a page says of the names somebody typed, before it sends them: the same
 * as the API would, in the page's language. And it asks, as the API has nobody
 * to: whether people call them that, where it may not be a name. To send the
 * same name again is a yes.
 */
export const useNameCheck = () => {
  const faults: Record<NameFault, string> = {
    TooLong: useText(Locale.NameTooLong),
    Initials: useText(Locale.PreferredNameInitials),
    Dotted: useText(Locale.PreferredNameDotted),
    Letters: useText(Locale.PreferredNameLetters),
    Legal: useText(Locale.PreferredNameLegal),
  }
  const [asked, setAsked] = useState<AskedAbout>()
  /** `typed` as it would be kept, where that is another than the one they have: that one is not looked at again. */
  const changed = (typed: string, kept: string | null | undefined) => {
    const name = nameFrom(typed)
    return name === (kept ?? null) ? null : name
  }
  return {
    asked,
    /** It is another by now, so asking begins anew. */
    forget: () => setAsked(undefined),
    /** Of a legal name, whose length is all there is to say. */
    legalFault: (name: string | null): string | undefined => (name && name.length > NAME_LENGTH ? faults.TooLong : undefined),
    /** Why a preferred name cannot be one, beside the legal name it is typed with. */
    faultOf: (typed: string, { legalName, kept }: { legalName: string | null; kept: string | null | undefined }): string | undefined => {
      const name = changed(typed, kept)
      const fault = name ? faultIn(name, legalName) : undefined
      return fault && faults[fault]
    },
    /** Whether to stop and ask, having pressed the button that says `action`. */
    asksOf: (typed: string, { kept, action }: { kept: string | null | undefined; action: string }): boolean => {
      const name = changed(typed, kept)
      const asks = name !== null && isUnsure(name) && asked?.name !== name
      setAsked(asks ? { name, action } : undefined)
      return asks
    },
  }
}
