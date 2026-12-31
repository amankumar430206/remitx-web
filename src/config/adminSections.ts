// The Admin tabs and the permission each page's API requires. The menu, the tab
// bar and the route guards all read this, so nothing shows that would be refused.
export const ADMIN_SECTIONS = [
  { label: 'KYC queue',        path: 'kyc-queue',        permission: 'admin:kyc' },
  { label: 'Manual payments',  path: 'manual-payments',  permission: 'admin:*' },
  { label: 'All payments',     path: 'payments',         permission: 'admin:*' },
  { label: 'Providers',        path: 'providers',        permission: 'admin:*' },
  { label: 'Global fees',      path: 'global-fees',      permission: 'fees:global' },
  { label: 'Global branding',  path: 'global-branding',  permission: 'tenants:update' },
  { label: 'Account requests', path: 'account-requests', permission: 'account_requests:review' },
  { label: 'Fee collection',   path: 'fee-collection',   permission: 'account_requests:review' },
] as const

export type AdminPath = (typeof ADMIN_SECTIONS)[number]['path']
