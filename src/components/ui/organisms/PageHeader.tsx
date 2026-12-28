import { Link } from 'react-router-dom'
import { cn } from '@/lib/utils'

export interface PageCrumb {
  label: string
  href?: string
}

export interface PageHeaderProps {
  title: string
  /** One line saying what the page is for */
  description: string
  /** Trail after Home, ending with the current page. Pass [] only on pages outside the app shell. */
  breadcrumbs: PageCrumb[]
  /** Status shown beside the title */
  badge?: React.ReactNode
  /** Buttons on the right; use size="sm", primary action last */
  actions?: React.ReactNode
  /** Page-level tab bar; its border replaces the header's divider */
  tabs?: React.ReactNode
  className?: string
}

const crumbLink =
  'rounded-sm transition-colors hover:text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40'

/** The standard header for every page: breadcrumbs, title, subtitle, and actions on the right. */
export function PageHeader({ title, description, breadcrumbs, badge, actions, tabs, className }: PageHeaderProps) {
  return (
    <header className={cn('flex flex-col', !tabs && 'border-b border-border pb-5', className)}>
      {breadcrumbs.length > 0 && (
        <nav aria-label="Breadcrumb" className="mb-3 print:hidden">
          <ol className="flex min-w-0 items-center gap-1.5 text-xs text-muted-fg">
            <li className="flex shrink-0">
              <Link to="/dashboard" aria-label="Home" className={crumbLink}>
                <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3 12l9-9 9 9M5 10v10a1 1 0 001 1h4v-6h4v6h4a1 1 0 001-1V10" />
                </svg>
              </Link>
            </li>
            {breadcrumbs.map((crumb, i) => {
              const current = i === breadcrumbs.length - 1
              return (
                <li key={i} className={cn('flex items-center gap-1.5', current ? 'min-w-0' : 'shrink-0')}>
                  <svg className="h-3 w-3 shrink-0 text-border-strong" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                  </svg>
                  {crumb.href && !current ? (
                    <Link to={crumb.href} className={crumbLink}>{crumb.label}</Link>
                  ) : (
                    <span aria-current={current ? 'page' : undefined} className={cn(current && 'truncate font-medium text-foreground')}>
                      {crumb.label}
                    </span>
                  )}
                </li>
              )
            })}
          </ol>
        </nav>
      )}

      <div className="flex flex-col gap-4 md:flex-row md:flex-wrap md:items-end md:justify-between md:gap-x-8">
        <div className="min-w-0 md:min-w-72 md:flex-1">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <h1 className="min-w-0 break-words text-2xl font-semibold tracking-tight text-foreground">{title}</h1>
            {badge}
          </div>
          <p className="mt-1 max-w-2xl text-sm text-muted-fg">{description}</p>
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>

      {tabs && <div className="mt-5">{tabs}</div>}
    </header>
  )
}
