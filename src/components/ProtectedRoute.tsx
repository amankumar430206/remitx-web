import { Navigate, Outlet } from 'react-router-dom'
import { useAuthStore } from '@/stores/authStore'
import { PageLoader } from '@/components/ui/molecules/PageLoader'
import { ConfirmDialog } from '@/components/ui/molecules/ConfirmDialog'
import { useIdleSignOut } from '@/hooks/useIdleSignOut'
import { useLiveUpdates } from '@/hooks/useLiveUpdates'

export function ProtectedRoute() {
  const isAuthenticated = useAuthStore(s => s.isAuthenticated)
  const hasHydrated = useAuthStore(s => s._hasHydrated)
  const { expired, secondsLeft, stay, signOut } = useIdleSignOut()
  useLiveUpdates()

  // Wait for Zustand to rehydrate from localStorage before deciding
  if (!hasHydrated) return <PageLoader />

  if (!isAuthenticated) return <Navigate to="/login" replace />
  if (expired) return <PageLoader />
  return (
    <>
      <Outlet />
      {/* Closing the dialog in any way keeps the session */}
      <ConfirmDialog
        open={secondsLeft !== null}
        onOpenChange={open => { if (!open) stay() }}
        title="Are you still there?"
        description={`For your security you will be signed out in ${secondsLeft ?? 0} seconds.`}
        cancelLabel="Stay signed in"
        confirmLabel="Sign out now"
        onConfirm={signOut}
      />
    </>
  )
}
