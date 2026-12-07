// "Export all matching rows" of a list, run in the background: the screen keeps its 500 rows and stays usable while the
// app fetches every row, builds the file in a worker and downloads it, with a progress chip in the top bar
// (components/ExportJobs.tsx) and a notice when the file is ready. Moving between screens is fine; closing or reloading the
// browser tab stops the export.
import { api, errorMessage } from '../api/client'
import type { GridColumn } from '../components/DataGrid'
import { saveBlob } from './download'
import { buildFile } from './exportBuild'
import type { BuildRequest } from './exportBuild'
import type { ExportFormat } from './exportSpec'
import type { XlsxCell } from './exportXlsx'
import { exportColumnsOf, sortRows } from './listPanel'
import { notify } from './notifyStore'

/** The PDF is laid out by the API page by page; past this many rows it would run to hundreds of pages, so Excel or CSV is offered instead. */
export const PDF_MAX_ROWS = 5000
/** How long the request for every row may take (the API answers 80,000 rows in a few seconds). */
const FETCH_TIMEOUT_MS = 10 * 60_000
/** Rows turned into cells between pauses, so the page keeps answering clicks while a big list is prepared. */
const CHUNK_ROWS = 5000

export interface ExportJob {
  id: number
  /** One export per list at a time. */
  key: string
  title: string
  format: ExportFormat
  phase: 'fetching' | 'building'
  /** Bytes received so far while fetching. */
  received: number
  /** 0–100 while building. */
  percent: number
  cancel: () => void
}

let jobs: ExportJob[] = []
let seq = 1
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())
const update = (id: number, change: Partial<ExportJob>) => {
  jobs = jobs.map((j) => (j.id === id ? { ...j, ...change } : j))
  emit()
}

export const subscribeExportJobs = (l: () => void) => {
  listeners.add(l)
  return () => listeners.delete(l)
}
export const exportJobsSnapshot = () => jobs

/** The search result of a list API asked for every row (max=0). */
export interface AllRows<T> {
  rows: T[]
  truncated?: boolean
  limit?: number
}

export interface ExportAllRequest<T extends object> {
  key: string
  title: string
  fileName: string
  format: ExportFormat
  columns: GridColumn<T>[]
  sort: { key: string; dir: 'asc' | 'desc' } | null
  /** Fetches every row; `onBytes` reports the bytes received. */
  fetchRows: (signal: AbortSignal, onBytes: (bytes: number) => void) => Promise<AllRows<T>>
}

/** A list API's every row: its search with max=0 (All), allowed up to ten minutes. */
export function fetchAllRows<T>(url: string, params: object | undefined) {
  return async (signal: AbortSignal, onBytes: (bytes: number) => void) =>
    (
      await api.get<AllRows<T>>(url, {
        params: { ...params, max: 0 },
        signal,
        timeout: FETCH_TIMEOUT_MS,
        onDownloadProgress: (e) => onBytes(e.loaded),
      })
    ).data
}

export const formatBytes = (n: number) => (n < 1024 * 1024 ? `${Math.max(1, Math.round(n / 1024))} KB` : `${(n / 1024 / 1024).toFixed(1)} MB`)

const pause = () => new Promise((r) => setTimeout(r, 0))
const fileExtension: Record<ExportFormat, string> = { xlsx: 'xlsx', csv: 'csv', pdf: 'pdf' }
const fileType: Record<ExportFormat, string> = {
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  csv: 'text/csv;charset=utf-8',
  pdf: 'application/pdf',
}

class Cancelled extends Error {}
/** A refusal the user can act on (too many rows for a PDF): a warning, with nothing to retry. */
class Refused extends Error {}

