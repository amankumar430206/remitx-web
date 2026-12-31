import { useQuery } from '@tanstack/react-query'
import authApi from '@/api/auth'

/** Whether signup is open, on this install or through a client's link. */
export function useSignupStatus(code?: string) {
  return useQuery({
    queryKey: ['signup-status', code],
    queryFn: () => authApi.signupStatus(code).then(r => r.data.data),
  })
}
