// Membership Enquiry > Prin Detail: the policy year. The member's own (MBM.MBMPolicyYear) is blank for nearly every member; the year is typed at case
// registration, so the latest case of the cover period gives it, naming that case.

import { formatValue } from '../../../lib/format'
import type { Row } from '../../../lib/format'

/** The member's policy year, or else the one on the latest case of this cover period (`casePolicyYear`: PolicyYear, CaseNumber), or blank. */
export function policyYear(member: Row, detail: { casePolicyYear?: Row | null }): string {
  const own = formatValue(member.MBMPolicyYear).trim()
  if (own) return own
  const fromCase = detail.casePolicyYear ? formatValue(detail.casePolicyYear.PolicyYear).trim() : ''
  return fromCase ? `${fromCase} (from case ${formatValue(detail.casePolicyYear!.CaseNumber)})` : ''
}
