import { useMemo } from 'react'
import { PageHeader } from '@/components/ui/organisms/PageHeader'
import { DataTable, type Column } from '@/components/ui/organisms/DataTable'
import { Badge } from '@/components/ui/atoms/Badge'
import { ContentCard } from '@/layouts/ContentCard'
import { useAuthStore } from '@/stores/authStore'
import { usePermissions } from '@/hooks/usePermissions'

interface ModuleRow {
  domain: string
  module: string
  actions: { key: string; label: string }[]
}

function sentenceCase(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1).replace(/_/g, ' ')
}

/** One row per permission domain, e.g. `payments:view` + `payments:create` → Payments. */
function groupByModule(permissions: string[]): ModuleRow[] {
  const map = new Map<string, ModuleRow>()
  for (const p of permissions) {
    const [domain = p, action = ''] = p.split(':')
    let row = map.get(domain)
    if (!row) {
      row = { domain, module: sentenceCase(domain), actions: [] }
      map.set(domain, row)
    }
    row.actions.push({ key: p, label: action === '*' ? 'Full access' : sentenceCase(action) })
  }
  return [...map.values()]
}

const COLUMNS: Column<ModuleRow>[] = [
  {
    key: 'module',
    header: 'Module',
    className: 'align-top',
    render: (r) => <span className="font-medium text-foreground">{r.module}</span>,
  },
  {
    key: 'actions',
    header: 'Permissions',
    className: 'w-full',
    render: (r) => (
      <div className="flex flex-wrap gap-1.5">
        {r.actions.map(a => (
          <span
            key={a.key}
            className="inline-flex items-center whitespace-nowrap rounded-md border border-border bg-surface-raised px-2 py-0.5 text-xs text-foreground"
          >
            {a.label}
          </span>
        ))}
      </div>
    ),
  },
]

export function MyPermissions() {
  const role = useAuthStore(s => s.user?.role)
  const { permissions } = usePermissions()
  const rows = useMemo(() => groupByModule(permissions), [permissions])

  const roleLabel = role?.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Permissions"
        description="Your role and what it lets you do in each module."
        breadcrumbs={[{ label: 'Settings', href: '/settings/profile' }, { label: 'Permissions' }]}
        actions={roleLabel ? <Badge variant="outline">{roleLabel}</Badge> : undefined}
      />

      <ContentCard padding="none">
        <DataTable
          columns={COLUMNS}
          data={rows}
          getRowId={(r) => r.domain}
          emptyTitle="No permissions"
          emptyDescription="No permissions are assigned to your role."
        />
      </ContentCard>
    </div>
  )
}
