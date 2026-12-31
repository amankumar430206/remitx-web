import { useState, useCallback } from 'react'
import { cn } from '@/lib/utils'

interface CopyTextProps {
  value: string
  children?: React.ReactNode
  className?: string
  iconOnly?: boolean
}

export function CopyText({ value, children, className, iconOnly }: CopyTextProps) {
  const [copied, setCopied] = useState(false)

  const handleCopy = useCallback((e: React.MouseEvent) => {
    e.stopPropagation()
    navigator.clipboard.writeText(value).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    })
  }, [value])

  if (iconOnly) {
    return (
      <button
        type="button"
        onClick={handleCopy}
        title="Copy"
        className={cn(
          'inline-flex items-center justify-center shrink-0 rounded-md p-0.5 transition-colors',
          copied
            ? 'text-success-fg'
            : 'text-muted-fg/0 group-hover:text-muted-fg hover:!text-primary',
          className,
        )}
      >
        {copied ? (
          <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          </svg>
        ) : (
          <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
            <path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1" />
          </svg>
        )}
      </button>
    )
  }

  return (
    <span className={cn('inline-flex items-center gap-1.5 group', className)}>
      {children ?? <span>{value}</span>}
      <button
        type="button"
        onClick={handleCopy}
        title="Copy"
        className={cn(
          'inline-flex items-center justify-center shrink-0 rounded-md p-0.5 transition-colors',
          copied
            ? 'text-success-fg'
            : 'text-muted-fg/0 group-hover:text-muted-fg hover:!text-primary',
        )}
      >
        {copied ? (
          <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          </svg>
        ) : (
          <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
            <path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1" />
          </svg>
        )}
      </button>
    </span>
  )
}
