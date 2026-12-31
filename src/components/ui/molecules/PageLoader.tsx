import { useEffect, useState } from 'react'
import { useIsFetching } from '@tanstack/react-query'
import { Spinner } from '@/components/ui/atoms/Spinner'

/** Full-screen loader, for when there is no page layout to draw a skeleton in yet. */
export function PageLoader() {
  return (
    <div role="status" className="flex min-h-screen items-center justify-center bg-surface">
      <Spinner size="lg" />
      <span className="sr-only">Loading…</span>
    </div>
  )
}

export function TopProgressBar() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-x-0 top-0 z-[100] h-0.5 overflow-hidden">
      <div className="h-full w-1/3 animate-route-progress bg-primary" />
    </div>
  )
}

/** Short loads finish before the bar would be noticed, so they never show it */
const SHOW_AFTER_MS = 150

/** Top bar while anything is loading for the first time. Background refreshes don't count. */
export function GlobalProgress() {
  const loading = useIsFetching({ predicate: q => q.state.data === undefined }) > 0
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    if (!loading) { setVisible(false); return }
    const timer = setTimeout(() => setVisible(true), SHOW_AFTER_MS)
    return () => clearTimeout(timer)
  }, [loading])

  return visible ? <TopProgressBar /> : null
}
