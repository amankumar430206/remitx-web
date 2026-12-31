import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import subClientsApi from '@/api/subClients'
import type { CreateSubClientPayload } from '@/api/subClients'

export function useSubClients() {
  return useQuery({
    queryKey: ['sub-clients'],
    queryFn: () => subClientsApi.list().then(r => r.data.data),
  })
}

export function useCreateSubClient() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (payload: CreateSubClientPayload) => subClientsApi.create(payload).then(r => r.data.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['sub-clients'] })
      // A sub-client is also a user, and creating one may add its role
      qc.invalidateQueries({ queryKey: ['users'] })
      qc.invalidateQueries({ queryKey: ['roles'] })
    },
  })
}
