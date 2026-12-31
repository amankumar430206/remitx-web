import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import adminApi from '@/api/admin'
import type { UpdateThemePayload } from '@/api/tenants'

export type BrandImage = 'logo' | 'favicon'

export interface LinkSettings {
  brandCode: string | null
  allowLinkedSignup?: boolean
  brandHosts: string[]
}

export function useGlobalBranding() {
  return useQuery({
    queryKey: ['admin-global-theme'],
    queryFn: () => adminApi.globalTheme.get().then(r => r.data.data),
  })
}

export function useTenantBranding(tenantId: string) {
  return useQuery({
    queryKey: ['admin-tenant-branding', tenantId],
    queryFn: () => adminApi.tenants.getBranding(tenantId).then(r => r.data.data),
  })
}

/** Every change to one workspace's branding. Each resolves once the screens have fresh data. */
export function useBrandingMutations(tenantId: string) {
  const qc = useQueryClient()
  const refresh = () => Promise.all(
    [['admin-tenant-branding', tenantId], ['admin-global-theme'], ['tenant-theme']]
      .map(queryKey => qc.invalidateQueries({ queryKey })),
  )

  return {
    save: useMutation({
      mutationFn: (payload: UpdateThemePayload) => adminApi.tenants.updateBranding(tenantId, payload),
      onSuccess: refresh,
    }),
    reset: useMutation({
      mutationFn: () => adminApi.tenants.resetBranding(tenantId),
      onSuccess: refresh,
    }),
    uploadImage: (kind: BrandImage, file: File) => adminApi.tenants.uploadImage(tenantId, kind, file).then(refresh),
    removeImage: (kind: BrandImage) => adminApi.tenants.removeImage(tenantId, kind).then(refresh),
  }
}

/** Makes one client's branding the global one, or none. Changes what every screen inherits. */
export function useSetGlobalSource() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (tenantId: string | null) => adminApi.globalTheme.setSource(tenantId),
    onSuccess: () => Promise.all(
      [['admin-tenant-branding'], ['admin-global-theme'], ['tenant-theme']]
        .map(queryKey => qc.invalidateQueries({ queryKey })),
    ),
  })
}

export function useSaveLinkSettings(tenantId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (settings: LinkSettings) => adminApi.tenants.update(tenantId, settings),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-tenants'] }),
  })
}
