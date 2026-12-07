// Maintenance > Entity > Hospital: the form's fields, and turning a hospital from the API into the form and back. The server repeats the checks.

export interface HospitalListItem {
  code: string
  name: string
  /** The name exactly as stored (the table's key): a few end in a line break. */
  key: string
  state: string | null
  town: string | null
  telNo: string | null
  status: string | null
  panel: string | null
  groupCode: string | null
}

/** A hospital as the API gives and takes it. */
export interface Hospital {
  code: string | null
  name: string | null
  /** The name exactly as stored: opens and saves this hospital. */
  key?: string | null
  accountCode?: string | null
  groupCode?: string | null
  address1?: string | null
  address2?: string | null
  address3?: string | null
  state?: string | null
  town?: string | null
  telNo?: string | null
  faxNo?: string | null
  faxNoDischarge?: string | null
  email?: string | null
  billingEmail?: string | null
  homepage?: string | null
  contact?: string | null
  doctorName?: string | null
  remark?: string | null
  payee?: string | null
  status?: string | null
  panel?: string | null
  discount?: string | null
  roomAndBoard?: number | null
  minDeposit?: number | null
  generalManager?: string | null
  generalManagerTelNo?: string | null
  administrator?: string | null
  administratorTelNo?: string | null
  admission?: string | null
  admissionTelNo?: string | null
  marketing?: string | null
  marketingTelNo?: string | null
  creditControl?: string | null
  creditControlTelNo?: string | null
  latitude?: string | null
  longitude?: string | null
  lastUpdateUser?: string | null
  lastUpdateDate?: string | null
}

export const STATUSES = [
  { value: 'P', label: 'Private' },
  { value: 'G', label: 'Government' },
  { value: 'O', label: 'Overseas' },
] as const

export const statusLabel = (s: string | null | undefined) => STATUSES.find((x) => x.value === (s ?? '').toUpperCase())?.label ?? (s ?? '')

export const YES_NO = [
  { value: 'Y', label: 'Yes' },
  { value: 'N', label: 'No' },
] as const

/** One text field of the form: its key, label, the longest text its column takes, and whether it spans the row. */
export interface TextSpec {
  key: TextKey
  label: string
  max: number
  wide?: boolean
}

type TextKey = Exclude<keyof Hospital, 'key' | 'roomAndBoard' | 'minDeposit' | 'lastUpdateUser' | 'lastUpdateDate'>

/** The form's sections and their text fields (code, name, group, status, panel and discount are laid out on their own). */
export const SECTIONS: { title: string; fields: TextSpec[] }[] = [
  {
    title: 'Address',
    fields: [
      { key: 'address1', label: 'Address 1', max: 400, wide: true },
      { key: 'address2', label: 'Address 2', max: 400, wide: true },
      { key: 'address3', label: 'Address 3', max: 400, wide: true },
      { key: 'town', label: 'Town', max: 100 },
    ],
  },
  {
    title: 'Contact',
    fields: [
      { key: 'telNo', label: 'Tel No', max: 24 },
      { key: 'faxNo', label: 'Fax No', max: 24 },
      { key: 'faxNoDischarge', label: 'Fax No (Discharge)', max: 24 },
      { key: 'email', label: 'Email', max: 200 },
      { key: 'billingEmail', label: 'Billing Email', max: 200 },
      { key: 'homepage', label: 'Homepage', max: 200 },
      { key: 'contact', label: 'Contact Person', max: 400 },
      { key: 'doctorName', label: 'Doctor', max: 400 },
    ],
  },
  {
    title: 'Hospital staff',
    fields: [
      { key: 'generalManager', label: 'General Manager', max: 100 },
      { key: 'generalManagerTelNo', label: 'General Manager Tel No', max: 24 },
      { key: 'administrator', label: 'Administrator', max: 100 },
      { key: 'administratorTelNo', label: 'Administrator Tel No', max: 24 },
      { key: 'admission', label: 'Admission', max: 100 },
      { key: 'admissionTelNo', label: 'Admission Tel No', max: 24 },
      { key: 'marketing', label: 'Marketing', max: 100 },
      { key: 'marketingTelNo', label: 'Marketing Tel No', max: 24 },
      { key: 'creditControl', label: 'Credit Control', max: 100 },
      { key: 'creditControlTelNo', label: 'Credit Control Tel No', max: 24 },
    ],
  },
  {
    title: 'Other',
    fields: [
      { key: 'latitude', label: 'Latitude', max: 100 },
      { key: 'longitude', label: 'Longitude', max: 100 },
      { key: 'remark', label: 'Remark', max: 400, wide: true },
    ],
  },
]

/** The form: every field as text (amounts too, as typed). */
export type HospitalForm = Record<TextKey, string> & { roomAndBoard: string; minDeposit: string }

const TEXT_KEYS: TextKey[] = [
  'code',
  'name',
  'accountCode',
  'groupCode',
  'state',
  'payee',
  'status',
  'panel',
  'discount',
  ...SECTIONS.flatMap((s) => s.fields.map((f) => f.key)),
]

/** A blank form for a new hospital: Private, on the panel list. */
export function emptyForm(): HospitalForm {
  const form = Object.fromEntries(TEXT_KEYS.map((k) => [k, ''])) as HospitalForm
  form.roomAndBoard = ''
  form.minDeposit = ''
  form.status = 'P'
  form.panel = 'Y'
  return form
}

/** A hospital from the API as the form shows it. */
export function toForm(h: Hospital): HospitalForm {
  const form = emptyForm()
  for (const k of TEXT_KEYS) form[k] = (h[k] ?? '').toString()
  form.roomAndBoard = h.roomAndBoard == null ? '' : String(h.roomAndBoard)
  form.minDeposit = h.minDeposit == null ? '' : String(h.minDeposit)
  return form
}

/** An amount as typed: blank is none, otherwise a number (commas allowed), or undefined when it is not one. */
export function amountOf(text: string): number | null | undefined {
  const t = text.replace(/,/g, '').trim()
  if (t === '') return null
  const n = Number(t)
  return Number.isFinite(n) ? n : undefined
}

/** The form's first problem (the checks the server also makes), or null. */
export function formProblem(form: HospitalForm): string | null {
  if (!form.code.trim()) return 'Please Enter Hospital Code!'
  if (!/^[A-Za-z0-9_-]+$/.test(form.code.trim())) return 'Hospital Code can have only letters, digits, - and _.'
  if (form.code.trim().length > 10) return 'Hospital Code can have at most 10 characters.'
  if (!form.name.trim()) return 'Please Enter Hospital Name!'
  if (form.name.trim().length > 200) return 'Hospital Name can have at most 200 characters.'
  for (const f of SECTIONS.flatMap((s) => s.fields)) if (form[f.key].trim().length > f.max) return `${f.label} can have at most ${f.max} characters.`
  for (const [key, label] of [
    ['roomAndBoard', 'Room and Board'],
    ['minDeposit', 'Minimum Deposit'],
  ] as const) {
    const n = amountOf(form[key])
    if (n === undefined) return `${label} must be a number.`
    if (n !== null && n < 0) return `${label} cannot be negative.`
  }
  return null
}

/** The body of a save. */
export function toRequest(form: HospitalForm): Hospital {
  const body: Hospital = { code: null, name: null }
  for (const k of TEXT_KEYS) body[k] = form[k].trim() === '' ? null : form[k].trim()
  body.roomAndBoard = amountOf(form.roomAndBoard) ?? null
  body.minDeposit = amountOf(form.minDeposit) ?? null
  return body
}
