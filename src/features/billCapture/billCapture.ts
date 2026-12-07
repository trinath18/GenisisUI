// Hospital bill capture: the shapes the API sends for Maintenance > Bill Templates and Invoice Processing > Upload Bill, and the pure rules the two screens share.

import { isoToDmy, S } from '../../pages/case/caseShared'
import type { InvoiceValues } from '../../pages/invoice/invoiceEntryRules'

export type ColumnRole = 'gross' | 'discount' | 'tax' | 'net' | 'other'
export const columnRoles: readonly ColumnRole[] = ['gross', 'discount', 'tax', 'net', 'other']

export interface BillHeaderLabels {
  billNo: string | null
  billDate: string | null
  glRef: string | null
  admitted: string | null
  discharged: string | null
  grandTotal: string | null
}

export interface BillLineRule {
  kind: 'line' | 'section'
  text: string
  field: string | null
}

export interface BillRules {
  pageMarker: string | null
  columns: ColumnRole[]
  header: BillHeaderLabels
  lines: BillLineRule[]
}

export interface BillHospital {
  code: string
  name: string | null
}

export interface BillTargetField {
  key: string
  label: string
  section: string
}

export interface BillTemplateRow {
  templateId: number
  hospitalCode: string
  hospitalName: string | null
  name: string
  active: boolean
  sampleCaptureId: number | null
  sampleName: string | null
  sampleStatus: string | null
  lastUpdateUser: string | null
  lastUpdateDate: string | null
}

export interface BillCaptureRow {
  captureId: number
  kind: string
  caseNo: string | null
  templateId: number | null
  fileName: string
  status: 'Q' | 'R' | 'D' | 'F' | string
  pageCount: number | null
  pagesRead: number
  error: string | null
  invoiceIndex: number | null
  createdBy: string | null
  createdDate: string
  readDate: string | null
}

export interface BillTemplateDetail {
  template: BillTemplateRow
  rules: BillRules
  sample: BillCaptureRow | null
}

export interface BillHeader {
  billNo: string | null
  billDate: string | null
  glRef: string | null
  caseNo: string | null
  admitted: string | null
  discharged: string | null
  grandTotal: number | null
}

export interface BillLine {
  page: number
  text: string
  section: string | null
  amounts: number[]
  net: number | null
  field: string | null
  rule: string | null
  problem: string | null
}

export interface BillReading {
  header: BillHeader
  lines: BillLine[]
  headings: string[]
  amounts: Record<string, number>
  linesTotal: number
  pages: number[]
  problems: string[]
}

export interface BillCheck {
  name: string
  ok: boolean
  detail: string
}

export interface BillProposedInvoice {
  invoiceNo: string | null
  invoiceDate: string | null
  payTo: string
  payee: string | null
  amounts: Record<string, number | null>
  invoiceAmount: number
}

export interface BillExistingInvoice {
  index: number
  invoiceNo: string | null
  amount: number | null
  inWorksheet: boolean
  worksheetVersion: string | null
  bordxed: boolean
}

export interface BillDifference {
  key: string
  label: string
  saved: number | null
  bill: number | null
}

export interface BillReview {
  capture: BillCaptureRow
  template: BillTemplateRow
  reading: BillReading
  checks: BillCheck[]
  proposed: BillProposedInvoice
  existing: BillExistingInvoice | null
  differences: BillDifference[]
}

/** A new template's rules: the usual four amount columns and nothing else. */
export const emptyRules = (): BillRules => ({
  pageMarker: '',
  columns: ['gross', 'discount', 'tax', 'net'],
  header: { billNo: '', billDate: '', glRef: '', admitted: '', discharged: '', grandTotal: '' },
  lines: [],
})

/** Whether the reader still has the file (waiting or being read). */
export const isReading = (status: string | null | undefined): boolean => status === 'Q' || status === 'R'

/** The reading state in words. */
export function statusText(row: Pick<BillCaptureRow, 'status' | 'pageCount' | 'pagesRead' | 'error'> | null | undefined): string {
  if (!row) return 'No file yet'
  switch (row.status) {
    case 'Q':
      return 'Waiting to be read'
    case 'R':
      return row.pageCount ? `Reading: page ${row.pagesRead} of ${row.pageCount}` : 'Reading'
    case 'D':
      return 'Read'
    case 'F':
      return `Could not be read: ${row.error ?? 'unknown reason'}`
    default:
      return row.status
  }
}

/** The amount columns as typed ("gross, discount, tax, net"): the roles, or what is wrong. */
export function parseColumns(text: string): { columns: ColumnRole[] } | { error: string } {
  const parts = text
    .split(/[,\s]+/)
    .map((p) => p.trim().toLowerCase())
    .filter((p) => p !== '')
  const wrong = parts.find((p) => !(columnRoles as readonly string[]).includes(p))
  if (parts.length === 0) return { error: 'Enter the amount columns, left to right.' }
  if (wrong) return { error: `"${wrong}" is not a column: use gross, discount, tax, net or other.` }
  if (parts.filter((p) => p === 'net').length !== 1) return { error: 'One column must be net: the amount that is used.' }
  return { columns: parts as ColumnRole[] }
}

/** The rules with a rule for a printed text added (none when the same rule is there already). */
export function addRule(rules: BillRules, kind: BillLineRule['kind'], text: string, field: string | null = null): BillRules {
  const t = text.trim()
  const same = (r: BillLineRule) => r.kind === kind && r.text.trim().toUpperCase() === t.toUpperCase()
  if (!t || rules.lines.some(same)) return rules
  return { ...rules, lines: [...rules.lines, { kind, text: t, field }] }
}

const dmy = (d: Date) => `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`

/**
 * The invoice form filled from a bill: its number, date and amounts, the hospital paid. Amounts the bill does not have that a saved invoice did are cleared; days, texts and the rest of
 * the form stay as they are. A new invoice starts with the bill's total as the initial amount, no excess and today as the receipt date.
 */
export function billInvoiceValues(
  base: InvoiceValues,
  review: Pick<BillReview, 'proposed' | 'differences' | 'reading'>,
  today: Date,
  isNew: boolean,
): InvoiceValues {
  const { proposed } = review
  const amounts = { ...base.amounts }
  for (const d of review.differences) if (d.bill == null) amounts[d.key] = ''
  for (const [key, value] of Object.entries(proposed.amounts)) amounts[key] = value == null ? '' : value.toFixed(2)
  const total = review.reading.header.grandTotal
  return {
    ...base,
    invoiceNo: S(proposed.invoiceNo) || base.invoiceNo,
    invoiceDate: isoToDmy(proposed.invoiceDate) || base.invoiceDate,
    payTo: proposed.payTo,
    payee: S(proposed.payee) || base.payee,
    amounts,
    initialAmount: isNew && total != null ? total.toFixed(2) : base.initialAmount,
    excessAmount: isNew && base.excessAmount === '' ? '0.00' : base.excessAmount,
    receiptDate: isNew && base.receiptDate === '' ? dmy(today) : base.receiptDate,
  }
}

/** What the user can do with a read bill. */
export type BillNextStep = 'create' | 'change' | 'adjust-worksheet' | 'none'

export function nextStep(review: Pick<BillReview, 'existing'>): BillNextStep {
  const e = review.existing
  if (!e) return 'create'
  if (e.bordxed) return 'none'
  return e.inWorksheet ? 'adjust-worksheet' : 'change'
}
