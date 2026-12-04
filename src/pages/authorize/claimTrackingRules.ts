// Authorize Claims > Claim Tracking > Claim Report 1 to 4 (legacy FrmClaimRpt .. FrmClaimRpt4 and the Jupiter copies FrmClaimRptNep .. Nep4). The server knows each form's report types, selections and the
// fields of the Selection Criteria panel each list reads; this module knows how a field looks (its boxes, their options and the "is empty" tick), the request Search sends and the file Print to File writes.

import type { Option } from '../../components/Field'
import { isoDmy } from '../case/caseShared'
import {
  cashTypeOptions,
  caseStatusOptions,
  dataStatusOptions,
  healthTypeOptions,
  memberTypeOptions,
  stayTypeOptions,
  supplementaryTypeOptions,
} from './dcuReportRules'
import type { CodeName, PayorInfo } from './dcuReportRules'

export type ClaimReportForm = 1 | 2 | 3 | 4

export interface Selection {
  index: number
  name: string
  criteria: string[]
}

export interface ReportType {
  index: number
  name: string
  selections: Selection[]
  /** The mode the type belongs to (Claim Report 1). */
  mode?: string | null
}

export interface Lookups {
  form: number
  title: string
  /** Claim Report 1 lists claims or cases. */
  modes?: string[] | null
  reportTypes: ReportType[]
  insTypes: CodeName[]
  payors: PayorInfo[]
  policyStatuses: CodeName[]
  hospitals: string[]
  hospitalGroups: string[]
  states?: string[]
  productCategories?: CodeName[]
}

/** Where a field's options come from: a fixed list, or one of the lists the server sends. */
export type OptionSource =
  Option[] | 'insTypes' | 'policyStatuses' | 'payors' | 'hospitals' | 'hospitalGroups' | 'groupCompanies' | 'states' | 'productCategories'

export type FieldKind = 'select' | 'combo' | 'text' | 'textRange' | 'dateRange' | 'dayRange' | 'amountRange' | 'year' | 'memberType' | 'pending'

export interface FieldDef {
  label: string
  kind: FieldKind
  options?: OptionSource
  /** The field has an "is empty" tick. */
  blank?: boolean
  /** A select without an empty choice (Case Status). */
  required?: boolean
}

const yesNo: Option[] = [
  { value: 'N', label: 'N - No' },
  { value: 'Y', label: 'Y - Yes' },
]

/** CboClaimability of Claim Report 4: the "All ..." groups and every code. */
export const claimabilityGroups: Option[] = [
  ['1A', 'All Accepted'],
  ['1N', 'All Not Decided'],
  ['1P', 'All Pay&Claim'],
  ['1R', 'All Repudiated'],
  ['AA', 'Accepted'],
  ['RR', 'Repudiated'],
  ['CC', 'Cancelled'],
  ['SA', 'Special Approval'],
  ['PP', 'Pay & Claim'],
  ['NN', 'Not Decided'],
  ['NA', 'Not Decided/Accepted'],
  ['NR', 'Not Decided/Repudiated'],
  ['PA', 'Pay&Claim/Accepted'],
  ['PR', 'Pay&Claim/Rejected'],
  ['AR', 'Accepted/Rejected'],
  ['RA', 'Rejected/Accepted'],
  ['BR', 'BTBG/Rejected'],
  ['AI', 'Accepted/Insurance'],
].map(([value, label]) => ({ value, label: `${value} - ${label}` }))

const codes = (list: string[][]): Option[] => list.map(([value, label]) => ({ value, label: `${value} - ${label}` }))

/** CboClmClaimability of Claim Report 1: the groups, and XR (rejected by the worksheet). */
const claimClaimability: Option[] = [...claimabilityGroups, { value: 'XR', label: 'XR - Worksheet Rejected' }]

const stayGroups = codes([
  ['0', 'IN-PATIENT'],
  ['1', 'OUT-PATIENT'],
  ['2', 'Follow Up'],
  ['3', 'Pre-Hosp'],
  ['4', 'In + Out Patient'],
  ['5', 'Fol. Up + Pre-Hosp'],
])

