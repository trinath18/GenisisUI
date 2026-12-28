/** Contracts of /api/case/member-claims (Genisis.Api/MemberPortal/MemberClaims.cs). */
import type { MemberRequestDocument, MemberRequestEvent, RequestStatus } from '../memberRequests/types'

export interface MemberClaimRow {
  submissionNo: string
  status: RequestStatus
  memberNo: string
  coverId: string
  patient: string | null
  /** Null when the member typed the hospital's name. */
  placeCode: string | null
  placeName: string | null
  visitType: string | null
  visitDate: string
  receiptNo: string | null
  /** What the member paid. */
  amount: number
  caseNo: string | null
  createdAt: string
  updatedAt: string
  documents: number
}

export interface MemberClaim extends MemberClaimRow {
  dischargeDate: string | null
  reason: string | null
  bankName: string | null
  accountName: string | null
  accountNo: string | null
  phone: string | null
}

export interface MemberClaimDetail {
  claim: MemberClaim
  events: MemberRequestEvent[]
  documents: MemberRequestDocument[]
}
