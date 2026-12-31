import { ADMIN_SECTIONS } from '@/config/adminSections'
import { usePermissions } from '@/hooks/usePermissions'

/** The Admin tabs this user can open; empty hides the whole Admin section */
export function useAdminSections() {
  const { has } = usePermissions()
  return ADMIN_SECTIONS.filter(s => has(s.permission))
}
