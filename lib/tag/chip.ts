/** How many bytes there are to write to on an NTAG215, the chip in the cards that these tags are printed on. */
export const CHIP_ROOM = 504

/**
 * How many an address takes on one, at most: written as a link, with what
 * says that it is one, how long it is and where it ends. Most of what writes
 * them has a shorter way to write `https://`, which isn't counted on.
 */
export const bytesOnChip = (address: string): number => {
  const link = 1 + new TextEncoder().encode(address).length
  const record = (link > 255 ? 7 : 4) + link
  return (record > 254 ? 4 : 2) + record + 1
}

export const fitsOnChip = (address: string): boolean => bytesOnChip(address) <= CHIP_ROOM