const claimabilityPlain: Option[] = [
  { value: 'A', label: 'A - Accepted' },
  { value: 'R', label: 'R - Rejected' },
]

/** The boxes of the panels, by the field id the server lists. */
export const fields: Record<string, FieldDef> = {
  healthType: { label: 'HLT Type', kind: 'select', options: healthTypeOptions, blank: true },
  payor: { label: 'Payor', kind: 'combo', options: 'payors', blank: true },
  groupCompany: { label: 'Grp Company', kind: 'combo', options: 'groupCompanies', blank: true },
  insType: { label: 'INS Type', kind: 'select', options: 'insTypes', blank: true },
  memberType: { label: 'Mem Type', kind: 'memberType', blank: true },
  policyStatus: { label: 'Policy Status', kind: 'select', options: 'policyStatuses', blank: true },
  dataStatus: { label: 'Data Status', kind: 'select', options: dataStatusOptions, blank: true },
  claimability: { label: 'Claimability', kind: 'select', options: claimabilityPlain, blank: true },
  caseStatus: { label: 'Case Status', kind: 'select', options: caseStatusOptions, blank: true, required: true },
  expired: { label: 'Expired', kind: 'select', options: yesNo, blank: true },
  pending: { label: 'Pending', kind: 'pending', options: yesNo, blank: true },
  casePending: { label: 'Cas Pending', kind: 'select', options: yesNo },
  claimPending: { label: 'Clm Pending', kind: 'select', options: yesNo },
  payTo: {
    label: 'Pay To',
    kind: 'select',
    options: [
      { value: 'H', label: 'H - Hospital' },
      { value: 'M', label: 'M - Member' },
    ],
    blank: true,
  },
  agentCode: { label: 'Agent Code', kind: 'text', blank: true },
  policyNo: { label: 'Policy No.', kind: 'text', blank: true },
  hospital: { label: 'Hospital', kind: 'combo', options: 'hospitals', blank: true },
  hospitalGroup: { label: 'Hosp. Grp', kind: 'combo', options: 'hospitalGroups', blank: true },
  doctor: { label: 'Doctor', kind: 'text', blank: true },
  patientName: { label: 'Patient Name', kind: 'text' },
  stayType: { label: 'Stay Type', kind: 'select', options: stayTypeOptions },
  cashType: { label: 'Cash Type', kind: 'select', options: cashTypeOptions },
  firstDiag: { label: 'Pre. Diag', kind: 'textRange', blank: true },
  finalDiag: { label: 'Final Diag', kind: 'textRange', blank: true },
  repCat: { label: 'Repud Cat', kind: 'textRange', blank: true },
  repCode: { label: 'Repud Code', kind: 'textRange', blank: true },
  claimNature: { label: 'Claim Nature', kind: 'textRange', blank: true },
  plan: { label: 'Plan Code', kind: 'textRange', blank: true },
  caseNo: { label: 'Case No', kind: 'textRange' },
  memberNo: { label: 'Member No', kind: 'textRange' },
  bordxNo: { label: 'Bordx No', kind: 'textRange', blank: true },
  doa: { label: 'DOA', kind: 'dateRange', blank: true },
  dod: { label: 'DOD', kind: 'dateRange', blank: true },
  dor: { label: 'DORC', kind: 'dateRange', blank: true },
  payorEff: { label: 'Eff Date', kind: 'dateRange', blank: true },
  payorExp: { label: 'Exp Date', kind: 'dateRange', blank: true },
  join: { label: 'Date Join', kind: 'dateRange', blank: true },
  dob: { label: 'DOB', kind: 'dateRange', blank: true },
  bordxDate: { label: 'Bordx Date', kind: 'dateRange', blank: true },
  dayInsured: { label: 'DOD - DOA (days)', kind: 'dayRange', blank: true },
  doaEff: { label: 'DOA - EffDate (days)', kind: 'dayRange', blank: true },
  dorDoa: { label: 'DOR - DOA (days)', kind: 'dayRange', blank: true },
  expDoa: { label: 'Exp - DOA (days)', kind: 'dayRange', blank: true },
  dpoDod: { label: 'DPO - DOD (days)', kind: 'dayRange', blank: true },
  bordxDod: { label: 'Bordx - DOD (days)', kind: 'dayRange', blank: true },
  invDor: { label: 'InvDOR - InvDate (days)', kind: 'dayRange', blank: true },
  invDod: { label: 'Inv Date - DOD (days)', kind: 'dayRange', blank: true },
  preDoa: { label: 'PreHosp - DOA (days)', kind: 'dayRange', blank: true },
  folDod: { label: 'FolUp - DOD (days)', kind: 'dayRange', blank: true },
  // Claim Report 1
  policyStatusGroup: {
    label: 'Policy Status',
    kind: 'select',
    options: codes([
      ['0', 'Active'],
      ['1', 'Cancel'],
      ['2', 'Delete'],
      ['3', 'Active & Cancel'],
      ['4', 'Active & Suspended'],
      ['5', 'Active, Suspended & Cancel'],
      ['6', 'Suspended'],
    ]),
    blank: true,
  },
  race: {
    label: 'Race',
    kind: 'select',
    options: codes([
      ['C', 'Chinese'],
      ['I', 'Indian'],
      ['M', 'Malay'],
      ['O', 'Others'],
    ]),
    blank: true,
  },
  sex: {
    label: 'Sex',
    kind: 'select',
    options: codes([
      ['M', 'Male'],
      ['F', 'Female'],
    ]),
    blank: true,
  },
  relation: {
    label: 'Relation',
    kind: 'select',
    options: codes([
      ['D', 'Daughter'],
      ['H', 'Husband'],
      ['S', 'Son'],
      ['W', 'Wife'],
    ]),
    blank: true,
  },
  state: { label: 'State', kind: 'combo', options: 'states', blank: true },
  renewal: {
    label: 'Renewal',
    kind: 'select',
    options: codes([
      ['N', 'New'],
      ['P', 'Partial'],
      ['R', 'Renew'],
      ['T', 'Timely'],
    ]),
    blank: true,
  },
  takeOver: {
    label: 'Take Over',
    kind: 'select',
    options: codes([
      ['N', 'No'],
      ['Y', 'Yes'],
      ['C', 'C'],
    ]),
    blank: true,
  },
  branch: { label: 'Branch', kind: 'text' },
  stayGroup: { label: 'Cas Stay Type', kind: 'select', options: stayGroups },
  clmStayGroup: { label: 'Clm Stay Type', kind: 'select', options: stayGroups },
  clmCashType: { label: 'Clm Cash Type', kind: 'select', options: cashTypeOptions },
  claimPendingCode: {
    label: 'Clm Pending',
    kind: 'select',
    options: codes([
      ['B', 'Bordxed'],
      ['C', 'Cancelled'],
      ['P', 'Pending'],
    ]),
  },
  clmClaimability: { label: 'Clm Claimability', kind: 'select', options: claimClaimability },
  proCat: { label: 'Product Cat.', kind: 'select', options: 'productCategories' },
  ageband: { label: 'Age Band', kind: 'textRange' },
  icNo: { label: 'IC No', kind: 'textRange', blank: true },
  mbmIc: { label: 'IC/BC/PP', kind: 'textRange' },
  policyRange: { label: 'Policy No', kind: 'textRange' },
  polYear: { label: 'Policy Year', kind: 'textRange', blank: true },
  version: { label: 'Version', kind: 'textRange' },
  dow: { label: 'Claim Open Date', kind: 'dateRange', blank: true },
  noOfDay: { label: 'No of Day', kind: 'dayRange' },
  actual: { label: 'Actual (RM)', kind: 'amountRange' },
  approved: { label: 'Approved (RM)', kind: 'amountRange' },
  doaYear: { label: 'DOA Year', kind: 'year' },
  dodYear: { label: 'DOD Year', kind: 'year' },
}

