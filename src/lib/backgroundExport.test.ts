import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { GridColumn } from '../components/DataGrid'

const notify = vi.fn()
const saveBlob = vi.fn()
vi.mock('./notifyStore', () => ({ notify: (...a: unknown[]) => notify(...a) }))
vi.mock('./download', () => ({ saveBlob: (...a: unknown[]) => saveBlob(...a) }))
vi.mock('../api/client', () => ({ api: { get: vi.fn(), post: vi.fn() }, errorMessage: (e: unknown) => (e instanceof Error ? e.message : String(e)) }))

const { buildFile } = await import('./exportBuild')
const { PDF_MAX_ROWS, exportJobsSnapshot, formatBytes, startExportAll } = await import('./backgroundExport')

interface Row {
  code: string
  amount: number
}
const columns: GridColumn<Row>[] = [
  { key: 'code', label: 'Code' },
  { key: 'amount', label: 'Amount', align: 'right', value: (r) => r.amount.toFixed(2), sortBy: (r) => r.amount },
]
const rows = (n: number): Row[] => Array.from({ length: n }, (_, i) => ({ code: `P${i}`, amount: i }))

const until = async (done: () => boolean) => {
  for (let i = 0; i < 200 && !done(); i++) await new Promise((r) => setTimeout(r, 5))
}

describe('exportBuild', () => {
  it('writes CSV with a byte-order mark and the heading row', async () => {
    const text = new TextDecoder('utf-8', { ignoreBOM: true }).decode(
      await buildFile({ format: 'csv', title: 'T', columns: [{ label: 'Code' }, { label: 'Amount', numeric: true }], cells: [['A, B', 1.5]] }),
    )
    expect(text).toBe('\ufeffCode,Amount\r\n"A, B",1.5')
  })

  it('writes an xlsx zip', async () => {
    const bytes = await buildFile({ format: 'xlsx', title: 'T', columns: [{ label: 'Code' }], cells: [['A']] })
    expect([bytes[0], bytes[1]]).toEqual([0x50, 0x4b])
  })
})

describe('startExportAll', () => {
  beforeEach(() => {
    notify.mockReset()
    saveBlob.mockReset()
  })

  it('fetches every row, sorts like the screen, downloads and says it is ready', async () => {
    startExportAll({
      key: 'k1',
      title: 'Premiums',
      fileName: 'premiums-all',
      format: 'csv',
      columns,
      sort: { key: 'amount', dir: 'desc' },
      fetchRows: async (_signal, onBytes) => {
        onBytes(2048)
        return { rows: rows(3), truncated: false }
      },
    })
    expect(exportJobsSnapshot()).toHaveLength(1)
    expect(notify.mock.calls[0][0]).toMatch(/in the background/)
    await until(() => exportJobsSnapshot().length === 0)
    const [blob, name] = saveBlob.mock.calls[0] as [Blob, string]
    expect(name).toBe('premiums-all.csv')
    expect(new TextDecoder('utf-8', { ignoreBOM: true }).decode(await blob.arrayBuffer()).split('\r\n')).toEqual(['\ufeffCode,Amount', 'P2,2', 'P1,1', 'P0,0'])
    expect(notify).toHaveBeenLastCalledWith('premiums-all.csv is ready: 3 row(s) downloaded.', 'success')
  })

  it('runs one export per list at a time', async () => {
    let release!: () => void
    const fetchRows = () => new Promise<{ rows: Row[] }>((r) => (release = () => r({ rows: rows(1) })))
    const req = { key: 'k2', title: 'Plans', fileName: 'plans-all', format: 'xlsx' as const, columns, sort: null, fetchRows }
    startExportAll(req)
    startExportAll(req)
    expect(exportJobsSnapshot().filter((j) => j.key === 'k2')).toHaveLength(1)
    expect(notify.mock.calls[1][0]).toMatch(/already being exported/)
    release()
    await until(() => exportJobsSnapshot().length === 0)
    expect(saveBlob).toHaveBeenCalledTimes(1)
  })

  it('refuses a PDF past its row limit with a warning, nothing to retry', async () => {
    startExportAll({
      key: 'k3',
      title: 'Premiums',
      fileName: 'p',
      format: 'pdf',
      columns,
      sort: null,
      fetchRows: async () => ({ rows: rows(PDF_MAX_ROWS + 1) }),
    })
    await until(() => exportJobsSnapshot().length === 0)
    const [text, kind, action] = notify.mock.calls.at(-1)!
    expect(text).toMatch(/Export it as Excel or CSV/)
    expect(kind).toBe('warn')
    expect(action).toBeUndefined()
    expect(saveBlob).not.toHaveBeenCalled()
  })

  it('offers Retry when the export fails', async () => {
    startExportAll({
      key: 'k5',
      title: 'Plans',
      fileName: 'p',
      format: 'csv',
      columns,
      sort: null,
      fetchRows: async () => Promise.reject(new Error('Network Error')),
    })
    await until(() => exportJobsSnapshot().length === 0)
    const [text, kind, action] = notify.mock.calls.at(-1)!
    expect([text, kind, action.label]).toEqual(['The export of Plans failed: Network Error', 'error', 'Retry'])
  })

  it('stops when cancelled', async () => {
    startExportAll({
      key: 'k4',
      title: 'Plans',
      fileName: 'p',
      format: 'csv',
      columns,
      sort: null,
      fetchRows: (signal) => new Promise((_, reject) => signal.addEventListener('abort', () => reject(new Error('aborted')))),
    })
    exportJobsSnapshot()[0].cancel()
    await until(() => exportJobsSnapshot().length === 0)
    expect(notify).toHaveBeenLastCalledWith('The export of Plans was cancelled.', 'info')
    expect(saveBlob).not.toHaveBeenCalled()
  })

  it('shows sizes in KB and MB', () => {
    expect([formatBytes(10), formatBytes(2048), formatBytes(3.25 * 1024 * 1024)]).toEqual(['1 KB', '2 KB', '3.3 MB'])
  })
})
