/** Around what a sentence is given, in a language that is read from the right: what is printed on a card is drawn in letters alone. */
const ISOLATES = /[\u2066-\u2069]/g

export const withoutIsolates = (text: string): string => text.replace(ISOLATES, '')
