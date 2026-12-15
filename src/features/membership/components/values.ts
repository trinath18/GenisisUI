import { formatMoney, formatValue } from '../../../lib/format'
import type { Row } from '../../../lib/format'

/** A stored value as shown in a desktop box (dates as dd/mm/yyyy, trimmed). */
export const val = (row: Row | null | undefined, key: string) => (row ? formatValue(row[key]).trim() : '')
/** An amount as shown in a desktop box. */
export const amount = (row: Row | null | undefined, key: string) => (row ? formatMoney(row[key]) : '')
