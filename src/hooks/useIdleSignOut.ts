import { useCallback, useEffect, useState } from 'react'
import sessionApi from '@/api/session'
import { IDLE_LIMIT_MINUTES, IDLE_LIMIT_MS, IDLE_WARNING_MS, idleFor, markActive } from '@/config/session'
import { useAuthStore } from '@/stores/authStore'
import { toast } from '@/stores/toastStore'

const EVENTS = ['pointerdown', 'pointermove', 'keydown', 'wheel', 'touchstart'] as const

async function endSession(idle: boolean) {
  const { refreshToken, clearAuth } = useAuthStore.getState()
  clearAuth()
  if (idle) toast.info(`You were signed out after ${IDLE_LIMIT_MINUTES} minutes of inactivity.`)
  if (!refreshToken) return
  try {
    await sessionApi.end(refreshToken)
  } catch { /* signed out here either way; the token expires on the server */ }
}

/** Signs out after a period with no input in any tab, warning shortly before. */
export function useIdleSignOut() {
  const isAuthenticated = useAuthStore(s => s.isAuthenticated)
  const hasHydrated = useAuthStore(s => s._hasHydrated)
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null)
  // A session left open too long, say with the browser closed, never shows its pages
  const [expired] = useState(() => idleFor() >= IDLE_LIMIT_MS)

  useEffect(() => {
    if (!hasHydrated || !isAuthenticated) return
    if (expired && idleFor() >= IDLE_LIMIT_MS) {
      void endSession(true)
      return
    }
    if (!localStorage.getItem('lastActivity')) markActive()

    // Once the warning is due, only its buttons count, so a nudged mouse does not hide it
    const onActivity = () => {
      if (idleFor() < IDLE_LIMIT_MS - IDLE_WARNING_MS) markActive()
    }
    const check = () => {
      const left = IDLE_LIMIT_MS - idleFor()
      if (left <= 0) void endSession(true)
      else setSecondsLeft(left <= IDLE_WARNING_MS ? Math.ceil(left / 1000) : null)
    }

    EVENTS.forEach(e => window.addEventListener(e, onActivity, { capture: true, passive: true }))
    const timer = window.setInterval(check, 1000)
    return () => {
      EVENTS.forEach(e => window.removeEventListener(e, onActivity, { capture: true }))
      window.clearInterval(timer)
    }
  }, [hasHydrated, isAuthenticated, expired])

  const stay = useCallback(() => {
    markActive()
    setSecondsLeft(null)
  }, [])
  const signOut = useCallback(() => void endSession(false), [])

  return { expired, secondsLeft, stay, signOut }
}
