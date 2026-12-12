/**
 * The digits of other scripts as 0 to 9, the only ones the API takes: a
 * Bengali, Arabic or Urdu keyboard types its own, and someone copying a code
 * from an email types it as they type anything.
 */
const ZEROS = [
  0x0660, // Arabic
  0x06f0, // Urdu and Persian
  0x09e6, // Bengali
  0xff10, // full width, from Chinese and Korean input
]

export const plainDigits = (text: string): string =>
  text.replace(/[٠-٩۰-۹০-৯０-９]/g, (digit) => {
    const code = digit.charCodeAt(0)
    return String(code - ZEROS.findLast((zero) => zero <= code)!)
  })
