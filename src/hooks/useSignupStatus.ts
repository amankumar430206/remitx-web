import { useQuery } from '@tanstack/react-query'
import authApi from '@/api/auth'

/** Whether this install accepts public signup. */
export function useSignupStatus() {
  return useQuery({
    queryKey: ['signup-status'],
    queryFn: () => authApi.signupStatus().then(r => r.data.data),
  })
}
