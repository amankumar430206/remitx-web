import { Skeleton } from '@/components/ui/atoms/Skeleton'
import { TopProgressBar } from '@/components/ui/molecules/PageLoader'

function FormBones() {
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <Skeleton className="h-7 w-40" />
        <Skeleton className="h-4 w-56" />
      </div>
      {[0, 1, 2].map(i => (
        <div key={i} className="flex flex-col gap-2">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-10 w-full" />
        </div>
      ))}
      <Skeleton className="h-10 w-full rounded-lg" />
    </div>
  )
}

/**
 * Stands in for the signed-out pages while their code or the client's branding loads.
 * Nothing here is branded, so one client's look never flashes before another's.
 */
export function AuthSkeleton({ split = false }: { split?: boolean }) {
  return (
    <div role="status" className="flex min-h-screen bg-surface">
      <TopProgressBar />
      <span className="sr-only">Loading…</span>
      {split && (
        <div className="hidden flex-col gap-10 border-r border-border bg-surface-raised p-12 lg:flex lg:w-[58%]">
          <Skeleton className="h-9 w-40" />
          <div className="flex flex-1 flex-col justify-center gap-4">
            <Skeleton className="h-10 w-3/4" />
            <Skeleton className="h-10 w-1/2" />
            <Skeleton className="mt-4 h-4 w-2/3" />
            <Skeleton className="h-4 w-1/2" />
          </div>
        </div>
      )}
      <div className="flex flex-1 items-center justify-center p-8">
        <div className="w-full max-w-[360px]">
          <FormBones />
        </div>
      </div>
    </div>
  )
}
