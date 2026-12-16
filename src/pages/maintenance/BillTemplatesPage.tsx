// Maintenance > Bill Templates (new: the desktop had no bill reading): how each hospital's bill is read for Invoice Processing > Upload Bill. A template says which pages are the bill,
// what its amount columns are, where its header values are, and which printed line or section goes to which invoice field; it is tried on a sample bill read by OCR on the server.

import { useEffect, useMemo, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { api, errorMessage } from '../../api/client'
import { Button } from '../../components/Button'
import { DataGrid } from '../../components/DataGrid'
import type { GridColumn } from '../../components/DataGrid'
import { CheckField, Field, ReadField, SelectField, TextField } from '../../components/Field'
import { ActionBar, PageShell } from '../../components/Screen'
import { formatDate, formatMoney } from '../../lib/format'
import { ask, notify } from '../../lib/notifyStore'
import { addRule, columnRoles, emptyRules, isReading, parseColumns, statusText } from '../../features/billCapture/billCapture'
import type {
  BillHeaderLabels,
  BillHospital,
  BillLine,
  BillLineRule,
  BillReading,
  BillRules,
  BillTargetField,
  BillTemplateDetail,
  BillTemplateRow,
} from '../../features/billCapture/billCapture'

const path = '/api/maintenance/bill-templates'

interface Editor {
  templateId: number | null
  hospitalCode: string
  name: string
  active: boolean
  rules: BillRules
  columnsText: string
}

const newEditor = (hospitalCode = ''): Editor => ({ templateId: null, hospitalCode, name: '', active: true, rules: emptyRules(), columnsText: emptyRules().columns.join(', ') })

const headerLabels: { key: keyof BillHeaderLabels; label: string; hint: string }[] = [
  { key: 'billNo', label: 'Bill No label', hint: 'Becomes the Invoice No' },
  { key: 'billDate', label: 'Bill Date label', hint: 'Becomes the Invoice Date' },
  { key: 'glRef', label: 'GL Reference label', hint: 'Holds the case number' },
  { key: 'admitted', label: 'Admission Date label', hint: 'Checked against the case' },
  { key: 'discharged', label: 'Discharge Date label', hint: 'Checked against the case' },
  { key: 'grandTotal', label: 'Grand Total label', hint: 'The lines used must add up to it' },
]

const templateColumns: GridColumn<BillTemplateRow>[] = [
  { key: 'hospital', label: 'Hospital', value: (r) => r.hospitalName ?? r.hospitalCode },
  { key: 'name', label: 'Template', value: (r) => r.name },
  { key: 'active', label: 'Active', value: (r) => (r.active ? 'Yes' : 'No') },
  { key: 'sample', label: 'Sample', value: (r) => (r.sampleName ? `${r.sampleName} (${statusText({ status: r.sampleStatus ?? '', pageCount: null, pagesRead: 0, error: null })})` : '') },
  { key: 'updated', label: 'Changed', value: (r) => [r.lastUpdateUser, formatDate(r.lastUpdateDate)].filter(Boolean).join(', '), sortBy: (r) => r.lastUpdateDate ?? '' },
]

const money = (v: number | null | undefined) => (v == null ? '' : formatMoney(v))

export function BillTemplatesPage() {
  const queryClient = useQueryClient()
  const [filter, setFilter] = useState('')
  const [selected, setSelected] = useState<number | null>(null)
  const [editor, setEditor] = useState<Editor | null>(null)
  const [busy, setBusy] = useState(false)
  const [trial, setTrial] = useState<BillReading | null>(null)

  const hospitals = useQuery({ queryKey: ['bill-hospitals'], queryFn: async () => (await api.get<BillHospital[]>(`${path}/hospitals`)).data, staleTime: Infinity })
  const fields = useQuery({ queryKey: ['bill-fields'], queryFn: async () => (await api.get<BillTargetField[]>(`${path}/fields`)).data, staleTime: Infinity })
  const list = useQuery({
    queryKey: ['bill-templates', filter],
    queryFn: async () => (await api.get<BillTemplateRow[]>(path, { params: filter ? { hospital: filter } : {} })).data,
  })
  const detail = useQuery({
    queryKey: ['bill-template', selected],
    queryFn: async () => (await api.get<BillTemplateDetail>(`${path}/${selected}`)).data,
    enabled: selected !== null,
    refetchInterval: (q) => (isReading(q.state.data?.sample?.status) ? 3000 : false),
  })

  // A template picked from the list is loaded into the editor once (re-reading its sample's state does not undo what is being typed).
  const loadedId = detail.data?.template.templateId
  useEffect(() => {
    if (!detail.data || loadedId !== selected) return
    const d = detail.data
    setEditor((e) =>
      e?.templateId === d.template.templateId
        ? e
        : { templateId: d.template.templateId, hospitalCode: d.template.hospitalCode, name: d.template.name, active: d.template.active, rules: d.rules, columnsText: d.rules.columns.join(', ') },
    )
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loadedId, selected])

  const hospitalOptions = useMemo(() => (hospitals.data ?? []).map((h) => ({ value: h.code, label: `${h.name ?? h.code} (${h.code})` })), [hospitals.data])
  const fieldOptions = useMemo(() => (fields.data ?? []).map((f) => ({ value: f.key, label: `${f.section}: ${f.label}` })), [fields.data])
  const fieldLabel = useMemo(() => new Map(fieldOptions.map((o) => [o.value, o.label])), [fieldOptions])

  const set = (patch: Partial<Editor>) => setEditor((e) => (e ? { ...e, ...patch } : e))
  const setRules = (patch: Partial<BillRules>) => setEditor((e) => (e ? { ...e, rules: { ...e.rules, ...patch } } : e))
  const setHeader = (key: keyof BillHeaderLabels, value: string) => setEditor((e) => (e ? { ...e, rules: { ...e.rules, header: { ...e.rules.header, [key]: value } } } : e))
  const setLine = (i: number, patch: Partial<BillLineRule>) =>
    setEditor((e) => (e ? { ...e, rules: { ...e.rules, lines: e.rules.lines.map((l, k) => (k === i ? { ...l, ...patch } : l)) } } : e))
  const removeLine = (i: number) => setEditor((e) => (e ? { ...e, rules: { ...e.rules, lines: e.rules.lines.filter((_, k) => k !== i) } } : e))

  /** The editor as the request the server takes, or what is wrong with the columns. */
  function request(): { body: object } | { error: string } {
    if (!editor) return { error: 'Pick a template or click New.' }
    const columns = parseColumns(editor.columnsText)
    if ('error' in columns) return columns
    return {
      body: {
        templateId: editor.templateId,
        hospitalCode: editor.hospitalCode,
        name: editor.name,
        active: editor.active,
        rules: { ...editor.rules, columns: columns.columns, lines: editor.rules.lines.map((l) => ({ ...l, field: l.field || null })) },
      },
    }
  }

  /** Saves the template; gives its id, or null when it could not be saved. */
  async function save(): Promise<number | null> {
    const r = request()
    if ('error' in r) {
      notify(r.error, 'error')
      return null
    }
    setBusy(true)
    try {
      const { data } = await api.post<{ templateId: number; message: string }>(path, r.body)
      notify(data.message, 'success')
      setEditor((e) => (e ? { ...e, templateId: data.templateId } : e))
      setSelected(data.templateId)
      await queryClient.invalidateQueries({ queryKey: ['bill-templates'] })
      await queryClient.invalidateQueries({ queryKey: ['bill-template', data.templateId] })
      return data.templateId
    } catch (e) {
      notify(errorMessage(e), 'error')
      return null
    } finally {
      setBusy(false)
    }
  }

  async function remove() {
    if (!editor?.templateId || !(await ask('Do you want to delete the template and its sample bill?'))) return
    try {
      await api.delete(`${path}/${editor.templateId}`)
      notify('Record Deleted', 'success')
      setEditor(null)
      setSelected(null)
      setTrial(null)
      await queryClient.invalidateQueries({ queryKey: ['bill-templates'] })
    } catch (e) {
      notify(errorMessage(e), 'error')
    }
  }

  async function uploadSample(files: FileList | null) {
    const file = files?.[0]
    if (!file || !editor) return
    // A new template is saved first: the sample is kept against the template.
    let templateId = editor.templateId
    if (templateId === null) {
      if (!editor.hospitalCode || !editor.name.trim()) return notify('Pick the hospital and type a template name before uploading the sample.', 'error')
      templateId = await save()
      if (templateId === null) return
    }
    try {
      const body = new FormData()
      body.append('file', file)
      await api.post(`${path}/${templateId}/sample`, body)
      notify('The sample bill is being read. This takes a few seconds a page.', 'info')
      setTrial(null)
      await queryClient.invalidateQueries({ queryKey: ['bill-template', templateId] })
      await queryClient.invalidateQueries({ queryKey: ['bill-templates'] })
    } catch (e) {
      notify(errorMessage(e), 'error')
    }
  }

  async function reread() {
    if (!editor?.templateId) return
    if (!(await ask('Read the sample again with the saved page marker? Save the template first if you changed it.'))) return
    try {
      await api.post(`${path}/${editor.templateId}/sample/reread`)
      setTrial(null)
      await queryClient.invalidateQueries({ queryKey: ['bill-template', editor.templateId] })
    } catch (e) {
      notify(errorMessage(e), 'error')
    }
  }

  async function tryOnSample() {
    const r = request()
    if ('error' in r) return notify(r.error, 'error')
    setBusy(true)
    try {
      setTrial((await api.post<BillReading>(`${path}/test`, r.body)).data)
    } catch (e) {
      notify(errorMessage(e), 'error')
    } finally {
      setBusy(false)
    }
  }

  const sample = editor?.templateId != null && detail.data?.template.templateId === editor.templateId ? detail.data.sample : null

  const ruleColumns: GridColumn<BillLineRule & { i: number }>[] = [
    {
      key: 'kind',
      label: 'Kind',
      sortable: false,
      render: (r) => (
        <select aria-label={`Rule ${r.i + 1} kind`} value={r.kind} onChange={(e) => setLine(r.i, { kind: e.target.value as BillLineRule['kind'] })}>
          <option value="line">Line</option>
          <option value="section">Section heading</option>
        </select>
      ),
    },
    {
      key: 'text',
      label: 'Text on the bill',
      sortable: false,
      render: (r) => <input aria-label={`Rule ${r.i + 1} text`} value={r.text} maxLength={200} onChange={(e) => setLine(r.i, { text: e.target.value })} />,
    },
    {
      key: 'field',
      label: 'Goes to',
      sortable: false,
      render: (r) => (
        <select aria-label={`Rule ${r.i + 1} field`} value={r.field ?? ''} onChange={(e) => setLine(r.i, { field: e.target.value })}>
          <option value="">{r.kind === 'line' ? '(left out)' : '(ends the section)'}</option>
          {fieldOptions.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      ),
    },
    {
      key: 'remove',
      label: '',
      sortable: false,
      render: (r) => (
        <Button variant="link" onClick={() => removeLine(r.i)}>
          Remove
        </Button>
      ),
    },
  ]

  const lineColumns: GridColumn<BillLine & { i: number }>[] = [
    { key: 'page', label: 'Page', align: 'right', value: (r) => r.page },
    { key: 'text', label: 'Text on the bill', className: 'wrap', value: (r) => r.text },
    { key: 'section', label: 'Section', value: (r) => r.section ?? '' },
    { key: 'amounts', label: 'Amounts', value: (r) => r.amounts.map(formatMoney).join('  ') },
    { key: 'net', label: 'Used', align: 'right', value: (r) => money(r.net), sortBy: (r) => r.net ?? 0 },
    {
      key: 'field',
      label: 'Goes to',
      value: (r) => (r.field ? (fieldLabel.get(r.field) ?? r.field) : ''),
      render: (r) =>
        r.field ? (
          <>
            {fieldLabel.get(r.field) ?? r.field}
            {r.problem && <span className="badge red" title={r.problem}> check</span>}
          </>
        ) : (
          <Button variant="link" onClick={() => editor && setEditor({ ...editor, rules: addRule(editor.rules, 'line', r.text) })} disabled={!r.text}>
            Add a rule
          </Button>
        ),
    },
  ]

  return (
    <PageShell title="Bill Templates" subtitle="How each hospital's bill is read when a bill is uploaded in Invoice Processing">
      <ActionBar label="Templates">
        <SelectField label="Hospital" options={hospitalOptions} value={filter} onChange={(e) => setFilter(e.target.value)} />
        <Button
          onClick={() => {
            setSelected(null)
            setTrial(null)
            setEditor(newEditor(filter))
          }}
        >
          New
        </Button>
      </ActionBar>
      {list.error && <p role="alert" className="error">{errorMessage(list.error)}</p>}
      <DataGrid
        caption="Bill templates"
        columns={templateColumns}
        rows={list.data ?? []}
        rowKey={(r) => String(r.templateId)}
        selectedKey={selected === null ? null : String(selected)}
        onSelect={(r) => {
          setTrial(null)
          setEditor(null)
          setSelected(r.templateId)
        }}
        empty="No template yet. Click New to add one for a hospital."
      />

      {editor && (
        <div className="registration">
          <fieldset>
            <legend>{editor.templateId ? `Template ${editor.templateId}` : 'New template'}</legend>
            <SelectField label="Hospital" required options={hospitalOptions} value={editor.hospitalCode} onChange={(e) => set({ hospitalCode: e.target.value })} />
            <TextField label="Template name" required maxLength={100} value={editor.name} onChange={(e) => set({ name: e.target.value })} />
            <CheckField label="Active (bills of this hospital are read with it)" checked={editor.active} onChange={(e) => set({ active: e.target.checked })} />
            <TextField
              label="Page marker"
              wide
              hint="Text near the top of every bill page, as FORMAT : SUMMARY. Pages without it are skipped. Empty: every page is read (slow)."
              maxLength={200}
              value={editor.rules.pageMarker ?? ''}
              onChange={(e) => setRules({ pageMarker: e.target.value })}
            />
            <TextField
              label="Amount columns"
              hint={`Left to right: ${columnRoles.join(', ')}. The net column is the amount used.`}
              value={editor.columnsText}
              onChange={(e) => set({ columnsText: e.target.value })}
            />
          </fieldset>
          <fieldset>
            <legend>Bill header labels (as printed)</legend>
            {headerLabels.map((h) => (
              <TextField key={h.key} label={h.label} hint={h.hint} value={editor.rules.header[h.key] ?? ''} onChange={(e) => setHeader(h.key, e.target.value)} />
            ))}
          </fieldset>
          <fieldset>
            <legend>Lines and sections</legend>
            <p className="muted">
              A line rule takes the charge line with that description. A section rule takes every charge line under that heading, unless a line rule takes it. Lines no rule takes are not
              used; the lines used must add up to the grand total. Small OCR slips (a letter misread or a space dropped) still match. A * stands for any text, for lines that change from
              bill to bill: "DR * - CONSULTATION*" takes every doctor's consultation line, "SUB TOTAL*" with no field leaves the sub-totals out. A rule without * wins over one with.
            </p>
            <DataGrid caption="Rules" columns={ruleColumns} rows={editor.rules.lines.map((l, i) => ({ ...l, i }))} rowKey={(r) => String(r.i)} empty="No rule yet." />
            <div className="actions">
              <Button variant="link" onClick={() => setRules({ lines: [...editor.rules.lines, { kind: 'line', text: '', field: null }] })}>
                Add a line rule
              </Button>
              <Button variant="link" onClick={() => setRules({ lines: [...editor.rules.lines, { kind: 'section', text: '', field: null }] })}>
                Add a section rule
              </Button>
            </div>
          </fieldset>
          <fieldset>
            <legend>Sample bill</legend>
            <Field
              label="Upload a sample (PDF or image, up to 25 MB)"
              hint={editor.templateId === null ? 'Picking a file saves the new template first (hospital and name are needed).' : 'A new sample replaces the old one.'}
            >
              <input
                type="file"
                accept=".pdf,.jpg,.jpeg,.png,.tif,.tiff,.bmp"
                disabled={busy}
                onChange={(e) => {
                  void uploadSample(e.target.files)
                  e.target.value = ''
                }}
              />
            </Field>
            {editor.templateId !== null && (
              <>
                <ReadField label="Sample" value={sample?.fileName ?? ''} />
                <ReadField label="State" value={statusText(sample)} />
                <div className="actions">
                  <Button onClick={() => void tryOnSample()} disabled={busy || sample?.status !== 'D'}>
                    Try the rules on the sample
                  </Button>
                  <Button variant="link" onClick={() => void reread()} disabled={!sample || isReading(sample.status)}>
                    Read the sample again
                  </Button>
                </div>
              </>
            )}
          </fieldset>
          <ActionBar label="Template">
            <Button onClick={() => void save()} disabled={busy}>
              Save
            </Button>
            <Button variant="link" onClick={() => void remove()} disabled={busy || editor.templateId === null}>
              Delete
            </Button>
            <Button
              variant="link"
              onClick={() => {
                setEditor(null)
                setSelected(null)
                setTrial(null)
              }}
            >
              Close
            </Button>
          </ActionBar>

          {trial && (
            <fieldset>
              <legend>What the rules read from the sample</legend>
              <ReadField label="Bill No" value={trial.header.billNo ?? 'not found'} />
              <ReadField label="Bill Date" value={trial.header.billDate ? formatDate(trial.header.billDate) : 'not found'} />
              <ReadField label="GL Reference" value={trial.header.glRef ?? 'not found'} />
              <ReadField label="Case No" value={trial.header.caseNo ?? 'not found'} />
              <ReadField label="Admission" value={trial.header.admitted ? formatDate(trial.header.admitted) : 'not found'} />
              <ReadField label="Discharge" value={trial.header.discharged ? formatDate(trial.header.discharged) : 'not found'} />
              <ReadField label="Grand Total" value={trial.header.grandTotal == null ? 'not found' : formatMoney(trial.header.grandTotal)} />
              <ReadField label="Lines used add up to" value={formatMoney(trial.linesTotal)} />
              <ReadField label="Pages read" value={trial.pages.join(', ')} />
              {trial.problems.length === 0 ? (
                <p className="success">Everything was found and the lines used add up to the grand total.</p>
              ) : (
                <ul className="error">
                  {trial.problems.map((p) => (
                    <li key={p}>{p}</li>
                  ))}
                </ul>
              )}
              <DataGrid caption="Charge lines read" columns={lineColumns} rows={trial.lines.map((l, i) => ({ ...l, i }))} rowKey={(r) => String(r.i)} tall />
              {trial.headings.length > 0 && (
                <details>
                  <summary>Lines without amounts ({trial.headings.length}): headings to use as sections</summary>
                  <ul>
                    {trial.headings.map((h, i) => (
                      <li key={`${h}-${i}`}>
                        {h}{' '}
                        <Button variant="link" onClick={() => setEditor({ ...editor, rules: addRule(editor.rules, 'section', h) })}>
                          Add as section
                        </Button>
                      </li>
                    ))}
                  </ul>
                </details>
              )}
            </fieldset>
          )}
        </div>
      )}
    </PageShell>
  )
}
