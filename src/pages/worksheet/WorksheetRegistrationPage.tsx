// Worksheet > Worksheet Registration (legacy frmWorksheetRegGST2015). The Register tab registers the next worksheet of a case from its invoices and the patient's plan; the other tab
// works a saved worksheet out again, row by row, beside what the desktop saved, and writes nothing.

import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import type { FormEvent } from 'react'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { api, errorMessage } from '../../api/client'
import { Button } from '../../components/Button'
import { DataGrid } from '../../components/DataGrid'
import type { GridColumn } from '../../components/DataGrid'
import { ReadField, SelectField, TextField } from '../../components/Field'
import { ActionBar, PageShell } from '../../components/Screen'
import { Tabs } from '../../components/Tabs'
import { amountText, moneyOrDash } from './enquiryRules'
import { daysText, differingRows, limitDiffers, summaryRows } from './registrationRules'
import type { CalculationLine, CalculationResult, SummaryRow } from './registrationRules'
import { RegisterWorksheet } from './RegisterWorksheet'

interface Request {
  cas: string
  version: string
}

async function load({ cas, version }: Request) {
  return (await api.get<CalculationResult>(`/api/worksheet/calculation/${encodeURIComponent(cas)}`, { params: version ? { version } : {} })).data
}

const gridColumns: GridColumn<CalculationLine>[] = [
  { key: 'benefit', label: 'Benefits', value: (r) => r.benefit },
  { key: 'limit', label: 'Limit (plan)', value: (r) => r.limit ?? '-' },
  {
    key: 'savedLimit',
    label: 'Limit (saved)',
    value: (r) => r.savedLimit ?? '',
    render: (r) => (limitDiffers(r) ? <strong className="diff">{r.savedLimit}</strong> : (r.savedLimit ?? '')),
  },
  { key: 'actual', label: 'Actual', align: 'right', value: (r) => moneyOrDash(r.actual), sortBy: (r) => r.actual },
  { key: 'approved', label: 'Approved', align: 'right', value: (r) => moneyOrDash(r.approved), sortBy: (r) => r.approved },
  { key: 'toHospital', label: 'Payable to Hosp', align: 'right', value: (r) => moneyOrDash(r.toHospital), sortBy: (r) => r.toHospital },
  { key: 'toMember', label: 'Due to/(frm) Mem', align: 'right', value: (r) => moneyOrDash(r.toMember), sortBy: (r) => r.toMember },
]

const summaryColumns: GridColumn<SummaryRow>[] = [
  { key: 'label', label: 'Summary' },
  { key: 'calculated', label: 'Calculated', align: 'right' },
  {
    key: 'saved',
    label: 'Saved',
    align: 'right',
    render: (r) => (r.differs ? <strong className="diff">{r.saved}</strong> : r.saved),
  },
]

/** The Recalculate tab: a saved worksheet worked out again beside what the desktop saved. */
function SavedWorksheetCalculation() {
  const [caseNo, setCaseNo] = useState('')
  const [error, setError] = useState('')
  const [request, setRequest] = useState<Request | null>(null)
  const calculation = useQuery({
    queryKey: ['worksheet-calculation', request],
    queryFn: () => load(request as Request),
    enabled: request !== null,
    retry: false,
    placeholderData: keepPreviousData,
  })
  const result = calculation.data

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!caseNo.trim()) {
      setError('Please enter Case Number!')
      return
    }
    setError('')
    setRequest({ cas: caseNo.trim(), version: '' })
  }

  const differing = result ? differingRows(result.lines) : []

  return (
    <>
      <p role="status" className="muted">
        This tab works a saved worksheet out again from its invoices and the patient&apos;s plan, and nothing is written here. To register the next worksheet of
        a case use the Register tab.
      </p>
      <form onSubmit={submit} noValidate>
        <ActionBar label="Case">
          <TextField
            label="Case No"
            value={caseNo}
            onChange={(e) => setCaseNo(e.target.value)}
            error={error ? { type: 'required', message: error } : undefined}
            autoFocus
          />
          {result && (
            <SelectField
              label="Version"
              blank={false}
              value={String(result.version)}
              options={result.versions.map((v) => ({ value: String(v), label: String(v) }))}
              onChange={(e) => setRequest({ cas: result.caseNo, version: e.target.value })}
            />
          )}
          <Button type="submit" disabled={calculation.isFetching}>
            {calculation.isFetching ? 'Calculatingâ€¦' : 'Calculate'}
          </Button>
        </ActionBar>
      </form>

      {request && calculation.error && (
        <p role="alert" className="error">
          {errorMessage(calculation.error)}
        </p>
      )}
      {result && (
        <>
          <div className="registration">
            <fieldset>
              <legend>Days of the stay</legend>
              <ReadField label="Room & Board days" value={daysText(result.roomDays)} hint="summed over the invoices" />
              <ReadField label="ICU days" value={daysText(result.icuDays)} hint="summed over the invoices" />
            </fieldset>
          </div>
          {result.notes.map((n) => (
            <p key={n} role="status" className="muted">
              {n}
            </p>
          ))}
          {differing.length > 0 && (
            <p role="status" className="muted">
              {differing.length === 1 ? '1 row has' : `${differing.length} rows have`} a limit from the plan that differs from the saved one (in bold):{' '}
              {differing.map((r) => r.benefit).join(', ')}.
            </p>
          )}
          <DataGrid caption="Worksheet" columns={gridColumns} rows={result.lines} rowKey={(r) => String(r.slot)} tall />
          <DataGrid caption="Worksheet summary" columns={summaryColumns} rows={summaryRows(result.calculated, result.saved)} rowKey={(r) => r.label} />
          {result.calculated && result.saved === null && <p className="muted">No figures were saved with this version, so there is nothing to compare with.</p>}
          {result.calculated && <p className="muted">Amount due to the member: {amountText(result.lines.reduce((sum, l) => sum + l.toMember, 0))}</p>}
        </>
      )}
    </>
  )
}

/** Worksheet > Worksheet Registration. */
export function WorksheetRegistrationPage() {
  const [params] = useSearchParams()
  const cas = params.get('cas') ?? ''
  return (
    <PageShell title="Worksheet Registration" subtitle="Register the next worksheet of a case from its invoices and the patient's plan">
      <Tabs
        label="Worksheet Registration"
        tabs={['Register', 'Recalculate a saved worksheet']}
        panels={[<RegisterWorksheet key={`register|${cas}`} initialCase={cas} />, <SavedWorksheetCalculation key="saved" />]}
      />
    </PageShell>
  )
}
