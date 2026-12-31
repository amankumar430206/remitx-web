import { useEffect, useRef } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import * as DropdownMenu from '@radix-ui/react-dropdown-menu'
import { cn } from '@/lib/utils'
import { BrandLogo } from '@/components/ui/atoms/BrandLogo'
import { Avatar } from '@/components/ui/atoms/Avatar'
import { ThemeToggle } from '@/components/ui/atoms/ThemeToggle'
import { NotificationBell } from '@/components/ui/organisms/NotificationBell'

export interface NavItem {
  label: string
  href: string
  icon?: React.ReactNode
  badge?: number
}

export interface TopNavProps {
  logo?: React.ReactNode
  logoUrl?: string | null
  navItems: NavItem[]
  user?: { name: string; email: string; avatarUrl?: string }
  onLogout?: () => void
  tenantName?: string
}

// ─── Arrow icon ───────────────────────────────────────────────────────────────

const ArrowsIcon = ({ cls }: { cls: string }) => (
  <svg className={cn(cls, 'text-white')} fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
  </svg>
)

// ─── Sub navbar ───────────────────────────────────────────────────────────────

function SubNav({ navItems }: { navItems: NavItem[] }) {
  const navRef = useRef<HTMLElement>(null)
  const { pathname } = useLocation()
  const showIcons = navItems.length <= 9 // more links than this only fit without icons

  // Keep the current page's link visible when the row overflows
  useEffect(() => {
    navRef.current
      ?.querySelector('[aria-current="page"]')
      ?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }, [pathname, navItems.length])

  return (
    <div className="h-11 border-t border-nav-border px-2 md:px-4 lg:px-6">
      {/* 65rem = the page wrapper's max-w-5xl + the links' own 0.5rem side padding, so labels line up with page content */}
      <nav
        ref={navRef}
        aria-label="Main navigation"
        className="mx-auto flex h-full max-w-[65rem] items-stretch gap-1 overflow-x-auto overflow-y-hidden scrollbar-thin"
      >
        {navItems.map(item => (
          <NavLink
            key={item.href}
            to={item.href}
            className={({ isActive }) => cn(
              'relative flex shrink-0 items-center gap-1.5 whitespace-nowrap px-2 text-[13px] font-medium transition-colors duration-150',
              'focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary/40',
              isActive
                ? 'text-nav-fg-active'
                : 'text-nav-fg hover:bg-nav-item-hover hover:text-nav-fg-active',
            )}
          >
            {({ isActive }) => (
              <>
                {showIcons && item.icon && (
                  <span className={cn('hidden shrink-0 transition-colors xl:block', isActive && 'text-primary')}>
                    {item.icon}
                  </span>
                )}
                {item.label}
                {item.badge !== undefined && item.badge > 0 && (
                  <span className="flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-danger-fg px-1 text-[10px] font-semibold text-white">
                    {item.badge > 99 ? '99+' : item.badge}
                  </span>
                )}
                {isActive && <span className="absolute inset-x-2 bottom-0 h-0.5 rounded-full bg-primary" />}
              </>
            )}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}

// ─── Component ───────────────────────────────────────────────────────────────

export function TopNav({ logo, logoUrl, navItems, user, onLogout, tenantName }: TopNavProps) {
  const navigate = useNavigate()

  return (
    // Negative offset = primary row height (h-14): it scrolls away and only the sub navbar stays pinned
    <header className="hidden md:block sticky -top-14 z-40 nav-glass">

      {/* Primary navbar: brand + account actions */}
      <div className="h-14 px-4 md:px-6 lg:px-8">
        <div className="mx-auto flex h-full max-w-5xl items-center gap-4">

          {/* Logo */}
          <Link to="/" className="flex min-w-0 items-center gap-2">
            <BrandLogo
              src={logoUrl}
              alt={tenantName ?? 'Logo'}
              fallback={logo ?? (
                <div className="flex shrink-0 items-center gap-2">
                  <div className="flex h-7 w-7 items-center justify-center rounded-lg btn-gradient shadow-md shadow-blue-900/50">
                    <ArrowsIcon cls="h-4 w-4" />
                  </div>
                  <span className="text-base font-bold tracking-tight text-nav-fg-active">{tenantName ?? 'Payments'}</span>
                </div>
              )}
            />
            {tenantName && !logoUrl && (
              <span className="truncate rounded bg-nav-item-hover px-1.5 py-0.5 text-[10px] font-normal text-nav-fg">
                {tenantName}
              </span>
            )}
          </Link>

          <div className="flex-1" />

          {/* Notifications + Theme */}
          <NotificationBell />
          <ThemeToggle />

          {/* Divider */}
          <div className="h-5 w-px bg-border shrink-0" />

          {/* User menu */}
          {user && (
            <DropdownMenu.Root>
              <DropdownMenu.Trigger asChild>
                <button className="flex shrink-0 items-center gap-2 rounded-lg px-2 py-1.5 transition-colors hover:bg-nav-item-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40">
                  <Avatar alt={user.name} src={user.avatarUrl} size="sm" />
                  <span className="hidden max-w-[160px] truncate text-sm font-medium text-nav-fg-active lg:block">
                    {user.name}
                  </span>
                  <svg className="h-3.5 w-3.5 text-nav-fg shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </button>
              </DropdownMenu.Trigger>
              <DropdownMenu.Portal>
                <DropdownMenu.Content
                  align="end"
                  sideOffset={8}
                  className="z-50 min-w-[200px] rounded-xl border border-border bg-surface p-1.5 card-shadow-md"
                >
                  <div className="px-3 py-2.5 mb-1">
                    <p className="text-sm font-semibold text-foreground">{user.name}</p>
                    <p className="text-xs text-muted-fg truncate mt-0.5">{user.email}</p>
                  </div>
                  <div className="h-px bg-border mx-1 mb-1" />
                  <DropdownMenu.Item
                    className="flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-sm text-foreground hover:bg-surface-overlay outline-none transition-colors"
                    onSelect={() => navigate('/settings/profile')}
                  >
                    <svg className="h-4 w-4 text-muted-fg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                    </svg>
                    Profile settings
                  </DropdownMenu.Item>
                  <DropdownMenu.Item
                    className="flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-sm text-foreground hover:bg-surface-overlay outline-none transition-colors"
                    onSelect={() => navigate('/settings/notifications')}
                  >
                    <svg className="h-4 w-4 text-muted-fg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                    </svg>
                    Notifications
                  </DropdownMenu.Item>
                  <div className="h-px bg-border mx-1 my-1" />
                  <DropdownMenu.Item
                    className="flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-sm text-danger-fg hover:bg-danger outline-none transition-colors"
                    onSelect={onLogout}
                  >
                    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                    </svg>
                    Sign out
                  </DropdownMenu.Item>
                </DropdownMenu.Content>
              </DropdownMenu.Portal>
            </DropdownMenu.Root>
          )}
        </div>
      </div>

      <SubNav navItems={navItems} />
    </header>
  )
}
