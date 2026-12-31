import { cn } from '@/lib/utils'
import { Skeleton } from '@/components/ui/atoms/Skeleton'

/**
 * `list`, `cards` and `table-rows` fill a section of a page that already has its header.
 * `table`, `detail` and `form` stand in for a whole page, header included.
 */
export type SkeletonVariant = 'list' | 'cards' | 'table' | 'detail' | 'form'

export interface LoadingStateProps {
  /** Read by screen readers only */
  message?: string
  variant?: SkeletonVariant
  /** Rows, cards or fields to draw */
  count?: number
  className?: string
}

const times = (n: number) => Array.from({ length: n }, (_, i) => i)

function HeaderBones() {
  return (
    <div className="flex items-start justify-between gap-4">
      <div className="flex flex-col gap-2">
        <Skeleton className="h-3 w-28" />
        <Skeleton className="h-7 w-44" />
      </div>
      <Skeleton className="h-9 w-24 rounded-lg" />
    </div>
  )
}

function ListBones({ count }: { count: number }) {
  return (
    <div className="flex flex-col divide-y divide-border">
      {times(count).map(i => (
        <div key={i} className="flex items-center gap-3 px-4 py-3.5">
          <Skeleton className="h-9 w-9 shrink-0 rounded-full" />
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <Skeleton className="h-3.5 w-2/5" />
            <Skeleton className="h-3 w-1/4" />
          </div>
          <Skeleton className="h-3.5 w-16 shrink-0" />
        </div>
      ))}
    </div>
  )
}

function CardBones({ count }: { count: number }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      {times(count).map(i => (
        <div key={i} className="flex flex-col gap-3 rounded-2xl border border-border bg-surface p-5">
          <Skeleton className="h-3 w-1/3" />
          <Skeleton className="h-7 w-2/3" />
          <Skeleton className="h-3 w-1/2" />
        </div>
      ))}
    </div>
  )
}

function FieldBones({ count }: { count: number }) {
  return (
    <div className="flex flex-col gap-5 rounded-2xl border border-border bg-surface p-6">
      {times(count).map(i => (
        <div key={i} className="flex flex-col gap-2">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-9 w-full" />
        </div>
      ))}
      <Skeleton className="h-9 w-32 self-end rounded-lg" />
    </div>
  )
}

function TableBones({ count }: { count: number }) {
  return (
    <div className="overflow-hidden rounded-xl border border-border bg-surface">
      {times(count + 1).map(i => (
        <div key={i} className="flex items-center gap-4 border-b border-border px-4 py-3.5 last:border-0">
          <Skeleton className="h-4 w-1/4" />
          <Skeleton className="h-4 w-1/5" />
          <Skeleton className="h-4 w-1/6" />
          <Skeleton className="ml-auto h-4 w-16" />
        </div>
      ))}
    </div>
  )
}

export function LoadingState({ message = 'Loading…', variant = 'list', count, className }: LoadingStateProps) {
  return (
    <div role="status" className={cn('flex w-full flex-col gap-6', className)}>
      <span className="sr-only">{message}</span>
      {variant === 'list' && <ListBones count={count ?? 4} />}
      {variant === 'cards' && <CardBones count={count ?? 4} />}
      {variant === 'table' && (
        <>
          <HeaderBones />
          <div className="flex flex-wrap items-center gap-3">
            <Skeleton className="h-9 w-56 rounded-lg" />
            <Skeleton className="h-9 w-32 rounded-lg" />
          </div>
          <TableBones count={count ?? 7} />
        </>
      )}
      {variant === 'detail' && (
        <>
          <HeaderBones />
          <CardBones count={2} />
          <div className="overflow-hidden rounded-xl border border-border bg-surface">
            <ListBones count={count ?? 4} />
          </div>
        </>
      )}
      {variant === 'form' && (
        <>
          <HeaderBones />
          <FieldBones count={count ?? 4} />
        </>
      )}
    </div>
  )
}
