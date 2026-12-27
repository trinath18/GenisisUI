/** Contracts of /api/case/member-letters (Genisis.Api/MemberPortal/MemberLetters.cs). */

/** S submitted, V under review (linked to a case), I waiting for the member, D declined. */
export type RequestStatus = 'S' | 'V' | 'I' | 'D'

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

export interface MemberLetterEvent {
  status: RequestStatus
  note: string | null
  /** The staff user; null for the member. */
  byUser: string | null
  at: string
}

export interface MemberLetterDocument {
  documentId: number
  fileName: string
  contentType: string
  bytes: number
  uploadedAt: string
}

export interface MemberLetterDetail {
  request: MemberLetterRequest
  events: MemberLetterEvent[]
  documents: MemberLetterDocument[]
}
