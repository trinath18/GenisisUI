import { useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, errorMessage } from '../../../../api/client'
import { entityApi } from '../api/entityApi'
import { formatMoney } from '../../../../lib/format'
import { Button } from '../../../../components/Button'
import { ListPanel } from '../../../../components/ListPanel'
import type { GridColumn } from '../../../../components/DataGrid'
import { HospitalTab } from './HospitalTab'
import { EntityTableTab } from './EntityTableTab'
import type { EntityTable, Lookups } from './entityTableRules'
import { ScreenTitle } from '../../../../components/Screen'

interface ProcedureRow {
  index: number
  bodyPart: string | null
  code: string | null
  narrative: string | null
  surgeonCategory: string | null
  anaesthetistCategory: string | null
  part: string | null
  partACost: string | null
  pageNo: string | null
}

const emptyProcedure = { bodyPart: '', code: '', narrative: '', surgeonCategory: '', anaesthetistCategory: '', part: '', partACost: '', pageNo: '' }
type ProcedureForm = typeof emptyProcedure

/** The Edit and Delete links of a row (not exported, not sorted). */
function actionsColumn<T>(busy: boolean, onEdit: (r: T) => void, onDelete: (r: T) => void): GridColumn<T> {
  return {
    key: 'actions',
    label: '',
    sortable: false,
    className: 'action-cell',
    render: (r) => (
      <>
        <Button variant="link" disabled={busy} onClick={() => onEdit(r)}>
          Edit
        </Button>
        <Button variant="link" disabled={busy} onClick={() => onDelete(r)}>
          Delete
        </Button>
      </>
    ),
  }
}

/** The procedures list: sorted by clicking a heading, and exported (the desktop's Print sent the list to Excel). */
const procedureColumns = (busy: boolean, onEdit: (r: ProcedureRow) => void, onDelete: (r: ProcedureRow) => void): GridColumn<ProcedureRow>[] => [
  { key: 'bodyPart', label: 'Main Body Part', value: (r) => r.bodyPart ?? '' },
  { key: 'code', label: 'OPCS Code', align: 'center', value: (r) => r.code ?? '' },
  { key: 'narrative', label: 'OPCS Narrative', className: 'wrap', value: (r) => r.narrative ?? '' },
  { key: 'surgeonCategory', label: "Surgeon's Category", align: 'center', value: (r) => r.surgeonCategory ?? '' },
  { key: 'anaesthetistCategory', label: "Anaesthetist's Category", align: 'center', value: (r) => r.anaesthetistCategory ?? '' },
  { key: 'part', label: 'Part', align: 'center', value: (r) => r.part ?? '' },
  { key: 'partACost', label: 'Part A Cost', align: 'right', value: (r) => r.partACost ?? '', sortBy: (r) => Number(r.partACost) || 0 },
  { key: 'pageNo', label: 'Page No', align: 'right', value: (r) => r.pageNo ?? '', sortBy: (r) => Number(r.pageNo) || 0 },
  actionsColumn(busy, onEdit, onDelete),
]

