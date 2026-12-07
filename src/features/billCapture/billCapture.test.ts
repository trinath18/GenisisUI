import { describe, expect, it } from 'vitest'
import { addRule, billInvoiceValues, emptyRules, nextStep, parseColumns, statusText } from './billCapture'
import type { BillReview } from './billCapture'
import { emptyValues } from '../../pages/invoice/invoiceEntryRules'

const review = (over: Partial<BillReview> = {}): Pick<BillReview, 'proposed' | 'differences' | 'reading' | 'existing'> => ({
  proposed: {
    invoiceNo: 'SMC-IP 10000001',
    invoiceDate: '2026-06-21T00:00:00',
    payTo: 'H',
    payee: 'SUNWA',
    amounts: { CLMBoardAmt: 1308, CLMServices: 21669.43 },
    invoiceAmount: 22977.43,
  },
  differences: [],
  existing: null,
  reading: {
    header: {
      billNo: 'SMC-IP 10000001',
      billDate: '2026-06-21T00:00:00',
      glRef: 'LZZ00000042-1',
      caseNo: 'ZZ00000042',
      admitted: null,
      discharged: null,
      grandTotal: 22977.43,
    },
    lines: [],
    headings: [],
    amounts: {},
    linesTotal: 22977.43,
    pages: [6],
    problems: [],
  },
  ...over,
})

describe('Bill capture', () => {
  it('says where the reading is', () => {
    expect(statusText(null)).toBe('No file yet')
    expect(statusText({ status: 'Q', pageCount: null, pagesRead: 0, error: null })).toBe('Waiting to be read')
    expect(statusText({ status: 'R', pageCount: 40, pagesRead: 7, error: null })).toBe('Reading: page 7 of 40')
    expect(statusText({ status: 'F', pageCount: 3, pagesRead: 1, error: 'bad file' })).toBe('Could not be read: bad file')
  })

  it('takes the amount columns as typed, with one net column', () => {
    expect(parseColumns('Gross, discount  tax,net')).toEqual({ columns: ['gross', 'discount', 'tax', 'net'] })
    expect(parseColumns('gross, payable')).toEqual({ error: '"payable" is not a column: use gross, discount, tax, net or other.' })
    expect(parseColumns('gross, other')).toEqual({ error: 'One column must be net: the amount that is used.' })
    expect(parseColumns(' ')).toEqual({ error: 'Enter the amount columns, left to right.' })
  })

  it('adds a rule for a printed line once', () => {
    const once = addRule(emptyRules(), 'line', ' Total ROOM CHARGES ', 'CLMBoardAmt')
    expect(once.lines).toEqual([{ kind: 'line', text: 'Total ROOM CHARGES', field: 'CLMBoardAmt' }])
    expect(addRule(once, 'line', 'total room charges')).toBe(once)
    expect(addRule(once, 'section', 'total room charges').lines).toHaveLength(2)
  })

  it('fills a new invoice from the bill: number, date, hospital, amounts, the total as initial amount and today as receipt date', () => {
    const v = billInvoiceValues(emptyValues({ stayType: 'IP', remarks: 'R' }), review(), new Date(2026, 11, 6), true)
    expect(v).toMatchObject({
      invoiceNo: 'SMC-IP 10000001',
      invoiceDate: '21/06/2026',
      payTo: 'H',
      payee: 'SUNWA',
      stayType: 'IP',
      initialAmount: '22977.43',
      excessAmount: '0.00',
      receiptDate: '06/12/2026',
      amounts: { CLMBoardAmt: '1308.00', CLMServices: '21669.43' },
    })
  })

  it('changes a saved invoice to the bill: amounts the bill has not are cleared, the rest of the form stays', () => {
    const saved = { ...emptyValues({ stayType: 'IP', remarks: '' }), initialAmount: '20000.00', excessAmount: '50.00', receiptDate: '01/07/2026' }
    saved.amounts = { CLMBoardAmt: '1000.00', CLMTheatre: '500.00', CLMBoardDay: '6' }
    const v = billInvoiceValues(saved, review({ differences: [{ key: 'CLMTheatre', label: 'Theatre', saved: 500, bill: null }] }), new Date(2026, 11, 6), false)
    expect(v.amounts).toEqual({ CLMBoardAmt: '1308.00', CLMServices: '21669.43', CLMTheatre: '', CLMBoardDay: '6' })
    expect([v.initialAmount, v.excessAmount, v.receiptDate]).toEqual(['20000.00', '50.00', '01/07/2026'])
  })

  it('offers what the saved invoice allows', () => {
    const existing = { index: 2, invoiceNo: 'X', amount: 1, inWorksheet: false, worksheetVersion: null, bordxed: false }
    expect(nextStep(review())).toBe('create')
    expect(nextStep(review({ existing }))).toBe('change')
    expect(nextStep(review({ existing: { ...existing, inWorksheet: true, worksheetVersion: '1' } }))).toBe('adjust-worksheet')
    expect(nextStep(review({ existing: { ...existing, bordxed: true } }))).toBe('none')
  })
})
