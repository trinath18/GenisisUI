import type { FormRow } from './types'
import { text } from './memberForm'

/** The part after the "*" of a membership number as a number (WKHA2421262*04 → 4); -1 when there is none. */
const suffix = (no: string) => {
  const at = no.lastIndexOf('*')
  const n = at < 0 ? NaN : Number(no.slice(at + 1))
  return Number.isFinite(n) ? n : -1
}

/** Whether a typed number already names one record (it has its "*" suffix), so it is opened as it is. */
export const hasSuffix = (typed: string) => typed.includes('*')

/**
 * The record Go opens for a number typed without its "*" suffix, as Member Enquiry finds it (P15 / B-list: "should call out the latest record"):
 * of the search hits that are that number or that number with a suffix, the one with the highest suffix. Null when none is.
 */
export function latestMembership(typed: string, hits: FormRow[]): string | null {
  const base = typed.trim().toUpperCase()
  const numbers = hits.map((r) => text(r.MBMNumber).toUpperCase()).filter((no) => no === base || no.startsWith(`${base}*`))
  if (numbers.length === 0) return null
  return numbers.reduce((best, no) => (suffix(no) > suffix(best) ? no : best))
}
