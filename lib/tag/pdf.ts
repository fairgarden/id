import { joined, type Picture } from './picture'

/**
 * A PDF of pictures, each at its place in points, and nothing else: no words,
 * no font, and nothing said of who made it. Read by any program, which is to
 * print it as it is and not to fit it to the paper.
 */
export interface Printed {
  picture: Picture
  /** Where it goes, from the top left corner of the page. On its side, its top edge is to the left. */
  left: number
  top: number
  width: number
  height: number
  onSide?: boolean
  /** How much of it is printed, where that isn't all. */
  within?: { left: number; top: number; width: number; height: number }
}

export interface PdfPage {
  width: number
  height: number
  printed: Printed[]
}

const short = (number: number): string => String(Number(number.toFixed(4)))
const numbers = (...all: number[]): string => all.map(short).join(' ')

export const pdfOf = (pages: readonly PdfPage[]): Uint8Array<ArrayBuffer> => {
  const parts: Uint8Array[] = []
  const starts: number[] = []
  let length = 0
  const put = (part: string | Uint8Array) => {
    const bytes = typeof part === 'string' ? new TextEncoder().encode(part) : part
    parts.push(bytes)
    length += bytes.length
  }
  // The first that can say not to fit it to the paper. The second line tells whatever sends it on that it isn't text.
  put('%PDF-1.6\n')
  put(Uint8Array.of(37, 226, 227, 207, 211, 10))
  const add = (number: number, dictionary: string, stream?: string | Uint8Array) => {
    starts[number] = length
    const holds = typeof stream === 'string' ? new TextEncoder().encode(stream) : stream
    put(`${number} 0 obj\n<< ${dictionary}${holds ? ` /Length ${holds.length}` : ''} >>\n`)
    if (holds) {
      put('stream\n')
      put(holds)
      put('\nendstream\n')
    }
    put('endobj\n')
  }

  // A picture that is on several pages is in it once.
  const pictures = [...new Set(pages.flatMap(({ printed }) => printed.map(({ picture }) => picture)))]
  const pictureAt = (picture: Picture) => 3 + pictures.indexOf(picture)
  const pageAt = (page: number) => 3 + pictures.length + page * 2
  add(1, '/Type /Catalog /Pages 2 0 R /ViewerPreferences << /PrintScaling /None >>')
  add(2, `/Type /Pages /Count ${pages.length} /Kids [${pages.map((_, page) => `${pageAt(page)} 0 R`).join(' ')}]`)
  for (const picture of pictures) {
    const { width, height, rows } = picture
    const how = `/DecodeParms << /Predictor 15 /Colors 3 /BitsPerComponent 8 /Columns ${width} >>`
    add(pictureAt(picture), `/Type /XObject /Subtype /Image /Width ${width} /Height ${height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /FlateDecode ${how}`, rows)
  }
  pages.forEach(({ width, height, printed }, page) => {
    // A PDF is measured from the bottom.
    const drawn = printed.map(({ picture, left, top, width: wide, height: tall, onSide, within }) => {
      const bottom = height - top - tall
      const clip = within ? `${numbers(within.left, height - within.top - within.height, within.width, within.height)} re W n ` : ''
      const at = onSide ? numbers(0, tall, -wide, 0, left + wide, bottom) : numbers(wide, 0, 0, tall, left, bottom)
      return `q ${clip}${at} cm /P${pictureAt(picture)} Do Q`
    })
    const used = [...new Set(printed.map(({ picture }) => pictureAt(picture)))]
    const at = pageAt(page)
    add(at, `/Type /Page /Parent 2 0 R /MediaBox [0 0 ${numbers(width, height)}] /Resources << /XObject << ${used.map((one) => `/P${one} ${one} 0 R`).join(' ')} >> >> /Contents ${at + 1} 0 R`)
    add(at + 1, '', drawn.join('\n'))
  })

  const [end, count] = [length, starts.length]
  put(`xref\n0 ${count}\n0000000000 65535 f \n${starts.slice(1).map((start) => `${String(start).padStart(10, '0')} 00000 n \n`).join('')}`)
  put(`trailer\n<< /Size ${count} /Root 1 0 R >>\nstartxref\n${end}\n%%EOF\n`)
  return joined(parts)
}
