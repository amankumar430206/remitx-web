import { useQuery } from '@tanstack/react-query'
import { PageHeader } from '@/components/ui/organisms/PageHeader'
import { LoadingState } from '@/components/ui/molecules/LoadingState'
import { ErrorState } from '@/components/ui/molecules/ErrorState'
import adminApi from '@/api/admin'
import { BrandingForm } from './branding/BrandingForm'

export function GlobalBranding() {
  const { data, isError, refetch } = useQuery({
    queryKey: ['admin-global-theme'],
    queryFn: () => adminApi.globalTheme.get().then(r => r.data.data),
  })

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Global branding"
        description="The default look and text for every client, and for visitors who arrive without a client link."
        breadcrumbs={[{ label: 'Admin', href: '/admin/kyc-queue' }, { label: 'Global branding' }]}
      />
      {isError ? <ErrorState title="Could not load branding" onRetry={refetch} />
        : !data ? <LoadingState message="Loading branding…" />
        : <BrandingForm tenantId={data.tenantId} isGlobal />}
    </div>
  )
}