/** Builds the Excel or CSV file in a worker (the page stays responsive); without workers (tests), on this thread. */
function buildInWorker(req: BuildRequest, signal: AbortSignal): Promise<Uint8Array<ArrayBuffer>> {
  if (typeof Worker === 'undefined') return buildFile(req)
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL('./exportWorker.ts', import.meta.url), { type: 'module' })
    const stop = () => {
      worker.terminate()
      reject(new Cancelled())
    }
    signal.addEventListener('abort', stop, { once: true })
    worker.onmessage = (e: MessageEvent<{ bytes?: Uint8Array<ArrayBuffer>; error?: string }>) => {
      signal.removeEventListener('abort', stop)
      worker.terminate()
      if (e.data.bytes) resolve(e.data.bytes)
      else reject(new Error(e.data.error ?? 'The file could not be built.'))
    }
    worker.onerror = (e) => {
      signal.removeEventListener('abort', stop)
      worker.terminate()
      reject(new Error(e.message || 'The file could not be built.'))
    }
    worker.postMessage(req)
  })
}

/** Starts exporting every matching row of a list in the background; returns at once. */
export function startExportAll<T extends object>(req: ExportAllRequest<T>): void {
  const running = jobs.find((j) => j.key === req.key)
  if (running) {
    notify(`${req.title} is already being exported; the file downloads when it is ready.`, 'info')
    return
  }
  const controller = new AbortController()
  const id = seq++
  jobs = [...jobs, { id, key: req.key, title: req.title, format: req.format, phase: 'fetching', received: 0, percent: 0, cancel: () => controller.abort() }]
  emit()
  notify(`Exporting all ${req.title} in the background. You can keep working; the file downloads when it is ready.`, 'info')
  void run(id, req, controller.signal)
}

async function run<T extends object>(id: number, req: ExportAllRequest<T>, signal: AbortSignal) {
  const fileName = `${req.fileName}.${fileExtension[req.format]}`
  try {
    const result = await req.fetchRows(signal, (received) => update(id, { received }))
    if (signal.aborted) throw new Cancelled()
    const count = result.rows.length
    if (req.format === 'pdf' && count > PDF_MAX_ROWS)
      throw new Refused(
        `A PDF can hold up to ${PDF_MAX_ROWS.toLocaleString()} rows and this list has ${count.toLocaleString()}. Export it as Excel or CSV instead.`,
      )
    update(id, { phase: 'building', percent: 0 })
    await pause()

    const columns = exportColumnsOf(req.columns)
    const sorted = sortRows(result.rows, req.columns, req.sort)
    const cells: XlsxCell[][] = []
    for (let i = 0; i < sorted.length; i += CHUNK_ROWS) {
      for (const row of sorted.slice(i, i + CHUNK_ROWS)) cells.push(columns.map((c) => c.value(row)))
      update(id, { percent: Math.round((Math.min(i + CHUNK_ROWS, sorted.length) / Math.max(sorted.length, 1)) * 80) })
      await pause()
      if (signal.aborted) throw new Cancelled()
    }

    const heads = columns.map((c) => ({ label: c.label, numeric: c.numeric }))
    let blob: Blob
    if (req.format === 'pdf') {
      const body = {
        title: req.title,
        subtitle: `${count.toLocaleString()} record(s)`,
        sections: [{ columns: heads, rows: cells.map((r) => r.map((v) => (v == null ? '' : String(v)))) }],
      }
      blob = (await api.post<Blob>('/api/export/pdf', body, { responseType: 'blob', signal, timeout: FETCH_TIMEOUT_MS })).data
    } else {
      const bytes = await buildInWorker({ format: req.format, title: req.title, columns: heads, cells }, signal)
      blob = new Blob([bytes], { type: fileType[req.format] })
    }
    update(id, { percent: 100 })
    saveBlob(blob, fileName)
    const cut = result.truncated ? ` Only the first ${(result.limit ?? count).toLocaleString()} rows could be exported; narrow the search for the rest.` : ''
    notify(`${fileName} is ready: ${count.toLocaleString()} row(s) downloaded.${cut}`, result.truncated ? 'warn' : 'success')
  } catch (e) {
    if (e instanceof Cancelled || signal.aborted) notify(`The export of ${req.title} was cancelled.`, 'info')
    else if (e instanceof Refused) notify(e.message, 'warn')
    else notify(`The export of ${req.title} failed: ${errorMessage(e)}`, 'error', { label: 'Retry', run: () => startExportAll(req) })
  } finally {
    jobs = jobs.filter((j) => j.id !== id)
    emit()
  }
}
