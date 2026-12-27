import { api, rethrowBlobError } from '../../../../api/client'
import type { MemberLetterDetail, MemberLetterRow } from '../types'

const BASE_URL = '/api/case/member-letters'
const url = (requestNo: string) => `${BASE_URL}/${encodeURIComponent(requestNo)}`

interface Message {
  message: string
}

export const memberLettersKeys = {
  all: ['case', 'member-letters'] as const,
  list: (open: boolean, search: string) => [...memberLettersKeys.all, 'list', open, search] as const,
  detail: (requestNo: string) => [...memberLettersKeys.all, 'detail', requestNo] as const,
}

export const memberLettersApi = {
  list: async (open: boolean, search: string) => (await api.get<MemberLetterRow[]>(BASE_URL, { params: { open, search: search || undefined } })).data,
  get: async (requestNo: string) => (await api.get<MemberLetterDetail>(url(requestNo))).data,
  document: async (requestNo: string, documentId: number) =>
    (await api.get<Blob>(`${url(requestNo)}/documents/${documentId}`, { responseType: 'blob' }).catch(rethrowBlobError)).data,
  ask: async (requestNo: string, note: string) => (await api.post<Message>(`${url(requestNo)}/ask`, { note })).data.message,
  decline: async (requestNo: string, note: string) => (await api.post<Message>(`${url(requestNo)}/decline`, { note })).data.message,
  linkCase: async (requestNo: string, caseNo: string) => (await api.put<Message>(`${url(requestNo)}/case`, { caseNo })).data.message,
}
