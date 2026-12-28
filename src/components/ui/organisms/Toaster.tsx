import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { cn } from '@/lib/utils'
import { useToastStore, type Toast, type ToastType } from '@/stores/toastStore'

const DURATION = 4000

const ICONS: Record<ToastType, JSX.Element> = {
  error: (
    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
    </svg>
  ),
  success: (
    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  ),
  warning: (
    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
    </svg>
  ),
  info: (
    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M11.25 11.25l.041-.02a.75.75 0 011.063.852l-.708 2.836a.75.75 0 001.063.853l.041-.021M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9-3.75h.008v.008H12V8.25z" />
    </svg>
  ),
}

const VARIANTS: Record<ToastType, { title: string; stripe: string; icon: string }> = {
  error:   { title: 'Error',       stripe: 'bg-danger-fg',  icon: 'bg-danger text-danger-fg' },
  success: { title: 'Success',     stripe: 'bg-success-fg', icon: 'bg-success text-success-fg' },
  warning: { title: 'Warning',     stripe: 'bg-warning-fg', icon: 'bg-warning text-warning-fg' },
  info:    { title: 'Information', stripe: 'bg-info-fg',    icon: 'bg-info text-info-fg' },
}

function ToastItem({ toast }: { toast: Toast }) {
  const dismiss = useToastStore(s => s.dismiss)

  useEffect(() => {
    const timer = setTimeout(() => dismiss(toast.id), DURATION)
    return () => clearTimeout(timer)
  }, [toast.id, dismiss])

  const variant = VARIANTS[toast.type]

  return (
    <div
      className="relative flex w-96 max-w-[calc(100vw-2rem)] items-start gap-3 overflow-hidden rounded-lg border border-border-strong bg-surface py-3.5 pl-5 pr-3 shadow-xl animate-toast-in motion-reduce:animate-none"
      role="alert"
    >
      <span className={cn('absolute inset-y-0 left-0 w-1', variant.stripe)} aria-hidden="true" />
      <span className={cn('flex h-9 w-9 shrink-0 items-center justify-center rounded-full', variant.icon)} aria-hidden="true">
        {ICONS[toast.type]}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-foreground">{variant.title}</p>
        <p className="mt-0.5 break-words text-sm leading-snug text-foreground-subtle">{toast.message}</p>
      </div>
      <button
        type="button"
        onClick={() => dismiss(toast.id)}
        className="flex h-7 w-7 shrink-0 items-center justify-center rounded text-muted-fg transition-colors hover:bg-surface-overlay hover:text-foreground"
        aria-label="Dismiss"
      >
        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>
    </div>
  )
}

export function Toaster() {
  const toasts = useToastStore(s => s.toasts)

  return createPortal(
    <div className="fixed bottom-[calc(var(--bottom-nav-height)+1.5rem)] md:bottom-4 right-4 z-[9999] flex flex-col gap-2 items-end">
      {toasts.map(t => <ToastItem key={t.id} toast={t} />)}
    </div>,
    document.body,
  )
}
