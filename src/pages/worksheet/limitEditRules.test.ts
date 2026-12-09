import { describe, expect, it } from 'vitest'
import { adjustmentSavedMessages, asksToIncrease, isLimitChange, limitAmount, limitList, limitText, withLimit } from './limitEditRules'

describe('limitAmount', () => {
  it('reads a limit as VB6 IsNumeric does', () => {
    expect(limitAmount('500')).toBe(500)
    expect(limitAmount(' 1,234.50 ')).toBe(1234.5)
    expect(limitAmount('(5.00)')).toBe(-5)
    expect(limitAmount('-5')).toBe(-5)
    expect(limitAmount('5-')).toBe(-5)
    expect(limitAmount('.5')).toBe(0.5)
    expect(limitAmount('FULL')).toBeNull()
    expect(limitAmount('-')).toBeNull()
    expect(limitAmount('10%')).toBeNull()
    expect(limitAmount('')).toBeNull()
    expect(limitAmount(null)).toBeNull()
  })
})

describe('asksToIncrease', () => {
  it('asks only for an amount above zero on a row with nothing invoiced', () => {
    expect(asksToIncrease('200', 0)).toBe(true)
    expect(asksToIncrease('200', 10)).toBe(false)
    expect(asksToIncrease('0', 0)).toBe(false)
    expect(asksToIncrease('FULL', 0)).toBe(false)
  })
})

describe('isLimitChange', () => {
  it('treats an empty box as cancelled and the same text as no change', () => {
    expect(isLimitChange('', '500.00')).toBe(false)
    expect(isLimitChange('  ', null)).toBe(false)
    expect(isLimitChange('full', 'FULL')).toBe(false)
    expect(isLimitChange('400', '500.00')).toBe(true)
    expect(isLimitChange('FULL', null)).toBe(true)
  })
})

describe('the limits typed', () => {
  it('keeps the last typed for a row and sends them by row', () => {
    let edits = withLimit({}, { slot: 3, text: '20', payMember: false })
    edits = withLimit(edits, { slot: 1, text: '50', payMember: false })
    edits = withLimit(edits, { slot: 3, text: 'FULL', payMember: false })
    expect(limitList(edits)).toEqual([
      { slot: 1, text: '50', payMember: false },
      { slot: 3, text: 'FULL', payMember: false },
    ])
  })

  it('shows a dash for a row without a limit', () => {
    expect(limitText(null)).toBe('-')
    expect(limitText(' ')).toBe('-')
    expect(limitText('FULL')).toBe('FULL')
  })
})

describe('adjustmentSavedMessages', () => {
  it('names the version, the member limit when it moved and the notes', () => {
    const result = {
      saved: true,
      confirm: null,
      memberBalance: { reason: null, record: 'MBM', before: 1000, after: 1020.5, applied: true },
      notes: ['The excess letter was not written again.'],
    }
    expect(adjustmentSavedMessages(result, 'ST1', '2')).toEqual([
      'Record Save: ST1-2',
      "The member's available limit went from 1000.00 to 1020.50.",
      'The excess letter was not written again.',
    ])
    expect(adjustmentSavedMessages({ ...result, memberBalance: null, notes: [] }, 'ST1', '2')).toEqual(['Record Save: ST1-2'])
  })
})
