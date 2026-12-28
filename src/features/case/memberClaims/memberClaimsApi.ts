import { requestsApi } from '../memberRequests/requestsApi'
import type { MemberClaimDetail, MemberClaimRow } from './types'

export const memberClaimsApi = requestsApi<MemberClaimRow, MemberClaimDetail>('member-claims')
