// Worksheet > Worksheet Adjustment, the Worksheet tab of one saved version (legacy frmWorksheetAdj2013): a limit can be typed into the Limit column (FGrid_Click); the server works the row, the
// totals and the summary out again, and Save (cmdApprove_Click) writes the limits, the approved and member columns and the version's totals back, moving the member's available limit by the change.

import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { api, errorMessage } from '../../api/client'
import { Button } from '../../components/Button'
import { DataGrid } from '../../components/DataGrid'
import type { GridColumn } from '../../components/DataGrid'
import { ActionBar, Stat } from '../../components/Screen'
import { formatMoney } from '../../lib/format'
import { ask, notify } from '../../lib/notifyStore'
import { moneyOrDash } from './enquiryRules'
import type { EnquiryResult } from './enquiryRules'
import { LimitCell } from './LimitCell'
import { adjustmentSavedMessages, limitList, limitText, withLimit } from './limitEditRules'
import type { AdjustmentWorksheet, AdjustmentWorksheetResult, LimitEdit, LimitEdits, WorksheetLine } from './limitEditRules'
import { summaryRows } from './registrationRules'
import type { SummaryRow } from './registrationRules'

const summaryColumns = (changed: boolean): GridColumn<SummaryRow>[] => [
  { key: 'label', label: 'Summary' },
  { key: 'calculated', label: changed ? 'With the limits typed' : 'Saved', align: 'right' },
  ...(changed ? [{ key: 'saved', label: 'Saved', align: 'right' as const }] : []),
]

export function AdjustmentWorksheetTab({ result, onSaved }: { result: EnquiryResult; onSaved: () => void }) {
  const cas = result.header.caseNo
  const version = result.selectedVersion
  const base = `/api/worksheet/adjustment/${encodeURIComponent(cas)}/${version}/worksheet`
  const saved = useQuery({
    queryKey: ['worksheet-adjustment-grid', cas, version],
    queryFn: async () => (await api.get<AdjustmentWorksheet>(base)).data,
    retry: false,
  })
  const [edits, setEdits] = useState<LimitEdits>({})
  const [worked, setWorked] = useState<AdjustmentWorksheet | null>(null)
  const [busy, setBusy] = useState(false)
  const days = new Map(result.benefits.map((b) => [b.slot, b.days]))

  if (saved.error)
    return (
      <p role="alert" className="error">
        {errorMessage(saved.error)}
      </p>
    )
  if (!saved.data) return <p className="muted">Loading the worksheet…</p>
  const shown = worked ?? saved.data
  // B2: a limit can be typed and worked out on every version whose claimability allows it; only Save keeps the desktop's rules (not the last version,
  // sent to the bordereaux), so on such a version the figures are a trial and nothing is written.
  const editable = saved.data.limitsEditable
  const saveable = editable && saved.data.blocked === null
  const typed = limitList(edits)

  async function typeLimit(edit: LimitEdit) {
    const next = withLimit(edits, edit)
    setBusy(true)
    try {
      setWorked((await api.post<AdjustmentWorksheet>(`${base}/calculate`, { limits: limitList(next) })).data)
      setEdits(next)
    } catch (e) {
      notify(errorMessage(e), 'error')
    } finally {
      setBusy(false)
    }
  }

  function undo() {
    setEdits({})
    setWorked(null)
  }

  async function save() {
    setBusy(true)
    try {
      const asked = (await api.post<AdjustmentWorksheetResult>(base, { limits: typed, confirmed: false })).data
      if (asked.confirm && !(await ask(asked.confirm))) return
      const done = asked.saved ? asked : (await api.post<AdjustmentWorksheetResult>(base, { limits: typed, confirmed: true })).data
      adjustmentSavedMessages(done, cas, version).forEach((m, i) => notify(m, i === 0 ? 'success' : 'info'))
      undo()
      await saved.refetch()
      onSaved()
    } catch (e) {
      notify(errorMessage(e), 'error')
    } finally {
      setBusy(false)
    }
  }

  const columns: GridColumn<WorksheetLine>[] = [
    { key: 'category', label: 'Category', value: (r) => r.category ?? '' },
    { key: 'benefit', label: 'Benefits' },
    { key: 'days', label: 'Days/Mths', align: 'right', value: (r) => days.get(r.slot) ?? '' },
    { key: 'planEntitlement', label: 'Days/Mths@Limit(MAX)', align: 'right', value: (r) => r.planEntitlement ?? '' },
    {
      key: 'limit',
      label: 'Limit',
      align: 'right',
      sortable: false,
      value: (r) => limitText(r.limit),
      render: (r) => <LimitCell slot={r.slot} benefit={r.benefit} limit={r.limit} actual={r.actual} editable={editable} onChange={(e) => void typeLimit(e)} />,
    },
    { key: 'actual', label: 'Actual', align: 'right', value: (r) => moneyOrDash(r.actual), sortBy: (r) => r.actual },
    { key: 'approved', label: 'Approved', align: 'right', value: (r) => moneyOrDash(r.approved), sortBy: (r) => r.approved },
    { key: 'toHospital', label: 'Payable to Hosp', align: 'right', value: (r) => moneyOrDash(r.toHospital), sortBy: (r) => r.toHospital },
    { key: 'toMember', label: 'Due to/(frm) Mem', align: 'right', value: (r) => moneyOrDash(r.toMember), sortBy: (r) => r.toMember },
  ]
  const t = shown.totals

  return (
    <div className="screen-form">
      {!editable ? (
        <p role="status" className="muted">
          The limits cannot be changed: {saved.data.blocked}
        </p>
      ) : !saveable ? (
        <p role="status" className="warn-note">
          Type a limit into the Limit column to see Approved, Due to/(frm) Mem and the totals worked out again. These are a trial only and cannot be saved:{' '}
          {saved.data.blocked}
          {typed.length > 0 && ` ${typed.length} limit${typed.length === 1 ? '' : 's'} typed.`}
          {busy && ' Working…'}
        </p>
      ) : (
        <p className="muted">
          Type a limit into the Limit column to change it; Approved, Due to/(frm) Mem, the totals and the summary are worked out again. Save writes them to the
          worksheet.
          {typed.length > 0 && ` ${typed.length} limit${typed.length === 1 ? '' : 's'} typed.`}
          {busy && ' Working…'}
        </p>
      )}
      <DataGrid caption="Worksheet" columns={columns} rows={shown.lines} rowKey={(r) => String(r.slot)} tall empty="No worksheet." />
      <div className="actions" role="group" aria-label="Worksheet totals">
        <Stat label="Total Actual" value={formatMoney(t.actual)} />
        <Stat label="Total Approved" value={formatMoney(t.approved)} />
        <Stat label="Payable to Hosp" value={formatMoney(t.toHospital)} />
        <Stat label="Due to/(frm) Mem" value={formatMoney(t.toMember)} />
      </div>
      <DataGrid
        caption="Worksheet summary"
        columns={summaryColumns(shown.changed)}
        rows={summaryRows(shown.summary, shown.changed ? saved.data.summary : null, shown.lines)}
        rowKey={(r) => r.label}
      />
      {editable && (
        <ActionBar label="Worksheet actions">
          {saveable && (
            <Button variant="primary" onClick={() => void save()} busy={busy} busyLabel="Saving…" disabled={typed.length === 0}>
              Save
            </Button>
          )}
          <Button variant="ghost" onClick={undo} disabled={busy || typed.length === 0}>
            Undo the limits typed
          </Button>
        </ActionBar>
      )}
    </div>
  )
}
