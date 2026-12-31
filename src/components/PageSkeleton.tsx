import { LoadingState, type SkeletonVariant } from '@/components/ui/molecules/LoadingState'
import { TopProgressBar } from '@/components/ui/molecules/PageLoader'

/** Shown while a page's code is being fetched */
export function PageSkeleton({ variant = 'table' }: { variant?: SkeletonVariant }) {
  return (
    <>
      <TopProgressBar />
      <LoadingState variant={variant} />
    </>
  )
}
