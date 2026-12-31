import { NavLink, Outlet } from 'react-router-dom'
import { cn } from '@/lib/utils'
import { useAdminSections } from '@/hooks/useAdminSections'

export function AdminLayout() {
  const tabs = useAdminSections()

  return (
    <div className="flex flex-col gap-6">
      <div className="border-b border-border">
        <nav className="flex gap-1 overflow-x-auto px-0">
          {tabs.map(tab => (
            <NavLink
              key={tab.path}
              to={`/admin/${tab.path}`}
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
