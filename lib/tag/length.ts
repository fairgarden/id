/** A length in the reader's own numbers, with its unit: as fine as anything is moved in a tray, or as somebody measures its paper. */
export const lengthIn = (locale: string, millimeters: number, digits = 1): string => new Intl.NumberFormat(locale, { style: 'unit', unit: 'millimeter', maximumFractionDigits: digits }).format(millimeters)
