import type { MemberClaim } from './types'

export const visitTypes: Record<string, string> = { Inpatient: 'Inpatient', Outpatient: 'Outpatient', FollowUp: 'Follow-up' }

/** Declined: the API refuses any further change. */
export const isDeclined = ({ status }: Pick<MemberClaim, 'status'>) => status === 'D'

/** A registered claim is rejected on its case, not here. */
export const canDecline = ({ caseNo }: Pick<MemberClaim, 'caseNo'>) => !caseNo
