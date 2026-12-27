'use client'

import { OWN_TRAY, TRAY_NAMES, TRAYS, trayOf, type TrayName } from '@fairgarden/id/lib/tag/trays'
import { useText } from '@fairgarden/localization/locale'
import { LocaleTags } from './_locales'

/** A tray and the printers it is for, none of which any language has another name for. */
const plain = (name: TrayName): string => [TRAYS[name].name, TRAYS[name].printers && `(${TRAYS[name].printers})`].filter(Boolean).join(' ')

/** What each tray is called on a page: two layouts of one tray are told apart. */
export const useTrayNames = (): Record<string, string> => {
  const withoutM = useText(LocaleTags.TrayWithoutM, { tray: plain('canon-m-120') })
  const second = useText(LocaleTags.TraySecond, { tray: plain('canon-j-alternate') })
  const own = useText(LocaleTags.TrayOwn)
  const others = { NoTrayM: withoutM, Second: second }
  const nameOf = (name: TrayName): string => {
    const other = trayOf(name)?.other
    return other ? others[other] : plain(name)
  }
  return { ...Object.fromEntries(TRAY_NAMES.map((name) => [name, nameOf(name)])), [OWN_TRAY]: own }
}

/** One of those names, for a page that is made on the server. */
export const NameOfTray = ({ name }: { name: string }) => useTrayNames()[name]
