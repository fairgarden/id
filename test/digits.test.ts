import { describe, expect, it } from 'vitest'
import { plainDigits } from '@fairgarden/id/lib/client/digits'

describe('plainDigits', () => {
  it('reads a code however the keyboard writes its digits', () => {
    for (const typed of ['0123456789', '٠١٢٣٤٥٦٧٨٩', '۰۱۲۳۴۵۶۷۸۹', '০১২৩৪৫৬৭৮৯', '０１２３４５６７８９']) {
      expect(plainDigits(typed)).toBe('0123456789')
    }
    expect(plainDigits('+৮৮০ ১৭')).toBe('+880 17')
  })
})
