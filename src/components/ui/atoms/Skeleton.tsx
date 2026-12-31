import { cn } from '@/lib/utils'

/** A pulsing placeholder block. Size it with `className`. */
export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden="true" className={cn('animate-pulse rounded-md bg-border', className)} />
}
