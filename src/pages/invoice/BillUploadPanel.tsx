// Invoice Processing > Upload Bill: a hospital bill of the case is read on the server (OCR with the hospital's bill template), checked against the case and its invoices, and, once the
// user confirms, fills the invoice form (a new invoice, or the saved one with the bill's number). Nothing is saved until the user saves the invoice form.

import { useMemo, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { api, errorMessage } from '../../api/client'
import { Button } from '../../components/Button'
import { DataGrid } from '../../components/DataGrid'
import type { GridColumn } from '../../components/DataGrid'
import { Field, ReadField } from '../../components/Field'
import { formatDate, formatMoney } from '../../lib/format'
import { ask, notify } from '../../lib/notifyStore'
import { billInvoiceValues, isReading, nextStep, statusText } from '../../features/billCapture/billCapture'
import type { BillCaptureRow, BillCheck, BillLine, BillReview } from '../../features/billCapture/billCapture'
import { emptyValues, valuesOf } from './invoiceEntryRules'
import type { InvoiceField, InvoiceFormData, InvoiceValues } from './invoiceEntryRules'
import type { InvoiceCaseHeader } from './invoiceRules'

const base = '/api/invoice/bill-capture'
const money = (v: number | null | undefined) => (v == null ? '' : formatMoney(v))

interface AmountRow {
  key: string
  label: string
  bill: number | null
  saved: number | null
}

const uploadInfoColumns: GridColumn<BillCaptureRow>[] = [
  { key: 'file', label: 'Bill', value: (r) => r.fileName },
  { key: 'uploaded', label: 'Uploaded', value: (r) => `${formatDate(r.createdDate)} ${r.createdBy ?? ''}`.trim(), sortBy: (r) => r.createdDate },
  { key: 'state', label: 'State', value: (r) => statusText(r) },
  { key: 'invoice', label: 'Invoice saved', value: (r) => (r.invoiceIndex == null ? '' : 'Yes') },
]

/** The panel. `onUse` opens the invoice form filled from the bill. */
export function BillUploadPanel({
  header,
  fields,
  onUse,
  onClose,
}: {
  header: InvoiceCaseHeader
  fields: readonly InvoiceField[]
  onUse: (entry: { index: number | null; initial: InvoiceValues; captureId: number; billNo: string }) => void
  onClose: () => void
}) {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const [captureId, setCaptureId] = useState<number | null>(null)
  const [uploading, setUploading] = useState(false)
  const [deleting, setDeleting] = useState<number | null>(null)
  const uploads = useQuery({
    queryKey: ['bill-captures', header.caseNo],
    queryFn: async () => (await api.get<BillCaptureRow[]>(`${base}/case/${encodeURIComponent(header.caseNo)}`)).data,
  })
  const capture = useQuery({
    queryKey: ['bill-capture', captureId],
    queryFn: async () => (await api.get<BillCaptureRow>(`${base}/${captureId}`)).data,
    enabled: captureId !== null,
    refetchInterval: (q) => (isReading(q.state.data?.status) ? 3000 : false),
  })
  const review = useQuery({
    queryKey: ['bill-review', captureId],
    queryFn: async () => (await api.get<BillReview>(`${base}/${captureId}/review`)).data,
    enabled: captureId !== null && capture.data?.status === 'D',
    retry: false,
  })

  const labels = useMemo(() => new Map(fields.map((f) => [f.key, `${f.section}: ${f.label}`])), [fields])

  async function upload(files: FileList | null) {
    const file = files?.[0]
    if (!file) return
    setUploading(true)
    try {
      const body = new FormData()
      body.append('file', file)
      const { data } = await api.post<BillCaptureRow>(`${base}/${encodeURIComponent(header.caseNo)}`, body)
      setCaptureId(data.captureId)
      notify('The bill is being read. This takes a few seconds a page.', 'info')
      await queryClient.invalidateQueries({ queryKey: ['bill-captures', header.caseNo] })
    } catch (e) {
      notify(errorMessage(e), 'error')
    } finally {
      setUploading(false)
    }
  }

  /** Removes a bill uploaded by mistake (the server keeps one an invoice was saved from). */
  async function remove(row: BillCaptureRow) {
    if (!(await ask(`Do you want to delete the uploaded bill "${row.fileName}" (${formatDate(row.createdDate)})? This cannot be undone.`))) return
    setDeleting(row.captureId)
    try {
      await api.delete(`${base}/${row.captureId}`)
      notify('Record Deleted', 'success')
      setCaptureId((id) => (id === row.captureId ? null : id))
    } catch (e) {
      notify(errorMessage(e), 'error')
    } finally {
      setDeleting(null)
      await queryClient.invalidateQueries({ queryKey: ['bill-captures', header.caseNo] })
    }
  }

  const uploadColumns: GridColumn<BillCaptureRow>[] = [
    ...uploadInfoColumns,
    {
      key: 'delete',
      label: '',
      sortable: false,
      className: 'action-cell',
      render: (row) => (
        // The row itself selects the bill on a click, Enter or Space: the button's are kept from it.
        <span onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
          <Button variant="link" aria-label={`Delete bill ${row.fileName}`} disabled={deleting !== null} onClick={() => void remove(row)}>
            Delete
          </Button>
        </span>
      ),
    },
  ]

  const r = captureId === null ? undefined : review.data
  const step = r ? nextStep(r) : null
  const failed = r ? r.checks.filter((c) => !c.ok) : []

  /** The user confirms the bill: the invoice form opens filled from it (asked first when a check did not pass). */
  async function use() {
    if (!r || captureId === null) return
    if (
      failed.length > 0 &&
      !(await ask(`These checks did not pass:\n${failed.map((c) => `- ${c.name}: ${c.detail}`).join('\n')}\n\nFill the invoice from the bill anyway?`))
    )
      return
    try {
      const billNo = r.proposed.invoiceNo ?? ''
      if (step === 'create') {
        onUse({ index: null, initial: billInvoiceValues(emptyValues(header), r, new Date(), true), captureId, billNo })
      } else if (step === 'change' && r.existing) {
        const data = (await api.get<InvoiceFormData>(`/api/invoice/${encodeURIComponent(header.caseNo)}/${r.existing.index}/form`)).data
        onUse({ index: r.existing.index, initial: billInvoiceValues(valuesOf(data.form, fields), r, new Date(), false), captureId, billNo })
      }
    } catch (e) {
      notify(errorMessage(e), 'error')
    }
  }

  const amountRows: AmountRow[] = r
    ? [
        ...Object.entries(r.proposed.amounts)
          .filter(([k]) => labels.has(k))
          .map(([k, v]) => ({ key: k, label: labels.get(k) ?? k, bill: v, saved: r.differences.find((d) => d.key === k)?.saved ?? (r.existing ? v : null) })),
        ...r.differences
          .filter((d) => !(d.key in r.proposed.amounts))
          .map((d) => ({ key: d.key, label: labels.get(d.key) ?? d.label, bill: null, saved: d.saved })),
      ]
    : []
  const amountColumns: GridColumn<AmountRow>[] = [
    { key: 'label', label: 'Invoice field', value: (x) => x.label },
    { key: 'bill', label: 'From the bill', align: 'right', value: (x) => money(x.bill), sortBy: (x) => x.bill ?? 0 },
    ...(r?.existing
      ? [
          {
            key: 'saved',
            label: `Saved invoice ${r.existing.invoiceNo ?? ''}`,
            align: 'right' as const,
            value: (x: AmountRow) => money(x.saved),
            sortBy: (x: AmountRow) => x.saved ?? 0,
          },
          {
            key: 'diff',
            label: 'Difference',
            align: 'right' as const,
            value: (x: AmountRow) => ((x.bill ?? 0) === (x.saved ?? 0) ? '' : formatMoney((x.bill ?? 0) - (x.saved ?? 0))),
            sortBy: (x: AmountRow) => (x.bill ?? 0) - (x.saved ?? 0),
          },
        ]
      : []),
  ]
  const lineColumns: GridColumn<BillLine & { i: number }>[] = [
    { key: 'page', label: 'Page', align: 'right', value: (x) => x.page },
    { key: 'text', label: 'Text on the bill', className: 'wrap', value: (x) => x.text },
    { key: 'amounts', label: 'Amounts', value: (x) => x.amounts.map(formatMoney).join('  ') },
    { key: 'net', label: 'Used', align: 'right', value: (x) => money(x.net), sortBy: (x) => x.net ?? 0 },
    { key: 'field', label: 'Goes to', value: (x) => (x.field ? (labels.get(x.field) ?? x.field) : 'not used') },
    { key: 'problem', label: 'Check', value: (x) => x.problem ?? '' },
  ]

  return (
    <div className="registration">
      <fieldset>
        <legend>Upload Bill</legend>
        <p className="muted">
          The bill is read on this server with the template of the case&apos;s hospital (Maintenance &gt; Bill Templates) and checked against the case. Nothing
          is saved until you save the invoice.
        </p>
        <Field label="Hospital bill (PDF or image, up to 25 MB)">
          <input
            type="file"
            accept=".pdf,.jpg,.jpeg,.png,.tif,.tiff,.bmp"
            disabled={uploading}
            onChange={(e) => {
              void upload(e.target.files)
              e.target.value = ''
            }}
          />
        </Field>
        {captureId !== null && <ReadField label="State" value={statusText(capture.data)} />}
        {(uploads.data?.length ?? 0) > 0 && (
          <DataGrid
            caption="Bills uploaded for this case"
            columns={uploadColumns}
            rows={uploads.data ?? []}
            rowKey={(x) => String(x.captureId)}
            selectedKey={captureId === null ? null : String(captureId)}
            onSelect={(x) => setCaptureId(x.captureId)}
          />
        )}
        <div className="actions">
          <Button variant="link" onClick={onClose}>
            Close
          </Button>
        </div>
      </fieldset>

      {review.error && (
        <p role="alert" className="error">
          {errorMessage(review.error)}
        </p>
      )}
      {r && (
        <>
          <fieldset>
            <legend>Bill {r.reading.header.billNo ?? ''}</legend>
            <ReadField label="Read with" value={`${r.template.name} (${r.template.hospitalName ?? r.template.hospitalCode})`} />
            <ReadField label="Bill No" value={r.reading.header.billNo ?? 'not found'} />
            <ReadField label="Bill Date" value={r.reading.header.billDate ? formatDate(r.reading.header.billDate) : 'not found'} />
            <ReadField label="GL Reference" value={r.reading.header.glRef ?? 'not found'} />
            <ReadField label="Admission" value={r.reading.header.admitted ? formatDate(r.reading.header.admitted) : 'not found'} />
            <ReadField label="Discharge" value={r.reading.header.discharged ? formatDate(r.reading.header.discharged) : 'not found'} />
            <ReadField label="Bill total" value={money(r.reading.header.grandTotal) || 'not found'} />
            <ReadField label="Invoice amount from the bill" value={formatMoney(r.proposed.invoiceAmount)} />
            <ul className="check-list" aria-label="Checks">
              {r.checks.map((c: BillCheck) => (
                <li key={c.name}>
                  <span className={`badge ${c.ok ? 'green' : 'red'}`}>{c.ok ? 'OK' : 'Check'}</span> <strong>{c.name}</strong>: {c.detail}
                </li>
              ))}
            </ul>
            {r.reading.problems.length > 0 && (
              <ul className="error">
                {r.reading.problems.map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>
            )}
          </fieldset>
          <DataGrid caption="Invoice amounts" columns={amountColumns} rows={amountRows} rowKey={(x) => x.key} empty="The template took no line of this bill." />
          <details>
            <summary>Every charge line read ({r.reading.lines.length})</summary>
            <DataGrid caption="Charge lines" columns={lineColumns} rows={r.reading.lines.map((l, i) => ({ ...l, i }))} rowKey={(x) => String(x.i)} tall />
          </details>
          <div className="actions">
            {step === 'create' && <Button onClick={() => void use()}>Create the invoice from the bill</Button>}
            {step === 'change' && <Button onClick={() => void use()}>Change invoice {r.existing?.invoiceNo} to the bill</Button>}
            {step === 'adjust-worksheet' && r.existing && (
              <Button
                onClick={() =>
                  navigate(
                    `/worksheet/adjustment?cas=${encodeURIComponent(header.caseNo)}${r.existing?.worksheetVersion ? `&version=${encodeURIComponent(r.existing.worksheetVersion)}` : ''}`,
                  )
                }
              >
                Open Worksheet Adjustment (version {r.existing.worksheetVersion})
              </Button>
            )}
            {step === 'none' && <p className="muted">The invoice with this number has been bordxed: it cannot change.</p>}
          </div>
        </>
      )}
    </div>
  )
}
