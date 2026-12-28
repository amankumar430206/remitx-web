import { Link } from 'react-router-dom'
import { cn } from '@/lib/utils'

export interface StatStripItem {
  label: string
  value: React.ReactNode
  href?: string
  highlight?: boolean
}

/** One slim row of figures; four wrap to 2 × 2 on phones, three stay in a row. */
export function StatStrip({ items }: { items: StatStripItem[] }) {
  return (
    <div className={cn('grid gap-px overflow-hidden rounded-xl border border-border bg-border', items.length === 3 ? 'grid-cols-3' : 'grid-cols-2 md:grid-cols-4')}>
      {items.map(({ label, value, href, highlight }) => {
        const content = (
          <>
            <span className={cn('text-base font-semibold tabular-nums', highlight ? 'text-warning-fg' : 'text-foreground')}>
              {value}
            </span>
            <span className="truncate text-xs text-muted-fg">{label}</span>
          </>
        )
        const cell = 'flex h-12 min-w-0 items-center gap-2 bg-surface px-4'
        return href ? (
          <Link
            key={label}
            to={href}
            className={cn(cell, 'transition-colors hover:bg-surface-overlay focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary/40')}
          >
            {content}
            <svg className="ml-auto hidden h-3.5 w-3.5 shrink-0 lg:block text-muted-fg" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
            </svg>
          </Link>
        ) : (
          <div key={label} className={cell}>{content}</div>
        )
      })}
    </div>
  )
}
