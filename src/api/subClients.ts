import { apiClient } from './client'
import type { User } from './users'

export type SubClientRole = 'subclient_admin' | 'subclient_user'

export type SubClient = Pick<User, 'id' | 'email' | 'first_name' | 'last_name' | 'role' | 'status' | 'created_at'> & {
  parent_user_id: string
}

export interface CreateSubClientPayload {
  email: string
  role: SubClientRole
  firstName?: string
  lastName?: string
}

const subClients = {
  list: () =>
    apiClient.get<{ success: boolean; data: SubClient[] }>('/tenants/sub-clients'),

  create: (payload: CreateSubClientPayload) =>
    apiClient.post<{ success: boolean; data: { user: SubClient; inviteToken: string } }>(
      '/tenants/sub-clients',
      payload,
    ),
}

export default subClients
