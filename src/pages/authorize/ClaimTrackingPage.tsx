// Authorize Claims > Claim Tracking > Claim Report 1 to 4 (legacy FrmClaimRpt .. FrmClaimRpt4, and FrmClaimRptNep .. Nep4, the same forms pointed at the Jupiter server): choose a report type and selection,
// narrow it with the Selection Criteria (each list has the boxes the desktop applied to it) and Search; the list can be stopped, shown full width (View, Back) and written to a file.

import { useEffect, useRef, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { useQuery } from '@tanstack/react-query'
import { CheckField, ComboField, DateField, NumberField, SelectField, TextField } from '../../components/Field'
import type { Option } from '../../components/Field'
import { DataGrid } from '../../components/DataGrid'
import type { GridColumn } from '../../components/DataGrid'
import { ActionBar, PageShell, Stat } from '../../components/Screen'
import { CriteriaFrame, WithEmpty } from '../../components/CriteriaFrame'
import { Button } from '../../components/Button'
import { api, errorMessage } from '../../api/client'
import { downloadCsvRows } from '../../lib/exportCsv'
import { notify } from '../../lib/notifyStore'
import { useCloseScreen } from '../../components/screenTab'
import { codeOptions, figure, fileRows, payorOptions } from './dcuReportRules'
import type { ReportResult } from './dcuReportRules'
import {
  blankKey,
  defaultValues,
  fieldOf,
  hasSelections,
  memberTypeOptions,
  requestOf,
  selectionOf,
  supplementaryTypeOptions,
  typesOf,
} from './claimTrackingRules'
import type { ClaimReportForm, Lookups, OptionSource, Values } from './claimTrackingRules'

const base = '/api/authorize/claim-tracking'

interface Line {
  key: number
  cells: string[]
}

export function ClaimTrackingPage({ form }: { form: ClaimReportForm }) {
  const closeScreen = useCloseScreen()
  const lookups = useQuery({
    queryKey: ['claim-tracking', form, 'lookups'],
    queryFn: async () => (await api.get<Lookups>(`${base}/${form}/lookups`)).data,
    staleTime: 10 * 60 * 1000,
  })
  const [result, setResult] = useState<ReportResult | null>(null)
  const [busy, setBusy] = useState(false)
  const [listOnly, setListOnly] = useState(false)
  const controller = useRef<AbortController | null>(null)
  const { register, handleSubmit, reset, control, setValue } = useForm<Values>({ defaultValues: defaultValues() })
  const [mode, reportType, selection, payor, healthType, loadGroups] = useWatch({
    control,
    name: ['mode', 'reportType', 'selection', 'payor', 'healthType', 'loadGroups'],
  }) as [string, string, string, string, string, boolean]
  const modes = lookups.data?.modes ?? []
  const types = typesOf(lookups.data?.reportTypes ?? [], modes.length > 0 ? mode : '')
  const type = types.find((t) => t.index === Number(reportType))
  const chosen = selectionOf(types, reportType, selection)
  const payorCode = String(payor ?? '')
    .split(' - ')[0]
    .trim()
  const groups = useQuery({
    queryKey: ['claim-tracking', 'groups', payorCode],
    queryFn: async () => (await api.get<string[]>(`${base}/group-companies`, { params: { payor: payorCode } })).data,
    enabled: Boolean(loadGroups) && payorCode.length > 0,
    staleTime: 10 * 60 * 1000,
  })
  const title = lookups.data?.title ?? `Claim Report ${form}`

  useEffect(() => () => controller.current?.abort(), [])

  /** The options of a box: fixed, or from the lists of the form. */
  function optionsOf(source: OptionSource | undefined): Option[] {
    if (!source) return []
    if (Array.isArray(source)) return source
    const data = lookups.data
    switch (source) {
      case 'insTypes':
        return codeOptions(data?.insTypes ?? [])
      case 'policyStatuses':
        return codeOptions(data?.policyStatuses ?? [])
      case 'payors':
        return payorOptions(data?.payors ?? [], String(healthType ?? ''))
      case 'hospitals':
        return (data?.hospitals ?? []).map((h) => ({ value: h, label: h }))
      case 'hospitalGroups':
        return (data?.hospitalGroups ?? []).map((h) => ({ value: h, label: h }))
      case 'groupCompanies':
        return (groups.data ?? []).map((g) => ({ value: g, label: g }))
      case 'states':
        return (data?.states ?? []).map((h) => ({ value: h, label: h }))
      case 'productCategories':
        return codeOptions(data?.productCategories ?? [])
    }
  }

  /** OptClaim / OptCase: the mode's first report type. */
  function changeMode(next: string) {
    const first = typesOf(lookups.data?.reportTypes ?? [], next)[0]
    setValue('reportType', String(first?.index ?? 0))
    setValue('selection', String(first?.selections[0]?.index ?? 0))
    setResult(null)
  }

  /** CboReportType_Click: the type's first selection, and an empty list. */
  function changeType(index: number) {
    setValue('selection', String(types.find((t) => t.index === index)?.selections[0]?.index ?? 0))
    setResult(null)
  }

  /** cmdSearch_Click: one request for the whole list; Stop abandons it. */
  async function searchFor(values: Values) {
    if (!chosen) return notify('Please select a Report Type.', 'error')
    let request
    try {
      request = requestOf(values, chosen.criteria, modes.length > 0 ? String(values.mode || modes[0]) : undefined)
    } catch (e) {
      return notify((e as Error).message, 'error')
    }
    controller.current?.abort()
    const abort = new AbortController()
    controller.current = abort
    setBusy(true)
    setResult(null)
    try {
      const { data } = await api.post<ReportResult>(`${base}/${form}/run`, request, { signal: abort.signal })
      setResult(data)
      if (data.truncated) notify('Only the first 5,000 rows are shown. Narrow the search to see the rest.', 'info')
    } catch (e) {
      if (!abort.signal.aborted) notify(errorMessage(e), 'error')
    } finally {
      if (controller.current === abort) setBusy(false)
    }
  }

  /** cmdStop_Click. */
  function stop() {
    controller.current?.abort()
    setBusy(false)
  }

  /** cmdPrint_Click: the list as a CSV file (the desktop exported it to Excel). */
  function print() {
    if (!result || result.rows.length === 0) return notify('Report cannot be printed without any record.', 'info')
    downloadCsvRows(`${result.title.replace(/[^A-Za-z0-9]+/g, '-').toLowerCase()}.csv`, fileRows(result))
  }

  /** cmdClear_Click. */
  function clear() {
    reset(defaultValues())
    setResult(null)
    setListOnly(false)
  }

  /** The boxes of one field of the panel. */
  function renderField(id: string): ReactNode {
    const def = fieldOf(form, id)
    if (!def) return null
    const boxes: ReactNode[] = []
    switch (def.kind) {
      case 'select':
        boxes.push(<SelectField key={id} label={def.label} blank={!def.required} options={optionsOf(def.options)} {...register(id)} />)
        break
      case 'pending':
        boxes.push(<SelectField key={id} label={def.label} options={optionsOf(def.options)} {...register('casePending')} />)
        break
      case 'combo':
        boxes.push(<ComboField key={id} label={def.label} options={optionsOf(def.options)} {...register(id)} />)
        if (id === 'groupCompany') boxes.push(<CheckField key="loadGroups" label="List the payor's group companies" {...register('loadGroups')} />)
        break
      case 'text':
        boxes.push(<TextField key={id} label={def.label} maxLength={100} {...register(id)} />)
        break
      case 'memberType':
        boxes.push(<SelectField key="memberType" label="Mem Type" blank={false} options={memberTypeOptions} {...register('memberType')} />)
        boxes.push(
          <SelectField key="supplementaryType" label="Supp. Type" blank={false} options={supplementaryTypeOptions} {...register('supplementaryType')} />,
        )
        break
      case 'textRange':
        boxes.push(<TextField key={`${id}From`} label={`${def.label} from`} maxLength={100} {...register(`${id}From`)} />)
        boxes.push(<TextField key={`${id}To`} label={`${def.label} to`} maxLength={100} {...register(`${id}To`)} />)
        break
      case 'dayRange':
        boxes.push(<NumberField key={`${id}From`} label={`${def.label} from`} {...register(`${id}From`)} />)
        boxes.push(<NumberField key={`${id}To`} label={`${def.label} to`} {...register(`${id}To`)} />)
        break
      case 'amountRange':
        boxes.push(<TextField key={`${id}From`} label={`${def.label} from`} inputMode="decimal" maxLength={20} {...register(`${id}From`)} />)
        boxes.push(<TextField key={`${id}To`} label={`${def.label} to`} inputMode="decimal" maxLength={20} {...register(`${id}To`)} />)
        break
      case 'year':
        boxes.push(<NumberField key={id} label={def.label} maxLength={4} {...register(id)} />)
        break
      case 'dateRange':
        boxes.push(<DateField key={`${id}From`} control={control} name={`${id}From`} label={`${def.label} from`} />)
        boxes.push(<DateField key={`${id}To`} control={control} name={`${id}To`} label={`${def.label} to`} />)
        break
    }
    if (def.blank) {
      // The tick sits beside the field's box (the last one: "to" of a range; the group company box, not its "list" tick).
      const at = id === 'groupCompany' ? 0 : boxes.length - 1
      boxes[at] = (
        <WithEmpty key={blankKey(id)} label={def.label} tick={register(blankKey(id))}>
          {boxes[at]}
        </WithEmpty>
      )
    }
    return boxes
  }

  const columns: GridColumn<Line>[] = (result?.columns ?? []).map((c, i) => ({
    key: `c${i}`,
    label: c.header,
    value: (r) => r.cells[i],
    align: c.right ? 'right' : undefined,
    sortBy: (r) => (c.right && !Number.isNaN(figure(r.cells[i])) ? figure(r.cells[i]) : r.cells[i]),
  }))
  const rows: Line[] = (result?.rows ?? []).map((cells, key) => ({ key, cells }))

  return (
    <PageShell title={title} subtitle="Claim Tracking: claim and case lists by report type and selection.">
      <form onSubmit={(e: FormEvent) => void handleSubmit(searchFor)(e)} noValidate className="screen-form">
        {!listOnly && (
          <>
            <fieldset>
              <legend>Report Type</legend>
              {modes.length > 0 && (
                <SelectField
                  label="List"
                  blank={false}
                  options={modes.map((m) => ({ value: m, label: m === 'case' ? 'Case' : 'Claim' }))}
                  {...register('mode', { onChange: (e: { target: { value: string } }) => changeMode(e.target.value) })}
                />
              )}
              <SelectField
                label="Report Type"
                blank={false}
                options={types.map((t) => ({ value: String(t.index), label: t.name }))}
                {...register('reportType', { onChange: (e: { target: { value: string } }) => changeType(Number(e.target.value)) })}
              />
              {hasSelections(type) && (
                <SelectField
                  label="Report Selection"
                  blank={false}
                  options={(type?.selections ?? []).map((s) => ({ value: String(s.index), label: s.name }))}
                  {...register('selection', { onChange: () => setResult(null) })}
                />
              )}
            </fieldset>

            {lookups.isError && <p role="alert">{errorMessage(lookups.error)}</p>}
            <CriteriaFrame>{(chosen?.criteria ?? []).map((id) => renderField(id))}</CriteriaFrame>
          </>
        )}

        <ActionBar label={`${title} actions`}>
          <Button variant="primary" type="submit" busy={busy} busyLabel="Searching…" disabled={!chosen}>
            Search
          </Button>
          <Button variant="ghost" onClick={stop} disabled={!busy}>
            Stop
          </Button>
          {listOnly ? (
            <Button variant="ghost" onClick={() => setListOnly(false)}>
              Back
            </Button>
          ) : (
            <Button variant="ghost" onClick={() => setListOnly(true)}>
              View
            </Button>
          )}
          <Button variant="ghost" onClick={print} disabled={busy}>
            Print to File
          </Button>
          <Button variant="link" onClick={clear}>
            Clear
          </Button>
          <span className="spacer" />
          <Stat label="Record(s)" value={rows.length} />
          <Button variant="link" onClick={closeScreen}>
            Close
          </Button>
        </ActionBar>

        <DataGrid
          caption={result?.title ?? title}
          columns={columns}
          rows={rows}
          rowKey={(r) => String(r.key)}
          tall
          empty="No report. Choose a report and press Search."
        />
      </form>
    </PageShell>
  )
}
