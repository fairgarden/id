import { formattingLocale } from '@fairgarden/localization/locale'

/** A length in the reader's own numbers, with its unit, both on one line: as fine as anything is moved in a tray, or as somebody measures its paper. */
export const lengthIn = (locale: string, millimeters: number, digits = 1): string =>
  new Intl.NumberFormat(formattingLocale(locale), { style: 'unit', unit: 'millimeter', maximumFractionDigits: digits }).format(millimeters).replaceAll(' ', '\u00A0')
