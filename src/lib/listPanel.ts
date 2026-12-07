// The list panel's sizes, export columns and sort order (components/ListPanel.tsx).

import type { GridColumn } from '../components/DataGrid'
import type { ExportColumn } from './exportSpec'

const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' })

/** How a list orders two cells: numbers by value, text naturally (A2 before A10) and case-blind. One collator, so big lists sort fast. */
export const compareCells = (a: string | number, b: string | number) =>
  typeof a === 'number' && typeof b === 'number' ? a - b : collator.compare(String(a), String(b))

/** The most rows the list draws at once; a longer list (All) is shown a page at a time, while Sort and Export cover every row. */
export const PAGE_ROWS = 2000

/** The list sizes the panel offers on screen. Every row (the API's max=0, All) is fetched only for Export > All matching rows,
 * which runs in the background (lib/backgroundExport.ts), so the screen never waits on a list of tens of thousands of rows. */
export const LIST_SIZES = [500, 1000, 1500, 2000] as const
export type ListSize = (typeof LIST_SIZES)[number]

export const listSizeLabel = (size: number) => (size === 0 ? 'All' : String(size))

/** The export columns of a list: every column but the action ones (not sortable and with no value), numbers kept as numbers. */
export function exportColumnsOf<T extends object>(columns: GridColumn<T>[]): ExportColumn<T>[] {
  return columns
    .filter((c) => !(c.sortable === false && !c.value))
    .map((c) => ({
      label: c.label,
      numeric: c.align === 'right',
      value: (r: T) => {
        if (c.align === 'right' && c.sortBy) {
          const n = c.sortBy(r)
          if (typeof n === 'number') return n
        }
        const v = c.value ? c.value(r) : (r as Record<string, unknown>)[c.key]
        return v == null ? '' : typeof v === 'number' ? v : String(v)
      },
    }))
}

/** The rows in the order the list shows them, for the export. */
export function sortRows<T extends object>(rows: T[], columns: GridColumn<T>[], sort: { key: string; dir: 'asc' | 'desc' } | null): T[] {
  const col = sort && columns.find((c) => c.key === sort.key)
  if (!sort || !col) return rows
  const by = (r: T) =>
    col.sortBy ? col.sortBy(r) : (((col.value ? col.value(r) : (r as Record<string, unknown>)[col.key]) as string | number | null | undefined) ?? '')
  return [...rows].sort((a, b) => (sort.dir === 'asc' ? 1 : -1) * compareCells(by(a), by(b)))
}
