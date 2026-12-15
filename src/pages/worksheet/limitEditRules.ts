// Worksheet Registration and Worksheet Adjustment: limits typed into the Limit column of the worksheet grid (legacy FGrid_Click of frmWorksheetRegGST2015 / frmWorksheetAdj2013).
// The server works the rows, the totals and the summary out again and formats the limit; the page only keeps what was typed and asks the desktop's question.

/** One limit typed: the grid row, the text and whether the user answered yes to "Increase Approval Limit". */
export interface LimitEdit {
  slot: number
  text: string
  payMember: boolean
}

/** The limits typed so far, by grid row; the last typed for a row wins. */
export type LimitEdits = Readonly<Record<number, LimitEdit>>

/** VB's IsNumeric for a typed limit: an optional sign or brackets, thousands commas and a decimal point. */
export function limitAmount(text: string | null | undefined): number | null {
  const t = (text ?? '').trim()
  const m = /^(?:\((?<b>\d[\d,]*(?:\.\d*)?|\.\d+)\)|(?<sign>[+-])?(?<n>\d[\d,]*(?:\.\d*)?|\.\d+)(?<trail>-)?)$/.exec(t)
  if (!m?.groups) return null
  const digits = Number((m.groups.b ?? m.groups.n ?? '').replace(/,/g, ''))
  if (!Number.isFinite(digits)) return null
  return m.groups.b !== undefined || m.groups.sign === '-' || m.groups.trail !== undefined ? -digits : digits
}

/** The desktop asks "Increase Approval Limit (Y/N)" for an amount above zero typed on a row with nothing invoiced. */
export const asksToIncrease = (typed: string, actual: number): boolean => {
  const amount = limitAmount(typed)
  return amount !== null && amount > 0 && actual === 0
}

/** Whether a typed text is a change: something was typed (an empty box is the input box cancelled) and it differs from the limit on show. */
export const isLimitChange = (typed: string, current: string | null | undefined): boolean =>
  typed.trim() !== '' && typed.trim().toUpperCase() !== (current ?? '').trim().toUpperCase()

/** The limits with one more typed. */
export const withLimit = (edits: LimitEdits, edit: LimitEdit): LimitEdits => ({ ...edits, [edit.slot]: edit })

/** The limits as the request sends them, by grid row. */
export const limitList = (edits: LimitEdits): LimitEdit[] => Object.values(edits).sort((a, b) => a.slot - b.slot)

/** A limit cell's text: what was saved or worked out, or a dash. */
export const limitText = (limit: string | null | undefined): string => limit?.trim() || '-'

/** A worksheet line as the server works it out (the same shape as Registration's). */
export interface WorksheetLine {
  slot: number
  category: string | null
  benefit: string
  limit: string | null
  savedLimit: string | null
  /** The plan's entitlement as the desktop's "Days/Mths@Limit(MAX)" column shows it (Adjustment only). */
  planEntitlement?: string | null
  actual: number
  approved: number
  toHospital: number
  toMember: number
}

/** Worksheet Adjustment's Worksheet tab: the saved grid of a version, or the grid worked out again with the limits typed. */
export interface AdjustmentWorksheet {
  lines: WorksheetLine[]
  totals: { actual: number; approved: number; toHospital: number; toMember: number }
  summary: { sumApproved: number; coPayment: number; limitExceeded: number; totalApproved: number; previousBalance: number | null }
  changed: boolean
  limitsEditable: boolean
  blocked: string | null
}

/** What Worksheet Adjustment's Save did. */
export interface AdjustmentWorksheetResult {
  saved: boolean
  confirm: string | null
  memberBalance: { reason: string | null; record: string | null; before: number | null; after: number | null; applied: boolean } | null
  notes: string[]
}

/** What to tell the user after Save: the version, the member's available limit when it moved, and what the save did not do. */
export function adjustmentSavedMessages(result: AdjustmentWorksheetResult, caseNo: string, version: string): string[] {
  const lines = [`Record Save: ${caseNo}-${version}`]
  const b = result.memberBalance
  if (b?.applied && b.before !== null && b.after !== null) lines.push(`The member's available limit went from ${b.before.toFixed(2)} to ${b.after.toFixed(2)}.`)
  return [...lines, ...result.notes]
}
