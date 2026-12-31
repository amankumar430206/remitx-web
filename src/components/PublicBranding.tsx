import { useEffect } from 'react'
import { Outlet, useLocation, useSearchParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import tenantsApi from '@/api/tenants'
import { useAuthStore } from '@/stores/authStore'
import { useThemeStore } from '@/stores/themeStore'
import { AuthSkeleton } from '@/components/AuthSkeleton'

const CODE = /^[a-z0-9-]{1,64}$/

/**
 * Brands the signed-out pages. A code in the link wins over the remembered one;
 * with neither, the API looks at the domain or IP, then uses the global branding.
 */
export function PublicBranding() {
  const [params] = useSearchParams()
  const { pathname } = useLocation()
  const isAuthenticated = useAuthStore(s => s.isAuthenticated)
  const { theme, brandCode, applyTheme } = useThemeStore()

  // `?code=` with nothing after it forgets the remembered client
  const linkCode = params.get('code')?.trim().toLowerCase()
  // Invite links name the workspace instead
  const tenant = params.get('tenant') ?? undefined
  const requested = linkCode ?? (tenant ? undefined : brandCode ?? undefined)
  const code = requested && CODE.test(requested) ? requested : undefined

  const { data, isPending } = useQuery({
    queryKey: ['public-branding', code, tenant],
    queryFn: () => tenantsApi.branding({ code, tenant, host: window.location.hostname }).then(r => r.data.data),
    enabled: !isAuthenticated,
    retry: 1,
  })

  useEffect(() => {
    // Signed in, the user's own workspace decides
    if (!data || isAuthenticated) return
    // A wrong code in a link must not erase a good remembered one
    applyTheme(data, { keepCode: !!linkCode && !data.brandCode })
  }, [data, isAuthenticated, linkCode, applyTheme])

  // A saved theme shows at once and is refreshed behind it, unless the link names another client
  const savedFits = !!theme && !tenant && (linkCode === undefined || linkCode === brandCode)
  if (!isAuthenticated && !savedFits && isPending) return <AuthSkeleton split={pathname === '/login'} />

  return <Outlet />
}
