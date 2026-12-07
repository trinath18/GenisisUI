// The file of an "Export all" job, built from rows that are already cells (text or numbers), so it can run in a worker
// (exportWorker.ts) and keep the page responsive while a big list (tens of thousands of rows) is written.
import { rowsToCsv } from './exportCsv'
import { buildXlsxCompressed } from './exportXlsx'
import type { XlsxCell } from './exportXlsx'

export interface BuildRequest {
  format: 'xlsx' | 'csv'
  /** The Excel sheet's name. */
  title: string
  columns: { label: string; numeric?: boolean }[]
  cells: XlsxCell[][]
}

const text = (v: XlsxCell) => (v == null ? '' : String(v))

/** The file's bytes: a compressed .xlsx workbook, or UTF-8 CSV text with a byte-order mark so Excel reads accented letters. */
export async function buildFile(req: BuildRequest): Promise<Uint8Array<ArrayBuffer>> {
  if (req.format === 'xlsx') return buildXlsxCompressed(req.title, [{ columns: req.columns, rows: req.cells }])
  const csv = rowsToCsv([req.columns.map((c) => c.label), ...req.cells.map((r) => r.map(text))])
  return new TextEncoder().encode(`\ufeff${csv}`) as Uint8Array<ArrayBuffer>
}