/** Procedures tab (MMAProcedures). Search matches part of the main body part and OPCS code. */
function ProceduresTab() {
  const queryClient = useQueryClient()
  const [form, setForm] = useState<ProcedureForm>(emptyProcedure)
  const [editing, setEditing] = useState<number | null>(null)
  const [filter, setFilter] = useState<{ bodyPart: string; code: string; n: number } | null>(null)
  const [done, setDone] = useState<string | null>(null)

  const search = useQuery({
    queryKey: ['mma-procedures', filter],
    enabled: filter !== null,
    queryFn: async () =>
      entityApi.searchProcedures<{ rows: ProcedureRow[]; truncated: boolean; limit: number }>({
        bodyPart: filter!.bodyPart || undefined,
        code: filter!.code || undefined,
      }),
  })
  const refresh = () => queryClient.invalidateQueries({ queryKey: ['mma-procedures'] })

  const save = useMutation({
    mutationFn: async () => entityApi.saveProcedure(editing, form),
    onSuccess: () => {
      setDone(editing === null ? 'Record Saved...' : 'Record Updated...')
      if (filter === null) setFilter({ bodyPart: form.bodyPart.trim(), code: form.code.trim(), n: 0 })
      clear()
      refresh()
    },
  })
  const remove = useMutation({
    mutationFn: async (index: number) => entityApi.deleteProcedure(index),
    onSuccess: (_, index) => {
      setDone('Record Deleted...')
      if (editing === index) clear()
      refresh()
    },
  })
  const busy = save.isPending || remove.isPending

  const resetFeedback = () => {
    setDone(null)
    if (!save.isPending) save.reset()
    if (!remove.isPending) remove.reset()
  }
  const clear = () => {
    setForm(emptyProcedure)
    setEditing(null)
  }
  const onSave = (e: FormEvent) => {
    e.preventDefault()
    if (busy) return
    resetFeedback()
    if (window.confirm('Do you want to save the record?')) save.mutate()
  }
  const onEdit = (r: ProcedureRow) => {
    resetFeedback()
    setEditing(r.index)
    setForm({
      bodyPart: r.bodyPart ?? '',
      code: r.code ?? '',
      narrative: r.narrative ?? '',
      surgeonCategory: r.surgeonCategory ?? '',
      anaesthetistCategory: r.anaesthetistCategory ?? '',
      part: r.part ?? '',
      partACost: r.partACost ?? '',
      pageNo: r.pageNo ?? '',
    })
  }
  const field = (name: keyof ProcedureForm, label: string, maxLength: number, extra?: { digits?: boolean; number?: boolean; upper?: boolean }) => (
    <label className="form-field">
      <span>{label}</span>
      <input
        value={form[name]}
        maxLength={maxLength}
        inputMode={extra?.digits ? 'numeric' : extra?.number ? 'decimal' : undefined}
        disabled={busy}
        onChange={(e) => {
          let v = e.target.value
          if (extra?.digits) v = v.replace(/\D/g, '')
          // KeyNumber: the desktop's number boxes took digits, '-' and '.'.
          if (extra?.number) v = v.replace(/[^-.0-9]/g, '')
          if (extra?.upper) v = v.toUpperCase()
          setForm({ ...form, [name]: v })
        }}
      />
    </label>
  )

  return (
    <section>
      <form className="registration" onSubmit={onSave}>
        <fieldset>
          {field('bodyPart', 'Main Body Part *', 100)}
          {field('code', 'OPCS Code', 10, { upper: true })}
          <label className="form-field wide">
            <span>OPCS Narrative *</span>
            <textarea value={form.narrative} maxLength={400} rows={3} disabled={busy} onChange={(e) => setForm({ ...form, narrative: e.target.value })} />
          </label>
          {field('surgeonCategory', "Surgeon's Category", 30, { upper: true })}
          {field('anaesthetistCategory', "Anaesthetist's Category", 30, { upper: true })}
          <label className="form-field">
            <span>Part</span>
            <select value={form.part} disabled={busy} onChange={(e) => setForm({ ...form, part: e.target.value })}>
              <option value="" />
              {form.part && !['A', 'B', 'C'].includes(form.part) && <option value={form.part}>{form.part}</option>}
              <option value="A">A</option>
              <option value="B">B</option>
              <option value="C">C</option>
            </select>
          </label>
          {field('partACost', 'Part A Cost', 50, { number: true })}
          {field('pageNo', 'Page No *', 10, { digits: true })}
        </fieldset>
        {save.isError && <p className="error">{errorMessage(save.error)}</p>}
        {remove.isError && <p className="error">{errorMessage(remove.error)}</p>}
        {done && <p className="success">{done}</p>}
        <div className="actions">
          <Button variant="primary" type="submit" disabled={busy}>
            {editing === null ? 'Save' : 'Update'}
          </Button>
          <Button
            variant="ghost"
            disabled={busy || editing !== null}
            onClick={() => {
              resetFeedback()
              setFilter((f) => ({ bodyPart: form.bodyPart.trim(), code: form.code.trim(), n: (f?.n ?? 0) + 1 }))
            }}
          >
            Search
          </Button>
          <Button
            variant="link"
            disabled={busy}
            onClick={() => {
              resetFeedback()
              clear()
            }}
          >
            Clear
          </Button>
        </div>
      </form>

      {search.isError && <p className="error">{errorMessage(search.error)}</p>}
      {search.data && (
        <ListPanel
          title="MMA Procedures"
          columns={procedureColumns(busy, onEdit, (r) => window.confirm('Do you want to delete the record?') && (resetFeedback(), remove.mutate(r.index)))}
          rows={search.data.rows}
          rowKey={(r) => String(r.index)}
          truncated={search.data.truncated}
          limit={search.data.limit}
          selectedKey={editing === null ? null : String(editing)}
          onSelect={onEdit}
        />
      )}
    </section>
  )
}