/** A field of a form, with the form's own options where they differ (Claim Report 4's claimability groups). */
export const fieldOf = (form: ClaimReportForm, id: string): FieldDef | undefined =>
  id === 'claimability' && (form === 4 || form === 1) ? { ...fields.claimability, options: claimabilityGroups } : fields[id]

/** The report types of a mode (Claim Report 1); a form without modes has them all. */
export const typesOf = (types: ReportType[], mode: string) => types.filter((t) => !t.mode || !mode || t.mode === mode)

const cap = (s: string) => s[0].toUpperCase() + s.slice(1)

/** The name of a field's "is empty" tick. */
export const blankKey = (id: string) => (id === 'pending' ? 'blankPending' : `blank${cap(id)}`)

/** The values (and request names) a field stands for. */
export function keysOf(id: string): string[] {
  const def = fields[id]
  if (!def) return []
  const own =
    def.kind === 'memberType'
      ? ['memberType', 'supplementaryType']
      : def.kind === 'pending'
        ? ['casePending']
        : def.kind === 'textRange' || def.kind === 'dateRange' || def.kind === 'dayRange' || def.kind === 'amountRange'
          ? [`${id}From`, `${id}To`]
          : [id]
  return def.blank ? [...own, blankKey(id)] : own
}

export type Values = Record<string, string | boolean>

