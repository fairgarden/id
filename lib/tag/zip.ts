import { joined, sumOf } from './picture'

/** Files put together into one, as they are: a PNG is pressed already. */
export const zipOf = (files: readonly { name: string; bytes: Uint8Array }[]): Uint8Array<ArrayBuffer> => {
  const parts: Uint8Array[] = []
  const listed: Uint8Array[] = []
  let at = 0
  /** Two or four bytes each, the least first. */
  const head = (...fields: [size: 2 | 4, value: number][]): Uint8Array => {
    const view = new DataView(new ArrayBuffer(fields.reduce((length, [size]) => length + size, 0)))
    let offset = 0
    for (const [size, value] of fields) {
      if (size === 2) view.setUint16(offset, value, true)
      else view.setUint32(offset, value, true)
      offset += size
    }
    return new Uint8Array(view.buffer)
  }
  /** Names are UTF-8, nothing is pressed, and each file is from the first day there is: when a tag was made is not in it. */
  const about = (name: Uint8Array, bytes: Uint8Array) =>
    [[2, 20], [2, 0x0800], [2, 0], [2, 0], [2, 0x21], [4, sumOf(bytes)], [4, bytes.length], [4, bytes.length], [2, name.length], [2, 0]] as [2 | 4, number][]
  for (const file of files) {
    const name = new TextEncoder().encode(file.name)
    const fields = about(name, file.bytes)
    const local = joined([head([4, 0x04034b50], ...fields), name, file.bytes])
    listed.push(joined([head([4, 0x02014b50], [2, 20], ...fields, [2, 0], [2, 0], [2, 0], [4, 0], [4, at]), name]))
    parts.push(local)
    at += local.length
  }
  const list = joined(listed)
  return joined([...parts, list, head([4, 0x06054b50], [2, 0], [2, 0], [2, files.length], [2, files.length], [4, list.length], [4, at], [2, 0])])
}
