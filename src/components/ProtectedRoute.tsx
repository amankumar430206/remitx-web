import { Navigate, Outlet } from 'react-router-dom'
import { useAuthStore } from '@/stores/authStore'
import { PageLoader } from '@/components/ui/molecules/PageLoader'

export function ProtectedRoute() {
  const isAuthenticated = useAuthStore(s => s.isAuthenticated)
  const hasHydrated = useAuthStore(s => s._hasHydrated)

  // Wait for Zustand to rehydrate from localStorage before deciding
  if (!hasHydrated) return <PageLoader />

  if (!isAuthenticated) return <Navigate to="/login" replace />
  return <Outlet />
}
