/** What guarantee letter requests and claims from members have in common (Genisis.Api/MemberPortal/MemberRequests.cs). */

/** S submitted, V under review (linked to a case), I waiting for the member, D declined. */
export type RequestStatus = 'S' | 'V' | 'I' | 'D'

export interface MemberRequestEvent {
  status: RequestStatus
  note: string | null
  /** The staff user; null for the member. */
  byUser: string | null
  at: string
}

export interface MemberRequestDocument {
  documentId: number
  fileName: string
  contentType: string
  bytes: number
  uploadedAt: string
}
