import { Navigate, Outlet } from 'react-router-dom'
import { useFeatureFlag } from '@/hooks/useFeatureFlag'
import { useTenantFlags } from '@/hooks/useTenantFlags'

/** Route guard: renders child routes only when the workspace has the feature on. */
export function RequireFeature({ flag }: { flag: string }) {
  const { isPending } = useTenantFlags()
  const enabled = useFeatureFlag(flag)
  if (enabled) return <Outlet />
  // Off by default, so wait for the workspace's own setting before redirecting
  return isPending ? null : <Navigate to="/dashboard" replace />
}
