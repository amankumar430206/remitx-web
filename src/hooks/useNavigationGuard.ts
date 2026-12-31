import { useEffect, useCallback, useState } from 'react'
import { useBlocker } from 'react-router-dom'

interface UseNavigationGuardOptions {
  /** Read when someone navigates, so a form cleared a moment earlier no longer counts */
  when: () => boolean
  message?: string
}

export function useNavigationGuard({ when, message }: UseNavigationGuardOptions) {
  const [showDialog, setShowDialog] = useState(false)

  const dirty = when()

  // A change of query string alone stays on the page, so it loses nothing
  const blocker = useBlocker(({ currentLocation, nextLocation }) =>
    currentLocation.pathname !== nextLocation.pathname && when())

  useEffect(() => {
    if (blocker.state === 'blocked') {
      setShowDialog(true)
    }
  }, [blocker.state])

  useEffect(() => {
    if (!dirty) return
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault()
    }
    window.addEventListener('beforeunload', handler)
    return () => window.removeEventListener('beforeunload', handler)
  }, [dirty])

  const confirm = useCallback(() => {
    setShowDialog(false)
    if (blocker.state === 'blocked') blocker.proceed()
  }, [blocker])

  const cancel = useCallback(() => {
    setShowDialog(false)
    if (blocker.state === 'blocked') blocker.reset()
  }, [blocker])

  return { showDialog, confirm, cancel, message }
}