interface FeeRow {
  index: number
  surgeonCategory: string | null
  surgeonFee: number | null
  anaesthetistCategory: string | null
  anaesthetistFee: number | null
}

const emptyFee = { surgeonCategory: '', surgeonFee: '', anaesthetistCategory: '', anaesthetistFee: '' }
const amount = (v: string) => (v.trim() === '' ? null : Number(v))

/** The look up list: sorted by clicking a heading, and exported. */
const feeColumns = (busy: boolean, onEdit: (r: FeeRow) => void, onDelete: (r: FeeRow) => void): GridColumn<FeeRow>[] => [
  { key: 'surgeonCategory', label: "Surgeon's Category", align: 'center', value: (r) => r.surgeonCategory ?? '' },
  { key: 'surgeonFee', label: "Surgeon's Fees", align: 'right', value: (r) => formatMoney(r.surgeonFee), sortBy: (r) => r.surgeonFee ?? 0 },
  { key: 'anaesthetistCategory', label: "Anaesthetist's Category", align: 'center', value: (r) => r.anaesthetistCategory ?? '' },
  { key: 'anaesthetistFee', label: "Anaesthetist's Fees", align: 'right', value: (r) => formatMoney(r.anaesthetistFee), sortBy: (r) => r.anaesthetistFee ?? 0 },
  actionsColumn(busy, onEdit, onDelete),
]

/** Look Up Table tab (MMAFees): surgeon and anaesthetist fee per category. Search matches part of either category. */
function LookUpTab() {
  const queryClient = useQueryClient()
  const [form, setForm] = useState(emptyFee)
  const [editing, setEditing] = useState<number | null>(null)
  const [filter, setFilter] = useState<{ surgeonCategory: string; anaesthetistCategory: string; n: number } | null>(null)
  const [done, setDone] = useState<string | null>(null)

  const search = useQuery({
    queryKey: ['mma-fees', filter],
    enabled: filter !== null,
    queryFn: async () =>
      entityApi.searchFees<FeeRow>({
        surgeonCategory: filter!.surgeonCategory || undefined,
        anaesthetistCategory: filter!.anaesthetistCategory || undefined,
      }),
  })
  const refresh = () => queryClient.invalidateQueries({ queryKey: ['mma-fees'] })

  const save = useMutation({
    mutationFn: async () => {
      const body = {
        surgeonCategory: form.surgeonCategory,
        surgeonFee: amount(form.surgeonFee),
        anaesthetistCategory: form.anaesthetistCategory,
        anaesthetistFee: amount(form.anaesthetistFee),
      }
      return entityApi.saveFee(editing, body)
    },
    onSuccess: () => {
      setDone(editing === null ? 'Record Saved...' : 'Record Updated...')
      if (filter === null) setFilter({ surgeonCategory: '', anaesthetistCategory: '', n: 0 })
      clear()
      refresh()
    },
  })
  const remove = useMutation({
    mutationFn: async (index: number) => entityApi.deleteFee(index),
    onSuccess: (_, index) => {
      setDone('Record Deleted...')
      if (editing === index) clear()
      refresh()
    },
  })
  const busy = save.isPending || remove.isPending

  const resetFeedback = () => {
    setDone(null)
    if (!save.isPending) save.reset()
    if (!remove.isPending) remove.reset()
  }
  const clear = () => {
    setForm(emptyFee)
    setEditing(null)
  }
  const onSave = (e: FormEvent) => {
    e.preventDefault()
    if (busy) return
    resetFeedback()
    if (window.confirm('Do you want to save the record?')) save.mutate()
  }
  const onEdit = (r: FeeRow) => {
    resetFeedback()
    setEditing(r.index)
    setForm({
      surgeonCategory: r.surgeonCategory ?? '',
      surgeonFee: r.surgeonFee?.toString() ?? '',
      anaesthetistCategory: r.anaesthetistCategory ?? '',
      anaesthetistFee: r.anaesthetistFee?.toString() ?? '',
    })
  }

  return (
    <section>
      <form className="registration" onSubmit={onSave}>
        <fieldset>
          <label className="form-field">
            <span>Surgeon's Category</span>
            <input
              value={form.surgeonCategory}
              maxLength={10}
              disabled={busy}
              onChange={(e) => setForm({ ...form, surgeonCategory: e.target.value.toUpperCase() })}
            />
          </label>
          <label className="form-field">
            <span>Surgeon's Fees</span>
            <input
              type="number"
              min={0}
              step="0.01"
              value={form.surgeonFee}
              disabled={busy}
              onChange={(e) => setForm({ ...form, surgeonFee: e.target.value })}
            />
          </label>
          <label className="form-field">
            <span>Anaesthetist's Category</span>
            <input
              value={form.anaesthetistCategory}
              maxLength={50}
              disabled={busy}
              onChange={(e) => setForm({ ...form, anaesthetistCategory: e.target.value.toUpperCase() })}
            />
          </label>
          <label className="form-field">
            <span>Anaesthetists Fees</span>
            <input
              type="number"
              min={0}
              step="0.01"
              value={form.anaesthetistFee}
              disabled={busy}
              onChange={(e) => setForm({ ...form, anaesthetistFee: e.target.value })}
            />
          </label>
        </fieldset>
        {save.isError && <p className="error">{errorMessage(save.error)}</p>}
        {remove.isError && <p className="error">{errorMessage(remove.error)}</p>}
        {done && <p className="success">{done}</p>}
        <div className="actions">
          <Button variant="primary" type="submit" disabled={busy}>
            {editing === null ? 'Save' : 'Update'}
          </Button>
          <Button
            variant="ghost"
            disabled={busy || editing !== null}
            onClick={() => {
              resetFeedback()
              setFilter((f) => ({ surgeonCategory: form.surgeonCategory.trim(), anaesthetistCategory: form.anaesthetistCategory.trim(), n: (f?.n ?? 0) + 1 }))
            }}
          >
            Search
          </Button>
          <Button
            variant="link"
            disabled={busy}
            onClick={() => {
              resetFeedback()
              clear()
            }}
          >
            Clear
          </Button>
        </div>
      </form>

      {search.isError && <p className="error">{errorMessage(search.error)}</p>}
      {search.data && (
        <ListPanel
          title="MMA Look Up Table"
          columns={feeColumns(busy, onEdit, (r) => window.confirm('Do you want to delete the record?') && (resetFeedback(), remove.mutate(r.index)))}
          rows={search.data}
          rowKey={(r) => String(r.index)}
          selectedKey={editing === null ? null : String(editing)}
          onSelect={onEdit}
        />
      )}
    </section>
  )
}

