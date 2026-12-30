import { formattingLocale } from '@fairgarden/localization/locale'

/** The months of a language that `Intl` has none for, as of its release 78: it writes another's instead. */
const OWN: Record<string, readonly string[]> = {
  ht: ['janvye', 'fevriye', 'mas', 'avril', 'me', 'jen', 'jiyè', 'out', 'septanm', 'oktòb', 'novanm', 'desanm'],
}

/** The month something was in, as a language writes it: “December 2026”. By the same clock wherever it is read, as it is on a tag. */
export const monthIn = (locale: string, moment: string): string => {
  const date = new Date(moment)
  const own = OWN[locale]
  return own ? `${own[date.getUTCMonth()]} ${date.getUTCFullYear()}` : new Intl.DateTimeFormat(formattingLocale(locale), { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(date)
}
