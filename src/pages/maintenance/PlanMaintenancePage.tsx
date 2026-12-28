import { useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, errorMessage } from '../../api/client'
import { Button } from '../../components/Button'
import { ListPanel } from '../../components/ListPanel'
import type { ListSize } from '../../lib/listPanel'
import type { GridColumn } from '../../components/DataGrid'


interface Option {
  code: string
  name: string
}
interface Lookups {
  healthCodes: Option[]
  payors: Option[]
  productCategories: Option[]
  policyWordings: string[]
  maxPlans: number
}
interface PlanRow {
  index: number
  healthCode: string
  code: string
  description: string | null
  payorCode: string | null
  groupCompany: string | null
  productCategory: string | null
  effectiveDate: string | null
  annualLimitInd: string | null
  premiumInd: string | null
  mcoInd: string | null
  policyWording: string | null
  clientPlan: string | null
  topUpStatus: string | null
  coPayment: string | null
  specialGracePeriod: string | null
  specialGracePeriodDays: number | null
  smPlan: string | null
  lifetimeStatus: string | null
  sof: string | null
  meal: string | null
  nursing: string | null
  tax: string | null
  mri: string | null
  managementFee: string | null
  disIndicator: string | null
  startAge: number | null
  endAge: number | null
  clientPolicyNo: string | null
  coPayPercent: number | null
  payClaim: string | null
  payClaimDays: number | null
}
interface SearchResult {
  rows: PlanRow[]
  truncated: boolean
  limit: number
}
interface CreatedPlan {
  index: number
  code: string
  description: string | null
}

const yesNo = [
  ['annualLimitInd', 'Annual Limit Ind.'],
  ['lifetimeStatus', 'Life Time Status'],
  ['premiumInd', 'Premium Ind.'],
  ['mcoInd', 'MCO Ind.'],
  ['topUpStatus', 'Topup Status'],
  ['specialGracePeriod', 'Special GPeriod'],
  ['coPayment', 'Co-Payment'],
  ['meal', 'Meals'],
  ['nursing', 'Nursing Charges'],
  ['tax', 'Tax'],
  ['mri', 'MRI'],
  ['sof', 'SOF'],
  ['smPlan', 'New SM Plan'],
  ['managementFee', 'Mgmt. Fee'],
  ['disIndicator', 'Dis. Indicator'],
  ['payClaim', 'Pay & Claim'],
] as const

type Form = Record<string, string>
const emptyLines = () => Array.from({ length: 6 }, () => ({ code: '', description: '' }))

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="form-field">
      <span>{label}</span>
      {children}
    </label>
  )
}

