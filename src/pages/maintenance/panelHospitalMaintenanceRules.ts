// Maintenance > Panel Hospital Maintenance (legacy FrmMaintenancePanelHos): the hospitals of a hospital panel code. Search / Edit list the panel's hospitals ticked (untick one to take it out), Add lists the
// hospitals that are not in the panel (tick one to put it in), Update saves. The server repeats the checks.

/** Edit: the panel's hospitals; Add: the ones not in it; Upload: the changes an uploaded sheet asks for. */
export type Mode = 'edit' | 'add' | 'upload'

export interface PanelCode {
  code: string
  description: string | null
}

export interface Hospital {
  code: string
  name: string | null
  tel: string | null
  fax: string | null
  add1?: string | null
  add2?: string | null
  add3?: string | null
  state?: string | null
  town?: string | null
  /** Upload only: what the sheet asks for this hospital. */
  change?: 'Add' | 'Remove'
}

export interface UpdateRequest {
  code: string
  add: string[]
  remove: string[]
}

export const codeMessage = 'Please Select Payor Code!'

/** The panel code a search, Add or Update needs: null when none is chosen. */
export const codeProblem = (code: string) => (code.trim() === '' ? codeMessage : null)

export const rowKey = (row: Hospital) => row.code

/** Edit lists the panel's hospitals with their addresses; Add lists the hospitals that can be added with their phone and fax; Upload lists the changes. */
export const columnsFor = (mode: Mode): { key: string; label: string; value: (h: Hospital) => string }[] =>
  mode === 'upload'
    ? [
        { key: 'change', label: 'Change', value: (h) => (h.change === 'Add' ? 'Add to panel' : 'Remove from panel') },
        { key: 'code', label: 'Hos Code', value: (h) => h.code },
        { key: 'name', label: 'Hospital Name', value: (h) => h.name ?? '' },
        { key: 'tel', label: 'Tel No', value: (h) => h.tel ?? '' },
        { key: 'fax', label: 'Fax No', value: (h) => h.fax ?? '' },
      ]
    : mode === 'edit'
    ? [
        { key: 'code', label: 'Hos Code', value: (h) => h.code },
        { key: 'name', label: 'Hospital Name', value: (h) => h.name ?? '' },
        { key: 'tel', label: 'Tel No', value: (h) => h.tel ?? '' },
        { key: 'fax', label: 'Fax No', value: (h) => h.fax ?? '' },
        { key: 'add1', label: 'Address 1', value: (h) => h.add1 ?? '' },
        { key: 'add2', label: 'Address 2', value: (h) => h.add2 ?? '' },
        { key: 'add3', label: 'Address 3', value: (h) => h.add3 ?? '' },
        { key: 'state', label: 'State', value: (h) => h.state ?? '' },
        { key: 'town', label: 'Town', value: (h) => h.town ?? '' },
      ]
    : [
        { key: 'code', label: 'Hos Code', value: (h) => h.code },
        { key: 'name', label: 'Hospital Name', value: (h) => h.name ?? '' },
        { key: 'tel', label: 'Tel No', value: (h) => h.tel ?? '' },
        { key: 'fax', label: 'Fax No', value: (h) => h.fax ?? '' },
      ]

/** What Update sends: in Add the ticked hospitals are added; in Edit the unticked ones are removed; in Upload the ticked changes are made. */
export function updateRequest(mode: Mode, code: string, rows: Hospital[], checked: ReadonlySet<string>): UpdateRequest {
  const ticked = rows.filter((r) => checked.has(rowKey(r))).map(rowKey)
  const unticked = rows.filter((r) => !checked.has(rowKey(r))).map(rowKey)
  if (mode === 'upload') {
    const tickedAs = (change: Hospital['change']) => rows.filter((r) => r.change === change && checked.has(rowKey(r))).map(rowKey)
    return { code: code.trim(), add: tickedAs('Add'), remove: tickedAs('Remove') }
  }
  return { code: code.trim(), add: mode === 'add' ? ticked : [], remove: mode === 'edit' ? unticked : [] }
}

/** How many hospitals Update changes (the confirmation does not say; the desktop confirmed even when nothing changed). */
export const changeCount = (request: UpdateRequest) => request.add.length + request.remove.length

/** The Edit list as it is first shown: every hospital ticked ("Panel"). */
export const allTicked = (rows: Hospital[]): ReadonlySet<string> => new Set(rows.map(rowKey))

// ---- Download all hospitals / upload the panel from the sheet ----

/** The sheet's column that says whether a hospital is in the payor's panel. */
export const IN_PANEL = 'In Panel (Y/N)'

