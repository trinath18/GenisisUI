// Maintenance > Entity > Hospital: search the hospitals (sortable, exportable list), open one to change it, or create a new hospital, so it can then be
// put in a payor's panel (Panel Hospital Maintenance opens this tab with "Go To Hospital Entity"). A saved hospital's code cannot change: the other
// tables use it.

import { useState } from 'react'
import type { FormEvent } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { api, errorMessage } from '../../../../api/client'
import { Button } from '../../../../components/Button'
import { ComboField, ReadField, SelectField, TextField } from '../../../../components/Field'
import { ListPanel } from '../../../../components/ListPanel'
import type { GridColumn } from '../../../../components/DataGrid'
import { notify } from '../../../../lib/notifyStore'
import { STATUSES, YES_NO, SECTIONS, emptyForm, formProblem, statusLabel, toForm, toRequest } from './hospitalRules'
import type { Hospital, HospitalForm, HospitalListItem } from './hospitalRules'

const URL = '/api/maintenance/entity/hospitals'

const columns: GridColumn<HospitalListItem>[] = [
  { key: 'code', label: 'Hos Code' },
  { key: 'name', label: 'Hospital Name', className: 'wrap' },
  { key: 'state', label: 'State', value: (h) => h.state ?? '' },
  { key: 'town', label: 'Town', value: (h) => h.town ?? '' },
  { key: 'telNo', label: 'Tel No', value: (h) => h.telNo ?? '' },
  { key: 'status', label: 'Status', value: (h) => statusLabel(h.status) },
  { key: 'panel', label: 'Panel', align: 'center', value: (h) => h.panel ?? '' },
]

