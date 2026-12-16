// Case > Case Enquiry: the patient's details. A case on the principal (cover ID 00) has no covered-person row, so its patient name, date of birth and
// plan are the member's own.

import { formatValue } from '../../lib/format'
import type { Row } from '../../lib/format'

export const PRINCIPAL_COVER_ID = '00'

/** Whether the case's patient is the principal member. */
export const isPrincipalCase = (r: Row) => {
  const cover = String(r.MBMPatientCovID ?? '').trim()
  return cover === '' || cover === PRINCIPAL_COVER_ID
}

/** The patient's value (`own`, from the covered person), or the member's (`principal`) when the patient is the principal. */
export const patientValue = (r: Row, own: string, principal: string) => formatValue(r[own]) || (isPrincipalCase(r) ? formatValue(r[principal]) : '')

const codeText = (codes: Record<string, string>) => (v: unknown) => {
  const code = formatValue(v).trim().toUpperCase()
  return codes[code] ?? code
}

/** CASPAYType as the old screen's Cashless / Reimb box: C cashless, R reimbursement. */
export const payTypeText = codeText({ C: 'Cashless', R: 'Reimb' })

/** CASStayType as the old screen's IP / OP / DC box: I in-patient, O out-patient, D day care. */
export const stayTypeText = codeText({ I: 'IP', O: 'OP', D: 'DC' })
