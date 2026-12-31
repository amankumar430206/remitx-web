import { useAdminTenant } from '@/hooks/useAdmin'
import { LoadingState } from '@/components/ui/molecules/LoadingState'
import { BrandingForm } from '../branding/BrandingForm'
import { ClientLinks } from '../branding/ClientLinks'

export function TenantBranding({ tenantId }: { tenantId: string }) {
  const { data: tenant } = useAdminTenant(tenantId)
  if (!tenant) return <LoadingState message="Loading branding…" />

  return (
    <div className="flex flex-col gap-6">
      {tenant.slug === 'remitx' ? null : tenant.parent_tenant_id ? (
        <p className="rounded-lg border border-border bg-surface-raised px-4 py-3 text-xs text-muted-fg">
          This workspace signed up through a client’s link. It follows that client’s branding and has no links of its own.
        </p>
      ) : (
        <ClientLinks key={`links-${tenant.id}`} tenant={tenant} />
      )}
      <BrandingForm
        key={`brand-${tenant.id}`}
        tenantId={tenant.id}
        isGlobal={tenant.slug === 'remitx'}
        canUseGlobal={tenant.slug !== 'remitx' && !tenant.parent_tenant_id}
      />
    </div>
  )
}
