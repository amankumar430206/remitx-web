import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useAuthStore } from '@/stores/authStore'
import usersApi from '@/api/users'
import type { InvitePayload } from '@/api/users'

export function useUsers() {
  return useQuery({
    queryKey: ['users'],
    queryFn: () => usersApi.list().then(r => r.data.data),
  })
}

export function useInviteUser() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (payload: InvitePayload) => usersApi.invite(payload).then(r => r.data.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['users'] }),
  })
}

export function useInviteLink() {
  return useMutation({
    mutationFn: (id: string) => usersApi.inviteLink(id).then(r => r.data.data),
  })
}

export function useUpdateUserStatus() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      usersApi.updateStatus(id, status).then(r => r.data.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['users'] }),
  })
}

export function useUpdateUserPermissions() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, role }: { id: string; role: string }) =>
      usersApi.updatePermissions(id, role).then(r => r.data.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['users'] }),
  })
}

export function useUpdateProfile() {
  return useMutation({
    mutationFn: (payload: { firstName?: string; lastName?: string }) =>
      usersApi.updateProfile(payload).then(r => r.data.data),
  })
}

export function useChangePassword() {
  return useMutation({
    mutationFn: (payload: { currentPassword: string; newPassword: string }) =>
      usersApi.changePassword(payload).then(r => {
        // The change ends all sessions; these tokens carry this one on
        useAuthStore.getState().updateTokens(r.data.data.accessToken, r.data.data.refreshToken)
        return r.data
      }),
  })
}
