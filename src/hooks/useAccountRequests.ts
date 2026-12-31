import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import api, { type CollectionAccountPayload } from '@/api/accountRequests'
import adminApi from '@/api/admin'

const KEY = 'account-requests'

export const useAccountQuote = (currency: string, enabled: boolean) =>
  useQuery({
    queryKey: [KEY, 'quote', currency],
    queryFn: () => api.quote(currency).then(r => r.data.data),
    enabled: enabled && !!currency,
  })

export const useMyAccountRequests = (enabled: boolean) =>
  useQuery({
    queryKey: [KEY, 'mine'],
    queryFn: () => api.list().then(r => r.data.data),
    enabled,
  })

export const useAccountRequest = (id: string) =>
  useQuery({
    queryKey: [KEY, 'one', id],
    queryFn: () => api.get(id).then(r => r.data.data),
    enabled: !!id,
  })

// Approval opens an account, so both lists go stale together
function useRequestMutation<V, R>(mutationFn: (vars: V) => Promise<R>) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn,
    onSettled: () => {
      qc.invalidateQueries({ queryKey: [KEY] })
      qc.invalidateQueries({ queryKey: ['accounts'] })
    },
  })
}

export const useCreateAccountRequest = () =>
  useRequestMutation((payload: { currency: string; label?: string | null }) =>
    api.create(payload).then(r => r.data.data))

export const useUploadReceipt = () =>
  useRequestMutation(({ id, file }: { id: string; file: File }) => api.uploadReceipt(id, file))

export const useCancelAccountRequest = () => useRequestMutation((id: string) => api.cancel(id))

export const useReviewQueue = (params: { status?: string; page?: number }) =>
  useQuery({
    queryKey: [KEY, 'review', params],
    queryFn: () => api.reviewQueue(params).then(r => r.data),
  })

export const useApproveAccountRequest = () => useRequestMutation((id: string) => api.approve(id))

export const useRejectAccountRequest = () =>
  useRequestMutation(({ id, reason }: { id: string; reason: string }) => api.reject(id, reason))

export const useReviewTenants = () =>
  useQuery({
    queryKey: ['admin-tenants'],
    queryFn: () => adminApi.tenants.list().then(r => r.data.data),
  })

export const useCollectionAccounts = (tenantId: string) =>
  useQuery({
    queryKey: [KEY, 'collection', tenantId],
    queryFn: () => api.collectionAccounts(tenantId).then(r => r.data.data),
    enabled: !!tenantId,
  })

export const useSaveCollectionAccount = (tenantId: string) =>
  useRequestMutation((payload: CollectionAccountPayload) => api.saveCollectionAccount(tenantId, payload))

export const useRemoveCollectionAccount = (tenantId: string) =>
  useRequestMutation((id: string) => api.removeCollectionAccount(tenantId, id))

// The window is opened first so the browser does not treat it as a popup
export async function openReceipt(id: string) {
  const tab = window.open('', '_blank')
  try {
    const { data } = await api.receipt(id)
    const url = URL.createObjectURL(data)
    if (tab) tab.location.href = url
    setTimeout(() => URL.revokeObjectURL(url), 60_000)
  } catch (err) {
    tab?.close()
    throw err
  }
}
