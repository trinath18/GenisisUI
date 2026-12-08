// One tab of Maintenance > Entity (legacy frmMaintenanceGeneral) described by the API: search, the list (sortable, exportable), open a record to change
// or delete it, or add one. The desktop's messages: "Do you want to save the record?", "Record Saved..." / "Record Updated...",
// "Do you want to delete the record?", "Record Deleted...".

import { useState } from 'react'
import type { FormEvent } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { api, errorMessage } from '../../../../api/client'
import { Button } from '../../../../components/Button'
import { DateInput } from '../../../../components/DateInput'
import { Field, ReadField, SelectField, TextField } from '../../../../components/Field'
import { ListPanel } from '../../../../components/ListPanel'
import type { GridColumn } from '../../../../components/DataGrid'
import { ask, notify } from '../../../../lib/notifyStore'
import { editable, emptyForm, formProblem, keyOf, optionsOf, sectionsOf, toForm, toRequest } from './entityTableRules'
import type { EntityField, EntityForm, EntityRecord, EntityTable, Lookups } from './entityTableRules'

const BASE = '/api/maintenance/entity/tables'

export function EntityTableTab({ table, lookups }: { table: EntityTable; lookups: Lookups | undefined }) {
  const queryClient = useQueryClient()
  const [criteria, setCriteria] = useState<Record<string, string>>({})
  const [filter, setFilter] = useState<{ criteria: Record<string, string>; n: number } | null>(null)
  const [editing, setEditing] = useState<{ key: Record<string, string> | null; form: EntityForm; saved?: EntityRecord } | null>(null)
  const [busy, setBusy] = useState(false)

  const search = useQuery({
    queryKey: ['entity-table', table.name, filter],
    enabled: filter !== null,
    queryFn: async () =>
      (
        await api.get<{ rows: EntityRecord[]; truncated: boolean; limit: number }>(`${BASE}/${table.name}`, {
          params: Object.fromEntries(Object.entries(filter!.criteria).filter(([, v]) => v.trim() !== '')),
        })
      ).data,
  })

  const columns: GridColumn<EntityRecord>[] = table.columns.map((c) => ({ key: c.key, label: c.label, value: (r) => r[c.key] ?? '' }))
  const rowKey = (r: EntityRecord) => Object.values(keyOf(table, r)).join('|')

  async function open(row: EntityRecord) {
    setBusy(true)
    try {
      const { data } = await api.get<EntityRecord>(`${BASE}/${table.name}/detail`, { params: keyOf(table, row) })
      setEditing({ key: keyOf(table, data), form: toForm(table, data), saved: data })
    } catch (e) {
      notify(errorMessage(e), 'error')
    } finally {
      setBusy(false)
    }
  }

  const refresh = () => void queryClient.invalidateQueries({ queryKey: ['entity-table', table.name] })

  async function save(e: FormEvent) {
    e.preventDefault()
    if (!editing) return
    const problem = formProblem(table, editing.form, editing.key === null)
    if (problem) return notify(problem, 'error')
    if (!(await ask('Do you want to save the record?'))) return
    setBusy(true)
    try {
      const body = toRequest(table, editing.form)
      const { data } =
        editing.key === null
          ? await api.post<{ record: EntityRecord; message: string }>(`${BASE}/${table.name}`, body)
          : await api.put<{ record: EntityRecord; message: string }>(`${BASE}/${table.name}`, body, { params: editing.key })
      setEditing({ key: keyOf(table, data.record), form: toForm(table, data.record), saved: data.record })
      notify(data.message, 'success')
      if (filter === null) setFilter({ criteria: {}, n: Date.now() })
      refresh()
      void queryClient.invalidateQueries({ queryKey: ['entity-table-lookups'] })
    } catch (err) {
      notify(errorMessage(err), 'error')
    } finally {
      setBusy(false)
    }
  }

  async function remove() {
    if (!editing?.key) return
    if (!(await ask('Do you want to delete the record?'))) return
    setBusy(true)
    try {
      const { data } = await api.delete<{ message: string }>(`${BASE}/${table.name}`, { params: editing.key })
      notify(data.message, 'success')
      setEditing(null)
      refresh()
      void queryClient.invalidateQueries({ queryKey: ['entity-table-lookups'] })
    } catch (err) {
      notify(errorMessage(err), 'error')
    } finally {
      setBusy(false)
    }
  }

  const set = (key: string, value: string) => setEditing((ed) => (ed ? { ...ed, form: { ...ed.form, [key]: value } } : ed))
  const isNew = editing?.key === null

  function input(f: EntityField) {
    const form = editing!.form
    const value = form[f.key] ?? ''
    if (!editable(f, isNew)) {
      const shown = f.choices || f.lookup ? (optionsOf(f, lookups).find((o) => o.value === value)?.label ?? value) : value
      return (
        <ReadField
          key={f.key}
          label={f.label}
          value={shown || (f.generated && isNew ? '(given on save)' : '')}
          hint={f.generated ? 'Given by the system.' : 'Fixed once saved.'}
        />
      )
    }
    const required = f.required !== null
    if (f.choices || f.lookup) {
      const options = optionsOf(f, lookups)
      if (value && !options.some((o) => o.value === value)) options.push({ value, label: value })
      return <SelectField key={f.key} label={f.label} required={required} options={options} value={value} onChange={(e) => set(f.key, e.target.value)} />
    }
    if (f.kind === 'Date')
      return (
        <Field key={f.key} label={f.label} required={required}>
          <DateInput value={value} ariaLabel={f.label} onChange={(v) => set(f.key, v)} />
        </Field>
      )
    return (
      <TextField
        key={f.key}
        label={f.label}
        required={required}
        value={value}
        maxLength={f.kind === 'Money' || f.kind === 'Integer' ? 20 : f.max}
        inputMode={f.kind === 'Money' ? 'decimal' : f.kind === 'Integer' ? 'numeric' : undefined}
        wide={f.max > 60}
        onChange={(e) => set(f.key, f.kind === 'Text' ? e.target.value.toUpperCase() : e.target.value)}
      />
    )
  }

  return (
    <div className="registration">
      {table.note && <p className="muted">{table.note}</p>}
      {!editing && (
        <form
          className="screen-form"
          noValidate
          onSubmit={(e) => {
            e.preventDefault()
            setFilter({ criteria: { ...criteria }, n: Date.now() })
          }}
        >
          <fieldset>
            <legend>Search {table.title}</legend>
            {table.search.map((s) =>
              s.choices || s.lookup ? (
                <SelectField
                  key={s.key}
                  label={s.label}
                  options={optionsOf(s, lookups)}
                  value={criteria[s.key] ?? ''}
                  onChange={(e) => setCriteria({ ...criteria, [s.key]: e.target.value })}
                />
              ) : (
                <TextField
                  key={s.key}
                  label={s.label}
                  value={criteria[s.key] ?? ''}
                  placeholder={s.exact ? 'The exact code; blank for all' : 'Part of it; blank for all'}
                  onChange={(e) => setCriteria({ ...criteria, [s.key]: e.target.value.toUpperCase() })}
                />
              ),
            )}
            <div className="actions" style={{ alignItems: 'end' }}>
              <Button variant="primary" type="submit">
                Search
              </Button>
              <Button variant="ghost" onClick={() => setEditing({ key: null, form: emptyForm(table) })}>
                Add
              </Button>
              <Button
                variant="ghost"
                onClick={() => {
                  setCriteria({})
                  setFilter(null)
                }}
              >
                Clear
              </Button>
            </div>
          </fieldset>
        </form>
      )}

      {!editing && search.isError && <p className="error">{errorMessage(search.error)}</p>}
      {!editing && search.data && (
        <ListPanel
          title={table.title}
          columns={columns}
          rows={search.data.rows}
          rowKey={rowKey}
          truncated={search.data.truncated}
          limit={search.data.limit}
          onSelect={(r) => void open(r)}
          empty="Record not found"
        />
      )}
      {!editing && search.data && search.data.rows.length > 0 && <p className="muted">Click a record to open it.</p>}

      {editing && (
        <form className="screen-form" noValidate onSubmit={(e) => void save(e)}>
          {sectionsOf(table).map((section) => (
            <fieldset key={section.title}>
              <legend>{section.title === 'Details' ? (isNew ? `New ${table.title}` : table.title) : section.title}</legend>
              {section.fields.map(input)}
            </fieldset>
          ))}
          {editing.saved?.lastUpdateDate && (
            <p className="muted">
              Last updated by {editing.saved.lastUpdateUser ?? '?'} on {editing.saved.lastUpdateDate}.
            </p>
          )}
          <div className="actions">
            <Button variant="primary" type="submit" busy={busy} busyLabel="Saving…">
              Save
            </Button>
            {!isNew && table.canDelete && (
              <Button variant="ghost" onClick={() => void remove()} disabled={busy}>
                Delete
              </Button>
            )}
            <Button variant="ghost" onClick={() => setEditing(null)} disabled={busy}>
              {isNew ? 'Cancel' : 'Back to list'}
            </Button>
          </div>
        </form>
      )}
    </div>
  )
}
