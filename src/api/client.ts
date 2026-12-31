import axios, { type AxiosRequestConfig } from 'axios'
import { useAuthStore } from '@/stores/authStore'
import { toast } from '@/stores/toastStore'

export const BASE_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3000/api/v1'

export const apiClient = axios.create({
  baseURL: BASE_URL,
  headers: { 'Content-Type': 'application/json' },
})

// Signed-out calls: they must not carry a saved session, and a 401 means bad credentials, not an expired token
const SIGNED_OUT_PATHS = ['/auth/login', '/auth/mfa/challenge', '/auth/password/reset-request', '/auth/register', '/auth/register/verify', '/auth/session/end']
const isSignedOutCall = (url?: string) => SIGNED_OUT_PATHS.includes(url ?? '')

// Attach auth + tenant headers on every other request
apiClient.interceptors.request.use((config) => {
  if (isSignedOutCall(config.url)) return config
  const { accessToken, tenantSlug } = useAuthStore.getState()
  if (accessToken) config.headers.Authorization = `Bearer ${accessToken}`
  if (tenantSlug) config.headers['X-Tenant-Slug'] = tenantSlug
  return config
})

let refreshPromise: Promise<string> | null = null

// A refresh token works once, so tabs take turns. Locks are missing on plain http.
const oneTabAtATime = <T>(task: () => Promise<T>): Promise<T> =>
  navigator.locks ? navigator.locks.request('auth-refresh', task) as Promise<T> : task()

apiClient.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original: AxiosRequestConfig & { _retry?: boolean } = error.config
    if (error.response?.status === 401 && !original._retry && !isSignedOutCall(original.url)) {
      original._retry = true
      try {
        if (!refreshPromise) {
          const rejected = original.headers?.Authorization
          refreshPromise = oneTabAtATime(async () => {
            // Another tab may have refreshed while this one waited
            await useAuthStore.persist.rehydrate()
            const { accessToken, refreshToken, tenantSlug } = useAuthStore.getState()
            if (accessToken && `Bearer ${accessToken}` !== rejected) return accessToken
            const { data } = await axios.post(
              `${BASE_URL}/auth/refresh`,
              { refreshToken },
              { headers: { 'X-Tenant-Slug': tenantSlug } }
            )
            const newAccess: string = data.data.accessToken
            useAuthStore.getState().updateTokens(newAccess, data.data.refreshToken)
            return newAccess
          }).finally(() => { refreshPromise = null })
        }
        const newToken = await refreshPromise
        original.headers = { ...original.headers, Authorization: `Bearer ${newToken}` }
        return apiClient(original)
      } catch {
        useAuthStore.getState().clearAuth()
        window.location.href = '/login'
        return Promise.reject(error)
      }
    }
    if (error.response?.status === 403) {
      const msg = error.response?.data?.error?.message
      toast.error(msg ?? "You don't have permission to perform this action.")
    }
    return Promise.reject(error)
  }
)
