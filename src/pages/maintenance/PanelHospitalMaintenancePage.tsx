// Maintenance > Panel Hospital Maintenance (legacy FrmMaintenancePanelHos, "Panel Hospital Maintenance"): choose a payor code to list its panel hospitals, Add hospitals to it or Edit it (untick a
// hospital to take it out) and Update. Download All Hospitals gives every hospital in an Excel sheet with In Panel (Y/N) for the payor; Upload Panel reads that sheet back
// and lists the changes it asks for, ticked, so Update saves them. Export saves the list shown.

import { useRef, useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'
import { useQuery } from '@tanstack/react-query'
import { SelectField } from '../../components/Field'
import { DataGrid } from '../../components/DataGrid'
import type { GridColumn } from '../../components/DataGrid'
import { ActionBar, PageShell, Stat } from '../../components/Screen'
import { Button } from '../../components/Button'
import { ask, notify } from '../../lib/notifyStore'
import { api, errorMessage } from '../../api/client'
import { allHospitals, allTicked, codeProblem, columnsFor, rowKey, templateColumns, updateRequest, uploadPlan, uploadSummary } from './panelHospitalMaintenanceRules'
import { ExportMenu } from '../../components/ExportMenu'
import { exportList } from '../../lib/exportTable'
import { singleList } from '../../lib/exportSpec'
import { readSheet, SheetError } from '../../lib/readSheet'
import type { Hospital, Mode, PanelCode } from './panelHospitalMaintenanceRules'
import { useCloseScreen } from '../../components/screenTab'
import { useNavigate } from 'react-router-dom'

const base = '/api/maintenance/panel-hospitals'
/** The payor code in a file name: "AX - AXA AFFIN" is AX-AXA-AFFIN. */
const fileSafe = (code: string) => code.trim().replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '')

