import { useState } from 'react'
import { NavLink, Link, useLocation } from 'react-router-dom'
import * as Dialog from '@radix-ui/react-dialog'
import { cn } from '@/lib/utils'
import { BrandLogo } from '@/components/ui/atoms/BrandLogo'
import { Avatar } from '@/components/ui/atoms/Avatar'
import { ThemeToggle } from '@/components/ui/atoms/ThemeToggle'
import { NotificationBell } from '@/components/ui/organisms/NotificationBell'
import type { NavItem } from './TopNav'

export interface MobileNavProps {
  logo?: React.ReactNode
  logoUrl?: string | null
  navItems: NavItem[]
  user?: { name: string; email: string; avatarUrl?: string }
  onLogout?: () => void
  tenantName?: string
}

const ArrowsIcon = () => (
  <svg className="h-4 w-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
  </svg>
)

// ─── Tab selection ───────────────────────────────────────────────────────────

const MAX_TABS = 4

// Everyday pages get a tab first; if a user can't see one, the next nav item fills the slot
const TAB_PRIORITY = ['/dashboard', '/payments', '/accounts', '/beneficiaries']

function splitNavItems(navItems: NavItem[]) {
  const preferred = TAB_PRIORITY.flatMap(href => navItems.filter(i => i.href === href))
  const others = navItems.filter(i => !TAB_PRIORITY.includes(i.href))
  const ordered = [...preferred, ...others]
  return { tabs: ordered.slice(0, MAX_TABS), overflow: ordered.slice(MAX_TABS) }
}

const TAB_CLASS = 'relative flex min-w-0 flex-1 flex-col items-center justify-center gap-1 text-[10px] font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary/40'

// ─── Component ───────────────────────────────────────────────────────────────

export function MobileNav({ logo, logoUrl, navItems, user, onLogout, tenantName }: MobileNavProps) {
  const [open, setOpen] = useState(false)
  const { pathname } = useLocation()
  const { tabs, overflow } = splitNavItems(navItems)
  const onTabPage = tabs.some(t => pathname === t.href || pathname.startsWith(`${t.href}/`))
  const moreActive = open || !onTabPage

  return (
    <>
      <header className="md:hidden print:hidden flex h-14 items-center px-4 gap-4 sticky top-0 z-40 nav-glass">
        <Link to="/" className="flex min-w-0 flex-1 items-center gap-2">
          <BrandLogo
            src={logoUrl}
            alt={tenantName ?? 'Logo'}
            fallback={logo ?? (
              <div className="flex shrink-0 items-center gap-2">
                <div className="h-7 w-7 rounded-lg btn-gradient flex items-center justify-center">
                  <ArrowsIcon />
                </div>
                <span className="font-bold text-nav-fg-active text-base tracking-tight">{tenantName ?? 'Payments'}</span>
              </div>
            )}
          />
          {tenantName && !logoUrl && (
            <span className="truncate text-[10px] text-nav-fg bg-nav-item-hover px-1.5 py-0.5 rounded">
              {tenantName}
            </span>
          )}
        </Link>
        <ThemeToggle />
        {/* Last, so its right-aligned panel fits a phone's width */}
        <NotificationBell />
      </header>

      {/* Bottom tab bar. Kept outside the header: its backdrop-filter would trap fixed children */}
      <Dialog.Root open={open} onOpenChange={setOpen}>
        <nav
          aria-label="Main navigation"
          className="md:hidden print:hidden fixed inset-x-0 bottom-0 z-40 flex h-[var(--bottom-nav-height)] items-stretch border-t border-border bg-surface px-1 pb-[env(safe-area-inset-bottom)]"
        >
          {tabs.map(item => (
            <NavLink
              key={item.href}
              to={item.href}
              className={({ isActive }) => cn(TAB_CLASS, isActive ? 'text-primary' : 'text-muted-fg')}
            >
              <span className="relative [&_svg]:h-5 [&_svg]:w-5">
                {item.icon}
                {item.badge !== undefined && item.badge > 0 && (
                  <span className="absolute -top-1.5 left-3 flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-danger-fg px-1 text-[9px] font-semibold text-white">
                    {item.badge > 99 ? '99+' : item.badge}
                  </span>
                )}
              </span>
              <span className="max-w-full truncate">{item.label}</span>
            </NavLink>
          ))}

          <Dialog.Trigger asChild>
            <button type="button" className={cn(TAB_CLASS, moreActive ? 'text-primary' : 'text-muted-fg')}>
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 12h.01M12 12h.01M19 12h.01" />
              </svg>
              <span>More</span>
            </button>
          </Dialog.Trigger>
        </nav>

        {/* More sheet */}
        <Dialog.Portal>
          <Dialog.Overlay className="md:hidden fixed inset-0 z-50 bg-black/50 backdrop-blur-sm" />
          <Dialog.Content
            aria-describedby={undefined}
            className="md:hidden fixed inset-x-0 bottom-0 z-50 flex max-h-[85dvh] flex-col rounded-t-2xl border-t border-border bg-surface pb-[env(safe-area-inset-bottom)] shadow-2xl focus:outline-none"
          >
            <div className="flex h-14 shrink-0 items-center justify-between border-b border-border px-4">
              {/* The client's logo heads the sheet; "More" stays as its accessible name */}
              <Dialog.Title className={cn('text-base font-semibold text-foreground', logoUrl && 'sr-only')}>More</Dialog.Title>
              {logoUrl && <BrandLogo src={logoUrl} alt={tenantName ?? 'Logo'} fallback={<span aria-hidden>More</span>} />}
              <Dialog.Close
                aria-label="Close menu"
                className="flex h-10 w-10 items-center justify-center rounded-lg text-muted-fg transition-colors hover:bg-surface-overlay"
              >
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </Dialog.Close>
            </div>

            {overflow.length > 0 && (
              <nav aria-label="More pages" className="flex min-h-0 flex-col gap-0.5 overflow-y-auto scrollbar-thin p-3">
                {overflow.map(item => (
                  <NavLink
                    key={item.href}
                    to={item.href}
                    onClick={() => setOpen(false)}
                    className={({ isActive }) => cn(
                      'flex h-11 shrink-0 items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors',
                      isActive
                        ? 'bg-primary-subtle text-primary'
                        : 'text-foreground-subtle hover:text-foreground hover:bg-surface-overlay',
                    )}
                  >
                    {item.icon && <span className="shrink-0">{item.icon}</span>}
                    <span className="flex-1 truncate">{item.label}</span>
                    {item.badge !== undefined && item.badge > 0 && (
                      <span className="flex h-5 min-w-[1.25rem] items-center justify-center rounded-full bg-danger-fg px-1.5 text-[10px] font-semibold text-white">
                        {item.badge > 99 ? '99+' : item.badge}
                      </span>
                    )}
                  </NavLink>
                ))}
              </nav>
            )}

            {user && (
              <div className="shrink-0 border-t border-border p-4">
                <div className="mb-3 flex items-center gap-3">
                  <Avatar alt={user.name} src={user.avatarUrl} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-foreground">{user.name}</p>
                    <p className="truncate text-xs text-muted-fg">{user.email}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onLogout}
                  className="flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-border px-3 text-sm text-danger-fg transition-colors hover:bg-danger"
                >
                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                  </svg>
                  Sign out
                </button>
              </div>
            )}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  )
}
