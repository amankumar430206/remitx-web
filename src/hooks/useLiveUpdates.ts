import { useEffect } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { BASE_URL } from '@/api/client'
import { useAuthStore } from '@/stores/authStore'

/** Query keys that go stale with each kind of event, matched on the start of the event name */
const STALE: Record<string, string[]> = {
  'payment.': [
    'payments', 'approval-queue', 'accounts', 'scheduled-payments', 'payment-drafts',
    'reports-transactions', 'reports-reconciliation', 'admin-all-payments', 'admin-manual-queue',
  ],
  'scheduled_payment.': ['scheduled-payments', 'accounts'],
  'account_request.': ['account-requests', 'accounts'],
  'kyc.': ['kyc-status', 'admin-kyc-queue', 'users', 'admin-tenant-users'],
}

/** Listens to the notification stream and refetches what each event changed. */
export function useLiveUpdates() {
  const accessToken = useAuthStore(s => s.accessToken)
  const queryClient = useQueryClient()

  useEffect(() => {
    if (!accessToken) return
    const source = new EventSource(`${BASE_URL}/notifications/stream?token=${encodeURIComponent(accessToken)}`)
    const refresh = (key: string) => void queryClient.invalidateQueries({ queryKey: [key] })

    source.onmessage = (e) => {
      try {
        const msg = JSON.parse(e.data)
        if (msg.type === 'connected') return
        // A personal notification names its event inside; a workspace-wide one at the top
        const event: string = msg.notification?.type ?? msg.eventType ?? ''
        refresh('notifications')
        Object.entries(STALE)
          .filter(([prefix]) => event.startsWith(prefix))
          .forEach(([, keys]) => keys.forEach(refresh))
      } catch { /* ignore parse errors */ }
    }

    return () => source.close()
  }, [accessToken, queryClient])
}