export function PanelHospitalMaintenancePage() {
  const closeScreen = useCloseScreen()
  const navigate = useNavigate()
  const codes = useQuery({ queryKey: ['panel-hospital-maintenance', 'codes'], queryFn: async () => (await api.get<PanelCode[]>(`${base}/codes`)).data, staleTime: 10 * 60 * 1000 })
  const [code, setCode] = useState('')
  const [mode, setMode] = useState<Mode>('edit')
  const [rows, setRows] = useState<Hospital[]>([])
  const [checked, setChecked] = useState<ReadonlySet<string>>(new Set())
  const [shown, setShown] = useState(false)
  const [busy, setBusy] = useState(false)
  const fileInput = useRef<HTMLInputElement>(null)

  /** PanelListing: the panel's hospitals, all ticked ("No Record Found!" when it has none). */
  async function list(forCode: string) {
    const { data } = await api.get<Hospital[]>(base, { params: { code: forCode } })
    setMode('edit')
    setRows(data)
    setChecked(allTicked(data))
    setShown(true)
    if (data.length === 0) notify('No Record Found!', 'error')
  }

  /** HOSListing: the hospitals that are not in the panel, none ticked. */
  async function available(forCode: string) {
    const { data } = await api.get<Hospital[]>(`${base}/available`, { params: { code: forCode } })
    setMode('add')
    setRows(data)
    setChecked(new Set())
    setShown(true)
  }

  async function run(work: () => Promise<void>) {
    setBusy(true)
    try {
      await work()
    } catch (e) {
      notify(errorMessage(e), 'error')
    } finally {
      setBusy(false)
    }
  }

  /** cboPLNPayor_Click, cmdSearch_Click and cmdEdit_Click: the panel's hospitals. */
  const search = () => {
    const problem = codeProblem(code)
    if (problem) return notify(problem, 'error')
    return run(() => list(code))
  }

  /** cmdAdd_Click. */
  const add = () => {
    const problem = codeProblem(code)
    if (problem) return notify(problem, 'error')
    return run(() => available(code))
  }

  /** cmdUpdate_Click: "Do you want to update the record?", then the changes in one transaction, then the panel again. */
  async function update(e?: FormEvent) {
    e?.preventDefault()
    const problem = codeProblem(code)
    if (problem) return notify(problem, 'error')
    if (!shown) return notify('Search a panel, or press Add, first.', 'error')
    if (!(await ask('Do you want to update the record?'))) return
    await run(async () => {
      await api.put(base, updateRequest(mode, code, rows, checked))
      notify('Record updated !', 'success')
      await list(code)
    })
  }

  /** The payor's panel and every other hospital. */
  async function bothLists(forCode: string) {
    const [panel, others] = await Promise.all([
      api.get<Hospital[]>(base, { params: { code: forCode } }),
      api.get<Hospital[]>(`${base}/available`, { params: { code: forCode } }),
    ])
    return { panel: panel.data, others: others.data }
  }

  /** Download All Hospitals: every hospital in an Excel sheet, In Panel (Y/N) for the payor chosen, to change and upload again. */
  const downloadAll = () => {
    const problem = codeProblem(code)
    if (problem) return notify(problem, 'error')
    return run(async () => {
      const { panel, others } = await bothLists(code)
      const all = allHospitals(panel, others)
      await exportList(
        'xlsx',
        singleList(`hospitals-panel-${fileSafe(code)}`, `Hospitals ${code.trim()}`, templateColumns, all, `${panel.length} in the panel of ${code.trim()}, ${all.length} hospitals`),
      )
      notify(`Downloaded ${all.length} hospitals (${panel.length} in the panel of ${code.trim()}). Set In Panel (Y/N), then use Upload Panel.`, 'success')
    })
  }

  /** Upload Panel: the changes the sheet asks for, listed ticked to check before Update (nothing is saved until then). */
  async function upload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    await run(async () => {
      let sheet: string[][]
      try {
        sheet = await readSheet(file)
      } catch (err) {
        throw err instanceof SheetError ? err : new SheetError(`${file.name} could not be read. Save it as an Excel Workbook (.xlsx) or CSV and try again.`)
      }
      const { panel, others } = await bothLists(code)
      const plan = uploadPlan(sheet, panel, others)
      if (typeof plan === 'string') return notify(plan, 'error')
      setMode('upload')
      setRows(plan.rows)
      setChecked(allTicked(plan.rows))
      setShown(true)
      notify(uploadSummary(plan), plan.rows.length === 0 ? 'info' : plan.unknown.length + plan.unclear.length > 0 ? 'warn' : 'success')
    })
  }

  const chooseUpload = () => {
    const problem = codeProblem(code)
    if (problem) return notify(problem, 'error')
    fileInput.current?.click()
  }

  /** CmdClear_Click. */
  function clear() {
    setRows([])
    setChecked(new Set())
    setShown(false)
  }

  const columns: GridColumn<Hospital>[] = columnsFor(mode).map((c) => ({ key: c.key, label: c.label, value: c.value }))

  return (
    <PageShell title="Panel Hospital Maintenance" subtitle="The panel hospitals of a payor.">
      <form onSubmit={(e: FormEvent) => void update(e)} noValidate className="screen-form">
        <fieldset>
          <legend>Hospital Panel</legend>
          <SelectField
            label="Select Payor Code"
            required
            options={(codes.data ?? []).map((c) => ({ value: c.code, label: c.code }))}
            value={code}
            onChange={(e) => {
              setCode(e.target.value)
              clear()
              if (e.target.value) void run(() => list(e.target.value))
            }}
          />
        </fieldset>
        <ActionBar label="Panel hospital maintenance actions">
          <Button variant="ghost" onClick={() => void search()} disabled={busy}>
            Search
          </Button>
          <Button variant="ghost" onClick={() => void search()} disabled={busy || !shown || mode === 'edit'}>
            Edit
          </Button>
          <Button variant="ghost" onClick={() => void add()} disabled={busy || mode === 'add'}>
            Add
          </Button>
          <Button variant="primary" type="submit" busy={busy} busyLabel="Updating…" disabled={!shown}>
            Update
          </Button>
          <Button variant="link" onClick={clear}>
            Clear
          </Button>
          <Button variant="ghost" onClick={() => void downloadAll()} disabled={busy} title="Every hospital in an Excel sheet, with In Panel (Y/N) for this payor">
            Download All Hospitals
          </Button>
          <Button variant="ghost" onClick={chooseUpload} disabled={busy} title="Upload the sheet with In Panel (Y/N) set: the changes are listed to check, then Update saves them">
            Upload Panel
          </Button>
          <input ref={fileInput} type="file" accept=".xlsx,.csv" hidden onChange={(e) => void upload(e)} aria-label="Hospital panel sheet to upload" />
          <ExportMenu
            spec={() =>
              rows.length === 0
                ? 'Search first; there is nothing to export yet.'
                : singleList(
                    `panel-hospitals-${fileSafe(code) || 'list'}`,
                    mode === 'edit' ? `Panel Hospitals ${code.trim()}` : mode === 'add' ? `Hospitals not in panel ${code.trim()}` : `Panel changes ${code.trim()}`,
                    columns.map((c) => ({ label: c.label, value: (h: Hospital) => c.value?.(h) ?? '' })),
                    rows,
                    `${rows.length} record(s)`,
                  )
            }
          />
          <Button
            variant="ghost"
            onClick={() => navigate('/maintenance/entity?tab=hospital&new=1&from=panel-hospitals')}
            title="Maintenance > Entity > Hospital: create a new hospital, then come back to put it in the panel"
          >
            Go To Hospital Entity
          </Button>
          <span className="spacer" />
          <Stat label="Record(s)" value={rows.length} />
          <Button variant="link" onClick={closeScreen}>
            Close
          </Button>
        </ActionBar>
        <DataGrid
          key={mode}
          caption={mode === 'edit' ? 'Hospitals in the panel' : mode === 'add' ? 'Hospitals that can be added' : 'Changes from the uploaded sheet'}
          columns={columns}
          rows={rows}
          rowKey={rowKey}
          check={{ checked, onChange: (next) => setChecked(next) }}
          tall
          empty="No hospitals. Choose a payor code."
        />
      </form>
    </PageShell>
  )
}
