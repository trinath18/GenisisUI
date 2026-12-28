import { requestsApi } from '../memberRequests/requestsApi'
import type { MemberLetterDetail, MemberLetterRow } from './types'

export const memberLettersApi = requestsApi<MemberLetterRow, MemberLetterDetail>('member-letters')
