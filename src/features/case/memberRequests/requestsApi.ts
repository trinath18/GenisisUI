import { api, rethrowBlobError } from '../../../api/client'

interface Message {
  message: string
}

/** The calls that /api/case/member-letters and /api/case/member-claims both have. */
export function requestsApi<Row, Detail>(path: string) {
  const base = `/api/case/${path}`
  const url = (no: string) => `${base}/${encodeURIComponent(no)}`
  return {
    key: ['case', path] as const,
    list: async (open: boolean, search: string) => (await api.get<Row[]>(base, { params: { open, search: search || undefined } })).data,
    get: async (no: string) => (await api.get<Detail>(url(no))).data,
    document: async (no: string, documentId: number) =>
      (await api.get<Blob>(`${url(no)}/documents/${documentId}`, { responseType: 'blob' }).catch(rethrowBlobError)).data,
    ask: async (no: string, note: string) => (await api.post<Message>(`${url(no)}/ask`, { note })).data.message,
    decline: async (no: string, note: string) => (await api.post<Message>(`${url(no)}/decline`, { note })).data.message,
    linkCase: async (no: string, caseNo: string) => (await api.put<Message>(`${url(no)}/case`, { caseNo })).data.message,
  }
}

export type RequestsApi<Row, Detail> = ReturnType<typeof requestsApi<Row, Detail>>
export type RequestActions = Pick<RequestsApi<unknown, unknown>, 'document' | 'ask' | 'decline' | 'linkCase'>