/** Every hospital, the payor's panel ones first marked Y, then the rest marked N, each part by hospital code. */
export function allHospitals(panel: Hospital[], available: Hospital[]): (Hospital & { inPanel: boolean })[] {
  const byCode = (a: Hospital, b: Hospital) => a.code.localeCompare(b.code)
  return [...[...panel].sort(byCode).map((h) => ({ ...h, inPanel: true })), ...[...available].sort(byCode).map((h) => ({ ...h, inPanel: false }))]
}

/** The download's columns: the hospital, then In Panel (Y/N) to change and upload again. */
export const templateColumns: { label: string; value: (h: Hospital & { inPanel: boolean }) => string }[] = [
  { label: 'Hos Code', value: (h) => h.code },
  { label: 'Hospital Name', value: (h) => h.name ?? '' },
  { label: 'Tel No', value: (h) => h.tel ?? '' },
  { label: 'Fax No', value: (h) => h.fax ?? '' },
  { label: IN_PANEL, value: (h) => (h.inPanel ? 'Y' : 'N') },
]

export interface UploadPlan {
  /** The changes, Add first, each by hospital code. */
  rows: Hospital[]
  /** Hospital codes on the sheet that are not hospitals in the system. */
  unknown: string[]
  /** Rows whose In Panel is neither Y nor N (blank counts as N). */
  unclear: { code: string; value: string }[]
  /** How many hospitals the sheet named. */
  read: number
}

const norm = (s: string | undefined) => (s ?? '').trim().toUpperCase()
const YES = new Set(['Y', 'YES', '1', 'TRUE', 'X'])
const NO = new Set(['N', 'NO', '0', 'FALSE', ''])

/**
 * The changes an uploaded sheet asks for: a hospital marked Y that is not in the panel is added, one marked N (or blank) that is in it
 * is removed. Hospitals the sheet leaves out stay as they are. The header row is found by its "Hos Code" and "In Panel" headings.
 */
export function uploadPlan(sheet: string[][], panel: Hospital[], available: Hospital[]): UploadPlan | string {
  const headerAt = sheet.findIndex((r) => r.some((c) => norm(c) === 'HOS CODE') && r.some((c) => norm(c).startsWith('IN PANEL')))
  if (headerAt < 0) return `The sheet needs a "Hos Code" column and an "${IN_PANEL}" column. Use Download All Hospitals to get the file to fill in.`
  const header = sheet[headerAt].map(norm)
  const codeCol = header.indexOf('HOS CODE')
  const panelCol = header.findIndex((c) => c.startsWith('IN PANEL'))

  const inPanel = new Map(panel.map((h) => [norm(h.code), h]))
  const notInPanel = new Map(available.map((h) => [norm(h.code), h]))
  const wanted = new Map<string, boolean>()
  const unknown: string[] = []
  const unclear: { code: string; value: string }[] = []
  for (const row of sheet.slice(headerAt + 1)) {
    const code = norm(row[codeCol])
    if (!code) continue
    const value = norm(row[panelCol])
    if (!inPanel.has(code) && !notInPanel.has(code)) {
      if (!unknown.includes(code)) unknown.push(code)
      continue
    }
    if (YES.has(value)) wanted.set(code, true)
    else if (NO.has(value)) wanted.set(code, false)
    else unclear.push({ code, value: (row[panelCol] ?? '').trim() })
  }

  const byCode = (a: Hospital, b: Hospital) => a.code.localeCompare(b.code)
  const adds = [...wanted].filter(([c, y]) => y && notInPanel.has(c)).map(([c]) => ({ ...notInPanel.get(c)!, change: 'Add' as const }))
  const removes = [...wanted].filter(([c, y]) => !y && inPanel.has(c)).map(([c]) => ({ ...inPanel.get(c)!, change: 'Remove' as const }))
  return { rows: [...adds.sort(byCode), ...removes.sort(byCode)], unknown, unclear, read: wanted.size + unclear.length }
}

/** What the upload found, for the notice: the changes and anything left out. */
export function uploadSummary(plan: UploadPlan): string {
  const adds = plan.rows.filter((r) => r.change === 'Add').length
  const removes = plan.rows.length - adds
  const parts = [
    plan.rows.length === 0
      ? `The sheet (${plan.read} hospital(s)) matches the panel; nothing to change.`
      : `From the sheet: ${adds} hospital(s) to add and ${removes} to remove. Untick any you do not want, then press Update.`,
  ]
  if (plan.unknown.length > 0) parts.push(`Not hospitals in the system, left out: ${plan.unknown.slice(0, 10).join(', ')}${plan.unknown.length > 10 ? ', …' : ''}.`)
  if (plan.unclear.length > 0)
    parts.push(`${IN_PANEL} must be Y or N; left out: ${plan.unclear.slice(0, 10).map((u) => `${u.code} ("${u.value}")`).join(', ')}${plan.unclear.length > 10 ? ', …' : ''}.`)
  return parts.join(' ')
}
