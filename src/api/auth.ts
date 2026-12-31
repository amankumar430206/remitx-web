import { apiClient } from './client'
import type { AuthUser } from '@/stores/authStore'

export interface LoginPayload { email: string; password: string; mfaCode?: string; code?: string }
export interface LoginResponse {
  accessToken: string
  refreshToken: string
  mfaRequired?: boolean
  tempToken?: string
  tenantSlug: string
  user: { id: string; email: string; name: string; role: string }
}

export interface MfaSetupResponse { secret: string; qrUri: string; backupCodes: string[] }

const auth = {
  /** The API finds the workspace from the email; pass a slug only to limit login to one workspace. */
  login: (payload: LoginPayload, tenantSlug?: string) =>
    apiClient.post<{ success: boolean; data: LoginResponse }>('/auth/login', payload, {
      headers: tenantSlug ? { 'X-Tenant-Slug': tenantSlug } : undefined,
    }),

  refresh: (refreshToken: string) =>
    apiClient.post<{ success: boolean; data: { accessToken: string; refreshToken: string } }>('/auth/refresh', { refreshToken }),

  logout: () => apiClient.post('/auth/logout'),

  me: () => apiClient.get<{ success: boolean; data: { id: string; email: string; name: string; role: string; kycStatus: string } }>('/auth/me'),

  mfaSetup: () =>
    apiClient.post<{ success: boolean; data: MfaSetupResponse }>('/auth/mfa/setup'),

  mfaVerify: (code: string) =>
    apiClient.post('/auth/mfa/verify', { code }),

  mfaChallenge: (token: string, code: string) =>
    apiClient.post<{ success: boolean; data: LoginResponse }>('/auth/mfa/challenge', { tempToken: token, code }),

  passwordResetRequest: (email: string) =>
    apiClient.post('/auth/password/reset-request', { email }),

  passwordReset: (token: string, password: string) =>
    apiClient.post('/auth/password/reset', { token, password }),

  inviteAccept: (token: string, password: string, firstName: string, lastName: string, phone?: string) =>
    apiClient.post<{ success: boolean; data: LoginResponse & { user: AuthUser } }>('/auth/invite/accept', { token, password, firstName, lastName, phone }),

  signupStatus: (code?: string) =>
    apiClient.get<{ success: boolean; data: { enabled: boolean } }>('/auth/signup-status', { params: { code } }),

  register: (payload: {
    slug: string; companyName: string; email: string; password: string
    firstName: string; lastName: string; phone?: string; code?: string
  }) =>
    apiClient.post<{ success: boolean; data: { email: string; expiresInHours: number } }>('/auth/register', payload),

  registerVerify: (token: string) =>
    apiClient.post<{ success: boolean; data: LoginResponse & { user: AuthUser; tenant: { id: string; slug: string; name: string } } }>('/auth/register/verify', { token }),
}

export default auth
