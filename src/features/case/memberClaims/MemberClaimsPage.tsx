// Case > Member Claims (new, not in the desktop): hospital bills that members paid themselves and claim back in the member portal.

import type { GridColumn } from '../../../components/DataGrid'
import { formatDate, formatMoney } from '../../../lib/format'
import { MemberRequestsPage } from '../memberRequests/MemberRequestsPage'
import { statusLabel } from '../memberRequests/requestRules'
import { StatusBadge } from '../memberRequests/StatusBadge'
import { ClaimDetail } from './ClaimDetail'
import { memberClaimsApi } from './memberClaimsApi'
import type { MemberClaimRow } from './types'

const columns: GridColumn<MemberClaimRow>[] = [
  { key: 'submissionNo', label: 'Claim No' },
  { key: 'status', label: 'Status', render: (r) => <StatusBadge status={statusLabel(r.status)} />, sortBy: (r) => statusLabel(r.status).label },
  { key: 'createdAt', label: 'Sent', value: (r) => formatDate(r.createdAt), sortBy: (r) => r.createdAt },
  { key: 'memberNo', label: 'Member No', value: (r) => `${r.memberNo}-${r.coverId}` },
  { key: 'patient', label: 'Patient' },
  { key: 'placeName', label: 'Hospital' },
  { key: 'visitDate', label: 'Visit', value: (r) => formatDate(r.visitDate), sortBy: (r) => r.visitDate },
  { key: 'receiptNo', label: 'Receipt No' },
  { key: 'amount', label: 'Paid', align: 'right', value: (r) => formatMoney(r.amount), sortBy: (r) => r.amount },
  { key: 'documents', label: 'Documents', align: 'right', sortBy: (r) => r.documents },
  { key: 'caseNo', label: 'Case No' },
]

export function MemberClaimsPage() {
  return (
    <MemberRequestsPage
      title="Member Claims"
      subtitle="Hospital bills that members paid themselves and claim back in the member portal, the oldest first. Clinic bills are in Genesis CIS."
      api={memberClaimsApi}
      columns={columns}
      rowKey={(r) => r.submissionNo}
      noun="claim"
      openLabel="Still to be registered"
    >
      {(detail, onChanged) => <ClaimDetail detail={detail} onChanged={onChanged} />}
    </MemberRequestsPage>
  )
}
