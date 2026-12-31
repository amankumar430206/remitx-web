import { useQuery } from '@tanstack/react-query'
import tenantsApi from '@/api/tenants'
import { useFeatureFlagStore } from '@/stores/featureFlagStore'

/** Loads the workspace's feature flags into the flag store. */
export function useTenantFlags() {
  const setFlags = useFeatureFlagStore(s => s.setFlags)
  return useQuery({
    queryKey: ['feature-flags'],
    queryFn: () => tenantsApi.getFeatureFlags().then(r => { setFlags(r.data.data); return r.data.data }),
    retry: false,
  })
}
