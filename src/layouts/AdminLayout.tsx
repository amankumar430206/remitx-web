import { NavLink, Outlet } from 'react-router-dom'
import { cn } from '@/lib/utils'
import { usePermissions } from '@/hooks/usePermissions'

const TABS = [
  { label: 'KYC queue',        href: '/admin/kyc-queue' },
  { label: 'Manual payments',  href: '/admin/manual-payments' },
  { label: 'All payments',     href: '/admin/payments' },
  { label: 'Providers',        href: '/admin/providers' },
  { label: 'Global fees',      href: '/admin/global-fees' },
  { label: 'Global branding',  href: '/admin/global-branding', permission: 'tenants:update' },
  { label: 'Account requests', href: '/admin/account-requests', permission: 'account_requests:review' },
]

export function AdminLayout() {
  const { has } = usePermissions()

  return (
    <div className="flex flex-col gap-6">
      <div className="border-b border-border">
        <nav className="flex gap-1 overflow-x-auto px-0">
          {TABS.filter(tab => !tab.permission || has(tab.permission)).map(tab => (
            <NavLink
              key={tab.href}
              to={tab.href}
              end
              className={({ isActive }) =>
                cn(
                  'shrink-0 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors',
                  isActive
                    ? 'border-primary text-primary'
                    : 'border-transparent text-muted-fg hover:text-foreground hover:border-border'
                )
              }
            >
              {tab.label}
            </NavLink>
          ))}
        </nav>
      </div>
      <Outlet />
    </div>
  )
}