const fixedTabs: { id: string; label: string; body: () => ReactNode }[] = [
  { id: 'procedures', label: 'Procedures', body: () => <ProceduresTab /> },
  { id: 'look-up', label: 'Look Up Table', body: () => <LookUpTab /> },
]

/** Maintenance > Entity: legacy frmMMA (Malaysian Medical Association schedule) and the tabs of legacy frmMaintenanceGeneral ("Entity Maintenance":
 * Access Fees, Hospital Info, Clinic Info, Payor Info, Payor Branch, Service Provider, Hospital Group, Group Company, Payor Group, Agent, Special
 * Approval, Invoice Rec. Mode), described by the API. */
export function EntityMaintenanceScreen() {
  const [params, setParams] = useSearchParams()
  const catalog = useQuery({
    queryKey: ['entity-table-catalog'],
    queryFn: async () => (await api.get<EntityTable[]>('/api/maintenance/entity/tables')).data,
    staleTime: Infinity,
  })
  const lookups = useQuery({
    queryKey: ['entity-table-lookups'],
    queryFn: async () => (await api.get<Lookups>('/api/maintenance/entity/tables/lookups')).data,
    staleTime: 10 * 60 * 1000,
  })
  const tableTabs = (catalog.data ?? []).map((t) => ({ id: t.name, label: t.title, body: () => <EntityTableTab key={t.name} table={t} lookups={lookups.data} /> }))
  const hospital = { id: 'hospital', label: 'Hospital Info', body: () => <HospitalTab /> }
  // The desktop's tab order: Access Fees, Hospital Info, then the others.
  const tabs = [...fixedTabs, ...tableTabs.slice(0, 1), hospital, ...tableTabs.slice(1)]
  const current = tabs.find((t) => t.id === params.get('tab')) ?? tabs[0]

  return (
    <section>
      <ScreenTitle title="Entity Maintenance" info="Malaysian Medical Association schedule, and the payors, hospitals, clinics, groups and codes the other screens use" />
      {catalog.isError && <p className="error">{errorMessage(catalog.error)}</p>}
      <div className="tabs" role="tablist">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={t.id === current.id}
            className={t.id === current.id ? 'active' : undefined}
            onClick={() => setParams({ tab: t.id })}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div className="tab-body" key={current.id}>
        {current.body()}
      </div>
    </section>
  )
}
