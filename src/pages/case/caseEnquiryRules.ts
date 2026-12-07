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
