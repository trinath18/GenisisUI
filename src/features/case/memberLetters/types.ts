/** Contracts of /api/case/member-letters (Genisis.Api/MemberPortal/MemberLetters.cs). */

import type { MemberRequestDocument, MemberRequestEvent, RequestStatus } from '../memberRequests/types'

export interface MemberLetterRow {
  requestNo: string
  status: RequestStatus
  memberNo: string
  coverId: string
  patient: string | null
  hospitalCode: string | null
  hospital: string | null
  admissionType: string | null
  admissionDate: string
  nights: number
  estimate: number
  caseNo: string | null
  /** The guarantee letter issued on the linked case: the member sees the request as approved. */
  letterNo: string | null
  createdAt: string
  updatedAt: string
  documents: number
}

export interface MemberLetterRequest extends MemberLetterRow {
  reason: string | null
  doctor: string | null
  phone: string | null
  /** The patient's limit left when the request was sent; null when the plan has none. */
  limitLeft: number | null
}

export interface MemberLetterDetail {
  request: MemberLetterRequest
  events: MemberRequestEvent[]
  documents: MemberRequestDocument[]
}
