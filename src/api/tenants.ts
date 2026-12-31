import { apiClient } from './client'

export interface TenantTheme {
  primaryColor: string
  secondaryColor: string
  logoUrl?: string | null
  /** Draw the PNG logo solid white in dark mode */
  logoWhiteOnDark?: boolean
  faviconUrl?: string | null
  fontFamily: string
  tenantName: string
  /** true = tenant has their own saved branding; false = inheriting global platform theme */
  hasCustomTheme?: boolean
  /** true = the logo was uploaded by this tenant, not inherited from the platform */
  hasOwnLogo?: boolean
  /** Code of the client this branding belongs to, null for the platform */
  brandCode?: string | null
  loginHeadline?: string | null
  loginMessage?: string | null
  loginHighlights?: string[] | null
  supportEmail?: string | null
  termsUrl?: string | null
  privacyUrl?: string | null
}

export interface UpdateThemePayload {
  primaryColor?: string | null
  secondaryColor?: string | null
  fontFamily?: string | null
  companyName?: string | null
  logoUrl?: string | null
  logoWhiteOnDark?: boolean | null
  loginHeadline?: string | null
  loginMessage?: string | null
  loginHighlights?: string[] | null
  supportEmail?: string | null
  termsUrl?: string | null
  privacyUrl?: string | null
}

/** What the super admin edits: the effective theme, what is set here and what applies when blank */
export type BrandingForEdit = TenantTheme & {
  /** The client whose branding is currently the global one */
  globalSource: { id: string; name: string } | null
  /** What visitors see now, chosen client included */
  effective: TenantTheme
  own: Partial<Record<keyof TenantTheme, unknown>>
  inherited: TenantTheme
}

/** multipart/form-data body shared by both logo upload endpoints */
export function logoForm(file: File) {
  const form = new FormData()
  form.append('logo', file)
  return form
}

export interface Role {
  /** Stable slug, stored on users. Alias `role` kept for backward compat. */
  key: string
  role: string
  name: string
  description: string | null
  isSystem: boolean
  permissions: string[]
  userCount: number
}

/** @deprecated use Role */
export interface RolePermissions {
  role: string
  permissions: string[]
}

export interface PermissionCatalogGroup {
  domain: string
  label: string
  permissions: Array<{ key: string; label: string; wildcard?: boolean }>
}

export interface RoleTemplate {
  key: string
  name: string
  description: string
  permissions: string[]
}

export interface CreateRolePayload {
  name: string
  key?: string
  description?: string | null
  permissions: string[]
}

export interface UpdateRolePayload {
  name?: string
  description?: string | null
  permissions?: string[]
}

const tenants = {
  /** Public: branding for signed-out pages */
  branding: (params: { code?: string; tenant?: string; host?: string }) =>
    apiClient.get<{ success: boolean; data: TenantTheme }>('/tenants/branding', { params }),
  theme: () => apiClient.get<{ success: boolean; data: TenantTheme }>('/tenants/theme'),
  updateTheme: (payload: UpdateThemePayload) =>
    apiClient.put<{ success: boolean; data: TenantTheme }>('/tenants/theme', payload),
  uploadLogo: (file: File) =>
    apiClient.post<{ success: boolean; data: TenantTheme }>('/tenants/theme/logo', logoForm(file),
      { headers: { 'Content-Type': 'multipart/form-data' } }),
  removeLogo: () => apiClient.delete<{ success: boolean; data: TenantTheme }>('/tenants/theme/logo'),
  config: () => apiClient.get<{ success: boolean; data: { name: string; slug: string } }>('/tenants/config'),
  getFeatureFlags: () =>
    apiClient.get<{ success: boolean; data: Record<string, boolean> }>('/tenants/feature-flags'),
  updateFeatureFlags: (flags: Record<string, boolean>) =>
    apiClient.put<{ success: boolean; data: Record<string, boolean> }>('/tenants/feature-flags', flags),
  permissionCatalog: () =>
    apiClient.get<{ success: boolean; data: PermissionCatalogGroup[] }>('/tenants/permissions/catalog'),
  roleTemplates: () =>
    apiClient.get<{ success: boolean; data: RoleTemplate[] }>('/tenants/role-templates'),
  listRoles: () =>
    apiClient.get<{ success: boolean; data: Role[] }>('/tenants/roles'),
  createRole: (payload: CreateRolePayload) =>
    apiClient.post<{ success: boolean; data: Role }>('/tenants/roles', payload),
  updateRole: (key: string, payload: UpdateRolePayload) =>
    apiClient.put<{ success: boolean; data: Role }>(`/tenants/roles/${key}`, payload),
  deleteRole: (key: string) =>
    apiClient.delete<{ success: boolean; data: { key: string; deleted: boolean } }>(`/tenants/roles/${key}`),
}

export default tenants
