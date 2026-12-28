import { FieldGrid } from '../../../components/FieldGrid'
import { formatDate, formatMoney } from '../../../lib/format'
import { RequestActions } from '../memberRequests/RequestActions'
import { RequestDocuments, RequestHistory } from '../memberRequests/RequestRecords'
import { statusLabel } from '../memberRequests/requestRules'
import { StatusBadge } from '../memberRequests/StatusBadge'
import { canDecline, isDeclined, visitTypes } from './claimRules'
import { memberClaimsApi } from './memberClaimsApi'
import type { MemberClaimDetail } from './types'

/** One claim with the staff's actions. */
export function ClaimDetail({ detail, onChanged }: { detail: MemberClaimDetail; onChanged: () => Promise<unknown> }) {
  const { claim, events, documents } = detail
  return (
    <section className="screen-form" aria-label={`Claim ${claim.submissionNo}`}>
      <fieldset>
        <legend>Claim {claim.submissionNo}</legend>
        <p className="cr-badges">
          <StatusBadge status={statusLabel(claim.status)} />
        </p>
        <FieldGrid
          row={{}}
          fields={[
            { label: 'Member No', value: () => claim.memberNo },
            { label: 'Cover ID', value: () => claim.coverId },
            { label: 'Patient', value: () => claim.patient ?? '' },
            { label: 'Contact Phone', value: () => claim.phone ?? '' },
            { label: 'Hospital', value: () => [claim.placeCode, claim.placeName].filter(Boolean).join(' - ') },
            { label: 'Visit Type', value: () => (claim.visitType ? (visitTypes[claim.visitType] ?? claim.visitType) : '') },
            { label: 'Visit / Admission Date', value: () => formatDate(claim.visitDate) },
            { label: 'Discharge Date', value: () => formatDate(claim.dischargeDate) },
            { label: 'Receipt No', value: () => claim.receiptNo ?? '' },
            { label: 'Paid by the Member', value: () => formatMoney(claim.amount) },
            { label: 'Case No', value: () => claim.caseNo ?? '' },
            { label: 'Reason for Visit', value: () => claim.reason ?? '', wide: true },
          ]}
        />
      </fieldset>

      <fieldset>
        <legend>Pay Back To</legend>
        <FieldGrid
          row={{}}
          fields={[
            { label: 'Bank', value: () => claim.bankName ?? '' },
            { label: 'Account Name', value: () => claim.accountName ?? '' },
            { label: 'Account No', value: () => claim.accountNo ?? '' },
          ]}
        />
      </fieldset>

      <RequestDocuments no={claim.submissionNo} documents={documents} api={memberClaimsApi} />

      {isDeclined(claim) ? (
        <p className="muted">This claim is declined.</p>
      ) : (
        <RequestActions
          no={claim.submissionNo}
          noun="claim"
          patient={claim.patient}
          caseNo={claim.caseNo}
          canDecline={canDecline(claim)}
          afterLink="The member then follows that case until it is paid."
          api={memberClaimsApi}
          onChanged={onChanged}
        />
      )}

      <RequestHistory events={events} sent="Claim sent" />
    </section>
  )
}