export function HospitalTab() {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const fromPanel = params.get('from') === 'panel-hospitals'

  const [text, setText] = useState('')
  const [status, setStatus] = useState('')
  const [filter, setFilter] = useState<{ text: string; status: string; n: number } | null>(null)
  /** The form: a new hospital (original null), or the one opened (its name exactly as stored, the table's key). */
  const [editing, setEditing] = useState<{ original: string | null; form: HospitalForm; saved?: Hospital } | null>(() =>
    params.get('new') === '1' ? { original: null, form: emptyForm() } : null,
  )
  const [busy, setBusy] = useState(false)
  // Coming back with ?new=1 (Go To Hospital Entity again, the screen kept open in its tab) opens a blank form again.
  const [seenNew, setSeenNew] = useState(params.get('new'))
  if (params.get('new') !== seenNew) {
    setSeenNew(params.get('new'))
    if (params.get('new') === '1') setEditing({ original: null, form: emptyForm() })
  }

  const lookups = useQuery({
    queryKey: ['hospital-entity', 'lookups'],
    queryFn: async () => (await api.get<{ groups: { code: string; name: string }[]; states: string[] }>(`${URL}/lookups`)).data,
    staleTime: 10 * 60 * 1000,
  })
  const search = useQuery({
    queryKey: ['hospital-entity', 'search', filter],
    enabled: filter !== null,
    queryFn: async () => (await api.get<HospitalListItem[]>(URL, { params: { text: filter!.text || undefined, status: filter!.status || undefined } })).data,
  })

  const set = (key: keyof HospitalForm) => (e: { target: { value: string } }) =>
    setEditing((ed) => (ed ? { ...ed, form: { ...ed.form, [key]: e.target.value } } : ed))

  function startNew() {
    setEditing({ original: null, form: emptyForm() })
  }

  async function open(row: HospitalListItem) {
    setBusy(true)
    try {
      const { data } = await api.get<Hospital>(`${URL}/detail`, { params: { name: row.key } })
      setEditing({ original: data.key ?? data.name, form: toForm(data), saved: data })
    } catch (e) {
      notify(errorMessage(e), 'error')
    } finally {
      setBusy(false)
    }
  }

  function close() {
    setEditing(null)
    if (params.get('new')) {
      const next = new URLSearchParams(params)
      next.delete('new')
      setParams(next)
    }
  }

  async function save(e: FormEvent) {
    e.preventDefault()
    if (!editing) return
    const problem = formProblem(editing.form)
    if (problem) return notify(problem, 'error')
    setBusy(true)
    try {
      const body = toRequest(editing.form)
      const { data } =
        editing.original === null
          ? await api.post<{ hospital: Hospital; message: string }>(URL, body)
          : await api.put<{ hospital: Hospital; message: string }>(URL, body, { params: { name: editing.original } })
      const added = editing.original === null
      setEditing({ original: data.hospital.key ?? data.hospital.name, form: toForm(data.hospital), saved: data.hospital })
      notify(
        added
          ? `Hospital ${data.hospital.code} - ${data.hospital.name} added.${fromPanel ? ' Go back to Panel Hospital Maintenance to put it in a payor’s panel.' : ''}`
          : `Hospital ${data.hospital.code} - ${data.hospital.name} saved.`,
        'success',
      )
      setFilter({ text: data.hospital.code ?? '', status: '', n: Date.now() })
      setText(data.hospital.code ?? '')
      setStatus('')
      void queryClient.invalidateQueries({ queryKey: ['hospital-entity', 'search'] })
      // The Panel Hospital lists read the hospitals afresh.
      void queryClient.invalidateQueries({ queryKey: ['panel-hospital-maintenance'] })
    } catch (err) {
      notify(errorMessage(err), 'error')
    } finally {
      setBusy(false)
    }
  }

  const form = editing?.form
  const isNew = editing?.original === null
  const groups = (lookups.data?.groups ?? []).map((g) => ({ value: g.code, label: `${g.code} - ${g.name}` }))
  // An existing hospital's group that is not in the group list still shows.
  if (form?.groupCode && !groups.some((g) => g.value === form.groupCode)) groups.push({ value: form.groupCode, label: form.groupCode })

  return (
    <div className="registration">
      {fromPanel && (
        <p className="muted">
          Opened from Panel Hospital Maintenance.{' '}
          <Button variant="link" onClick={() => navigate('/maintenance/panel-hospitals')}>
            Back to Panel Hospital Maintenance
          </Button>
        </p>
      )}

      {!editing && (
        <form
          className="screen-form"
          noValidate
          onSubmit={(e) => {
            e.preventDefault()
            setFilter({ text: text.trim(), status, n: Date.now() })
          }}
        >
          <fieldset>
            <legend>Find a hospital</legend>
            <TextField label="Hospital Code or Name" value={text} onChange={(e) => setText(e.target.value)} placeholder="Part of the code or name; blank for all" />
            <SelectField label="Status" options={[...STATUSES]} value={status} onChange={(e) => setStatus(e.target.value)} />
            <div className="actions" style={{ alignItems: 'end' }}>
              <Button variant="primary" type="submit">
                Search
              </Button>
              <Button variant="ghost" onClick={startNew}>
                New Hospital
              </Button>
            </div>
          </fieldset>
        </form>
      )}

      {!editing && search.isError && <p className="error">{errorMessage(search.error)}</p>}
      {!editing && search.data && (
        <ListPanel
          title="Hospitals"
          columns={columns}
          rows={search.data}
          rowKey={(h) => h.key}
          onSelect={(h) => void open(h)}
          empty="No hospital found. Use New Hospital to create it."
        />
      )}
      {!editing && search.data && search.data.length > 0 && <p className="muted">Click a hospital to open it.</p>}

      {editing && form && (
        <form className="screen-form" noValidate onSubmit={(e) => void save(e)}>
          <fieldset>
            <legend>{isNew ? 'New hospital' : `Hospital ${editing.saved?.code ?? ''}`}</legend>
            {isNew ? (
              <TextField label="Hospital Code" required value={form.code} onChange={set('code')} maxLength={10} hint="Letters and digits; it cannot be changed once saved." />
            ) : (
              <ReadField label="Hospital Code" value={form.code} hint="Fixed: claims and panels use it." />
            )}
            <TextField label="Hospital Name" required value={form.name} onChange={set('name')} maxLength={200} wide />
            <TextField label="Account Code" value={form.accountCode} onChange={set('accountCode')} maxLength={20} />
            <SelectField label="Group" options={groups} value={form.groupCode} onChange={set('groupCode')} />
            <SelectField label="Status" options={[...STATUSES]} value={form.status} onChange={set('status')} />
            <SelectField label="Panel" options={[...YES_NO]} value={form.panel} onChange={set('panel')} />
            <SelectField label="Discount" options={[...YES_NO]} value={form.discount} onChange={set('discount')} />
            <TextField label="Payee" value={form.payee} onChange={set('payee')} maxLength={200} />
            <TextField label="Room and Board" inputMode="decimal" value={form.roomAndBoard} onChange={set('roomAndBoard')} />
            <TextField label="Minimum Deposit" inputMode="decimal" value={form.minDeposit} onChange={set('minDeposit')} />
          </fieldset>
          {SECTIONS.map((section) => (
            <fieldset key={section.title}>
              <legend>{section.title}</legend>
              {section.fields.map((f) => (
                <TextField key={f.key} label={f.label} value={form[f.key]} onChange={set(f.key)} maxLength={f.max} wide={f.wide} />
              ))}
              {section.title === 'Address' && (
                <ComboField label="State" options={(lookups.data?.states ?? []).map((s) => ({ value: s, label: s }))} value={form.state} onChange={set('state')} maxLength={100} />
              )}
            </fieldset>
          ))}
          {editing.saved?.lastUpdateDate && (
            <p className="muted">
              Last updated by {editing.saved.lastUpdateUser ?? '?'} on {editing.saved.lastUpdateDate.slice(0, 10)}.
            </p>
          )}
          <div className="actions">
            <Button variant="primary" type="submit" busy={busy} busyLabel="Saving…">
              {isNew ? 'Add Hospital' : 'Save'}
            </Button>
            <Button variant="ghost" onClick={close} disabled={busy}>
              {isNew ? 'Cancel' : 'Back to list'}
            </Button>
            {fromPanel && !isNew && (
              <Button variant="link" onClick={() => navigate('/maintenance/panel-hospitals')}>
                Back to Panel Hospital Maintenance
              </Button>
            )}
          </div>
        </form>
      )}
    </div>
  )
}
