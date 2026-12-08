// Maintenance > Entity, the tabs of the legacy frmMaintenanceGeneral other than Hospital Info. The API describes each tab (GET
// /api/maintenance/entity/tables); these helpers turn a record into the form and back and make the desktop's checks before a save (the server repeats them).

import { parseDmy } from '../../../../lib/masks'

export type EntityFieldKind = 'Text' | 'PlainText' | 'Date' | 'Money' | 'Integer'

export interface EntityField {
  key: string
  label: string
  max: number
  kind: EntityFieldKind
  /** The desktop's message when it is empty; null when optional. */
  required: string | null
  /** Fixed values, "code - label". */
  choices: string[] | null
  /** The drop-down list (lookups) it reads. */
  lookup: string | null
  isKey: boolean
  /** Given by the server on Add. */
  generated: boolean
  /** Locked on Edit, as the desktop's Edit locked it. */
  fixedOnEdit: boolean
  section: string
}

export interface EntitySearchField {
  key: string
  label: string
  choices: string[] | null
  lookup: string | null
  exact: boolean
}

export interface EntityTable {
  name: string
  title: string
  procedure: string
  fields: EntityField[]
  search: EntitySearchField[]
  columns: { key: string; label: string }[]
  canDelete: boolean
  note: string | null
}

export type EntityRecord = Record<string, string | null>
export type EntityForm = Record<string, string>
export type Lookups = Record<string, { code: string; name: string }[]>

/** The options of a drop-down: its fixed choices, or its list. */
export function optionsOf(f: { choices: string[] | null; lookup: string | null }, lookups: Lookups | undefined) {
  if (f.choices) return f.choices.map((c) => ({ value: c.split(' - ')[0], label: c }))
  return (lookups?.[f.lookup ?? ''] ?? []).map((o) => ({ value: o.code, label: o.code === o.name ? o.name : `${o.code} - ${o.name}` }))
}

/** A blank form. */
export function emptyForm(table: EntityTable): EntityForm {
  return Object.fromEntries(table.fields.map((f) => [f.key, '']))
}

/** A record from the API as the form shows it. */
export function toForm(table: EntityTable, record: EntityRecord): EntityForm {
  return Object.fromEntries(table.fields.map((f) => [f.key, (record[f.key] ?? '').toString()]))
}

/** The key fields of a record (the query string that names it). */
export function keyOf(table: EntityTable, record: EntityRecord | EntityForm): Record<string, string> {
  return Object.fromEntries(table.fields.filter((f) => f.isKey).map((f) => [f.key, (record[f.key] ?? '').toString()]))
}

/** Whether a field can be typed: never when generated, and not on Edit when it is a key or the desktop locked it. */
export function editable(f: EntityField, isNew: boolean) {
  if (f.generated) return false
  return isNew || !(f.isKey || f.fixedOnEdit)
}

/** The form's first problem (mandatory fields in the desktop's order, then dates, numbers and lengths), or null. */
export function formProblem(table: EntityTable, form: EntityForm, isNew: boolean): string | null {
  for (const f of table.fields) if (f.required && !f.generated && !form[f.key]?.trim()) return f.required
  for (const f of table.fields) {
    if (f.generated) continue
    const v = form[f.key]?.trim() ?? ''
    if (!v) continue
    if (f.kind === 'Date' && !parseDmy(v)) return `${f.label}: Invalid Date Format!`
    if (f.kind === 'Money' && !Number.isFinite(Number(v.replace(/,/g, '')))) return `${f.label} must be a number.`
    if (f.kind === 'Integer' && !/^\d+$/.test(v)) return `${f.label} must be a whole number.`
    if ((f.kind === 'Text' || f.kind === 'PlainText') && v.length > f.max) return `${f.label} can have at most ${f.max} characters.`
    if (isNew && f.isKey && !/^[A-Za-z0-9_-]+$/.test(v)) return `${f.label} can have only letters, digits, - and _.`
  }
  return null
}

/** The body of a save. */
export function toRequest(table: EntityTable, form: EntityForm) {
  return { values: Object.fromEntries(table.fields.filter((f) => !f.generated).map((f) => [f.key, form[f.key]?.trim() || null])) }
}

/** The sections of the form, in order of first appearance. */
export function sectionsOf(table: EntityTable) {
  return [...new Set(table.fields.map((f) => f.section))].map((s) => ({ title: s, fields: table.fields.filter((f) => f.section === s) }))
}