export function PlanMaintenancePage() {
  const queryClient = useQueryClient()
  const [form, setForm] = useState<Form>({})
  const [lines, setLines] = useState(emptyLines)
  const [filter, setFilter] = useState<Form | null>(null)
  const [created, setCreated] = useState<CreatedPlan[] | null>(null)
  const [editing, setEditing] = useState<PlanRow | null>(null)
  const [updated, setUpdated] = useState<string | null>(null)
  const set = (key: string) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [key]: e.target.value }))

  const lookups = useQuery({ queryKey: ['plan-lookups'], queryFn: async () => (await api.get<Lookups>('/api/maintenance/plans/lookups')).data })
  const clientPlans = useQuery({
    queryKey: ['client-plans', form.payorCode ?? ''],
    queryFn: async () => (await api.get<string[]>('/api/maintenance/plans/client-plans', { params: { payorCode: form.payorCode } })).data,
  })
  const [size, setSize] = useState<ListSize>(500)
  const search = useQuery({
    queryKey: ['plans', filter, size],
    enabled: filter !== null,
    queryFn: async () => (await api.get<SearchResult>('/api/maintenance/plans', { params: { ...filter, max: size } })).data,
  })

  const isN = form.healthCode === 'N'
  const isS = form.healthCode === 'S'
  const count = editing ? 1 : isN ? Number(form.numberOfPlans || 0) : 6

  const save = useMutation({
    mutationFn: async () => {
      const num = (v?: string) => (v ? Number(v) : null)
      const body = {
        ...form,
        numberOfPlans: isN ? num(form.numberOfPlans) : null,
        specialGracePeriodDays: num(form.specialGracePeriodDays),
        startAge: num(form.startAge),
        endAge: num(form.endAge),
        coPayPercent: num(form.coPayPercent),
        payClaimDays: form.payClaim === 'Y' ? num(form.payClaimDays) : null,
        effectiveDate: form.effectiveDate || null,
        plans: lines.slice(0, count).map((l) => ({ code: isS ? l.code : null, description: l.description })),
      }
      if (editing) {
        await api.put(`/api/maintenance/plans/${editing.index}`, { ...body, numberOfPlans: isN ? 1 : null })
        return null
      }
      return (await api.post<CreatedPlan[]>('/api/maintenance/plans', body)).data
    },
    onSuccess: (data) => {
      if (data) setCreated(data)
      else setUpdated(`Record Updated... Plan code: ${editing?.code}`)
      setEditing(null)
      setForm({})
      setLines(emptyLines())
      queryClient.invalidateQueries({ queryKey: ['plans'] })
    },
  })
  const remove = useMutation({
    mutationFn: async (index: number) => api.delete(`/api/maintenance/plans/${index}`),
    onSuccess: (_, index) => {
      if (editing?.index === index) clear()
      queryClient.invalidateQueries({ queryKey: ['plans'] })
    },
  })

  const clear = () => {
    setEditing(null)
    setForm({})
    setLines(emptyLines())
    setCreated(null)
    setUpdated(null)
    save.reset()
    if (!remove.isPending) remove.reset()
  }
  const onEdit = (r: PlanRow) => {
    const text = (v: string | number | null) => (v === null || v === undefined ? '' : String(v).trim())
    const f: Form = {
      healthCode: text(r.healthCode),
      payorCode: text(r.payorCode),
      groupCompany: text(r.groupCompany),
      specialGracePeriodDays: text(r.specialGracePeriodDays),
      effectiveDate: r.effectiveDate?.slice(0, 10) ?? '',
      productCategory: text(r.productCategory),
      startAge: text(r.startAge),
      endAge: text(r.endAge),
      policyWording: text(r.policyWording),
      clientPlan: text(r.clientPlan),
      clientPolicyNo: text(r.clientPolicyNo),
      coPayPercent: text(r.coPayPercent),
      payClaimDays: text(r.payClaimDays),
    }
    for (const [key] of yesNo) f[key] = text(r[key]).toUpperCase()
    setEditing(r)
    setForm(f)
    setLines([{ code: r.code, description: r.description ?? '' }, ...emptyLines().slice(1)])
    setCreated(null)
    setUpdated(null)
    save.reset()
    if (!remove.isPending) remove.reset()
  }

  const onSave = (e: FormEvent) => {
    e.preventDefault()
    if (save.isPending || remove.isPending) return
    setCreated(null)
    setUpdated(null)
    if (window.confirm(editing ? `Do you want to update plan ${editing.code}?` : 'Do you want to save the record?')) save.mutate()
  }
  const onSearch = () => {
    const f: Form = {}
    for (const k of ['healthCode', 'payorCode', 'groupCompany', 'productCategory', 'topUpStatus', 'coPayment', 'sof', 'specialGracePeriod', 'meal', 'nursing', 'tax', 'mri', 'disIndicator', 'payClaim'])
      if (form[k]) f[k] = form[k]
    if (isS && lines[0].code) f.planCode = lines[0].code
    if (!remove.isPending) remove.reset()
    if (JSON.stringify(f) === JSON.stringify(filter)) search.refetch()
    else setFilter(f)
  }

  const l = lookups.data
  const select = (key: string, options: Option[] | undefined, locked = false) => (
    <select value={form[key] ?? ''} onChange={set(key)} disabled={locked}>
      <option value="" />
      {options?.map((o) => (
        <option key={o.code} value={o.code}>
          {o.code} - {o.name}
        </option>
      ))}
    </select>
  )

  const columns: GridColumn<PlanRow>[] = [
    { key: 'healthCode', label: 'Health', align: 'center' },
    { key: 'code', label: 'Plan' },
    { key: 'description', label: 'Description', value: (r) => r.description ?? '', className: 'wrap' },
    { key: 'payorCode', label: 'Payor', value: (r) => r.payorCode ?? '' },
    { key: 'groupCompany', label: 'Group Company', value: (r) => r.groupCompany ?? '', className: 'wrap' },
    { key: 'productCategory', label: 'Prod. Cat.', value: (r) => r.productCategory ?? '', align: 'center' },
    { key: 'effectiveDate', label: 'Effective', value: (r) => r.effectiveDate?.slice(0, 10) ?? '' },
    {
      key: 'indicators',
      label: 'Ann / Prm / MCO',
      align: 'center',
      value: (r) => `${r.annualLimitInd ?? '-'} / ${r.premiumInd ?? '-'} / ${r.mcoInd ?? '-'}`,
    },
    { key: 'clientPlan', label: 'Client Plan', value: (r) => r.clientPlan ?? '' },
    { key: 'payClaim', label: 'Pay & Claim', value: (r) => (r.payClaim === 'Y' ? `Yes, ${r.payClaimDays} days` : r.payClaim === 'N' ? 'No' : 'Not set') },
    {
      key: 'actions',
      label: '',
      sortable: false,
      className: 'action-cell',
      render: (r) => (
        <>
          <Button variant="link" disabled={save.isPending || remove.isPending} onClick={() => onEdit(r)}>
            Edit
          </Button>
          <Button
            variant="link"
            disabled={remove.isPending || save.isPending}
            onClick={() => window.confirm(`Do you want to delete plan ${r.code}?`) && remove.mutate(r.index)}
          >
            Delete
          </Button>
        </>
      ),
    },
  ]

  return (
    <section className="registration">
      {lookups.isError && <p className="error">{errorMessage(lookups.error)}</p>}
      <form onSubmit={onSave}>
        <fieldset disabled={save.isPending}>
          <legend>{editing ? `Editing plan ${editing.code} (plan code, health type and payor can't be changed)` : 'Plan'}</legend>
          <Field label="Health Type *">{select('healthCode', l?.healthCodes, !!editing)}</Field>
          <Field label={isN ? 'Payor *' : 'Payor'}>{select('payorCode', l?.payors, !!editing)}</Field>
          <Field label="Group Company *">
            <input value={form.groupCompany ?? ''} maxLength={200} onChange={set('groupCompany')} />
          </Field>
          {isN && !editing && (
            <Field label="No of Plan *">
              <select value={form.numberOfPlans ?? ''} onChange={set('numberOfPlans')}>
                <option value="" />
                {Array.from({ length: l?.maxPlans ?? 6 }, (_, i) => (
                  <option key={i + 1}>{i + 1}</option>
                ))}
              </select>
            </Field>
          )}
          {yesNo.map(([key, label]) => (
            <Field key={key} label={label + (key === 'sof' || key === 'smPlan' ? '' : ' *')}>
              <select value={form[key] ?? ''} onChange={set(key)}>
                <option value="" />
                <option value="Y">Y - Yes</option>
                <option value="N">N - No</option>
              </select>
            </Field>
          ))}
          {form.specialGracePeriod === 'Y' && (
            <Field label="Special GPeriod Days *">
              <input type="number" min={0} max={999} value={form.specialGracePeriodDays ?? ''} onChange={set('specialGracePeriodDays')} />
            </Field>
          )}
          {form.payClaim === 'Y' && (
            <Field label="Pay & Claim: Days After Visit *">
              <input type="number" min={1} max={3650} value={form.payClaimDays ?? ''} onChange={set('payClaimDays')} />
            </Field>
          )}
          <Field label="Effective Date *">
            <input type="date" value={form.effectiveDate ?? ''} onChange={set('effectiveDate')} />
          </Field>
          <Field label="Product Category *">{select('productCategory', l?.productCategories)}</Field>
          <Field label="Policy Start Age *">
            <input type="number" min={0} max={99} value={form.startAge ?? ''} onChange={set('startAge')} />
          </Field>
          <Field label="Policy End Age *">
            <input type="number" min={0} max={999} value={form.endAge ?? ''} onChange={set('endAge')} />
          </Field>
          <Field label="Policy Category *">
            <select value={form.policyWording ?? ''} onChange={set('policyWording')}>
              <option value="" />
              {l?.policyWordings.map((w) => (
                <option key={w}>{w}</option>
              ))}
            </select>
          </Field>
          {!!clientPlans.data?.length && (
            <Field label="Client Plan">
              <select value={form.clientPlan ?? ''} onChange={set('clientPlan')}>
                <option value="" />
                {clientPlans.data.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </Field>
          )}
          <Field label="Client Policy No">
            <input value={form.clientPolicyNo ?? ''} onChange={set('clientPolicyNo')} />
          </Field>
          <Field label="Co-Pay %">
            <input type="number" min={0} max={100} value={form.coPayPercent ?? ''} onChange={set('coPayPercent')} />
          </Field>
        </fieldset>
        {(isN || isS) && (
          <fieldset disabled={save.isPending}>
            <legend>{editing ? 'Plan description' : isN ? 'Plan descriptions (codes are generated)' : 'Plan codes'}</legend>
            {lines.slice(0, count).map((line, i) => (
              <div key={i} className="covered">
                {isS && (
                  <input
                    aria-label={`Plan Code ${i + 1}`}
                    placeholder="Code"
                    maxLength={4}
                    disabled={!!editing}
                    value={line.code}
                    onChange={(e) => setLines((ls) => ls.map((x, j) => (j === i ? { ...x, code: e.target.value } : x)))}
                  />
                )}
                <input
                  aria-label={`Description ${i + 1}`}
                  placeholder="Description"
                  maxLength={200}
                  value={line.description}
                  onChange={(e) => setLines((ls) => ls.map((x, j) => (j === i ? { ...x, description: e.target.value } : x)))}
                />
              </div>
            ))}
          </fieldset>
        )}
        {save.isError && <p className="error">{errorMessage(save.error)}</p>}
        {created && (
          <p className="success">
            Record Saved... Plan code{created.length > 1 ? 's' : ''}: {created.map((c) => c.code).join(', ')}
          </p>
        )}
        {updated && <p className="success">{updated}</p>}
        <div className="actions">
          <Button variant="primary" type="submit" disabled={save.isPending || remove.isPending}>
            {editing ? 'Update' : 'Save'}
          </Button>
          <Button variant="ghost" onClick={onSearch}>
            Search
          </Button>
          <Button variant="link" disabled={save.isPending} onClick={clear}>
            {editing ? 'Cancel Edit' : 'Clear'}
          </Button>
        </div>
      </form>
      {search.isError && <p className="error">{errorMessage(search.error)}</p>}
      {remove.isError && <p className="error">{errorMessage(remove.error)}</p>}
      {search.data && (
        <ListPanel
          title="Plans"
          columns={columns}
          rows={search.data.rows}
          rowKey={(r) => String(r.index)}
          truncated={search.data.truncated}
          limit={search.data.limit}
          size={{ value: size, onChange: setSize }}
          exportAll={{ url: '/api/maintenance/plans', params: filter ?? undefined }}
          selectedKey={editing ? String(editing.index) : null}
        />
      )}
    </section>
  )
}