/** Every box empty; Case Status 1 - Open & Close and Mem / Supp. Type Both, as the desktop opened. */
export function defaultValues(): Values {
  const values: Values = { mode: 'claim', reportType: '0', selection: '0', loadGroups: false }
  for (const id of Object.keys(fields)) for (const key of keysOf(id)) values[key] = key.startsWith('blank') ? false : ''
  values.caseStatus = '1'
  return values
}

/** The selection chosen: a type's only (unnamed) selection when it has none. */
export const selectionOf = (types: ReportType[], type: string, selection: string): Selection | undefined => {
  const t = types.find((x) => x.index === Number(type))
  return t?.selections.find((s) => s.index === Number(selection || 0)) ?? t?.selections[0]
}

/** The report type has selections to choose from (Date of Claim Report 3, General Listing of Claim Report 4). */
export const hasSelections = (t: ReportType | undefined) => (t?.selections.length ?? 0) > 1 || Boolean(t?.selections[0]?.name)

const code = (v: string) => v.split(' - ')[0].trim()
const isDateKey = (key: string) => {
  const base = key.replace(/(From|To)$/, '')
  return key !== base && fields[base]?.kind === 'dateRange'
}

const kindOf = (key: string) => (fields[key] ?? fields[key.replace(/(From|To)$/, '')])?.kind
const labelOf = (key: string) => {
  const base = key.replace(/(From|To)$/, '')
  return fields[key] ? fields[key].label : `${fields[base].label} ${key.endsWith('From') ? 'from' : 'to'}`
}

/** The request of Search: the report and the values of the fields its list reads; a date is sent as yyyy-mm-dd, a bad one stops the search. */
export function requestOf(values: Values, criteriaFields: string[], mode?: string) {
  const criteria: Record<string, string> = {}
  for (const id of criteriaFields) {
    for (const key of keysOf(id)) {
      const value = values[key]
      if (typeof value === 'boolean') {
        if (value) criteria[key] = 'true'
        continue
      }
      const text = (value ?? '').trim()
      if (!text) continue
      if (isDateKey(key)) {
        const iso = isoDmy(text)
        if (!iso) throw new Error(`${fields[key.replace(/(From|To)$/, '')].label} ${key.endsWith('From') ? 'from' : 'to'} is not a valid date (dd/mm/yyyy).`)
        criteria[key] = iso
      } else if (kindOf(key) === 'dayRange' || kindOf(key) === 'year') {
        if (!/^-?\d+$/.test(text)) throw new Error(`${labelOf(key)} must be a whole number.`)
        criteria[key] = text
      } else if (kindOf(key) === 'amountRange') {
        const amount = text.replace(/,/g, '')
        if (!/^-?\d+(\.\d{1,2})?$/.test(amount)) throw new Error(`${labelOf(key)} must be an amount (e.g. 1500.00).`)
        criteria[key] = amount
      } else criteria[key] = key === 'payor' || key === 'insType' || key === 'policyStatus' || key === 'proCat' ? code(text) : text
    }
  }
  const request = { reportType: Number(values.reportType || 0), selection: Number(values.selection || 0), criteria }
  return mode ? { ...request, mode } : request
}

export { memberTypeOptions, supplementaryTypeOptions }
