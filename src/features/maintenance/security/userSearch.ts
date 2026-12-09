// Maintenance > Security > Role Management and User Permission: the users list's search. The desktop's Search looked for the user ID typed in
// "Search For Staff Id"; here the user's own boxes are the criteria, so the list can be searched on whatever is typed in them.

import type { RoleUserRequest } from './types'

/** What the API takes: the user ID, LG ID and name contain what was typed; the department and service provider are the ones chosen. */
export interface UserSearch {
  search?: string
  lgCode?: string
  name?: string
  department?: string
  serviceProvider?: string
}

/** The criteria in the user's boxes; a blank box is not a criterion. The password, date and statuses are not searched on. */
export function searchOf(form: Pick<RoleUserRequest, 'code' | 'name' | 'department'> & { lgCode?: string; serviceProvider?: string }): UserSearch {
  const criteria: UserSearch = {
    search: form.code.trim(),
    lgCode: (form.lgCode ?? '').trim(),
    name: form.name.trim(),
    department: form.department.trim(),
    serviceProvider: (form.serviceProvider ?? '').trim(),
  }
  return Object.fromEntries(Object.entries(criteria).filter(([, v]) => v !== '')) as UserSearch
}

/** How the criteria read back to the user, e.g. "User ID contains AD, Department IT"; empty when every user is listed. */
export function describeSearch(s: UserSearch, permission: boolean): string {
  const parts: string[] = []
  if (s.search) parts.push(`User ID contains ${s.search}`)
  if (s.lgCode) parts.push(`User LG ID contains ${s.lgCode}`)
  if (s.name) parts.push(`${permission ? 'Staff Name' : 'User Name'} contains ${s.name}`)
  if (s.department) parts.push(`${permission ? 'Department' : 'Group'} ${s.department}`)
  if (s.serviceProvider) parts.push(`Service Provider ${s.serviceProvider}`)
  return parts.join(', ')
}
