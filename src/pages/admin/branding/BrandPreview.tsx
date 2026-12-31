import { useEffect, useRef } from 'react'
import { DEFAULT_HIGHLIGHTS } from '@/components/ui/organisms/BrandFooter'
import type { TenantTheme } from '@/api/tenants'

/** A small copy of the login page, drawn from unsaved values. */
export function BrandPreview({ theme }: { theme: TenantTheme }) {
  // The same CSS variables as the real page, set on this box only
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    box.current?.style.setProperty('--color-primary', theme.primaryColor)
    box.current?.style.setProperty('--color-secondary', theme.secondaryColor)
  }, [theme.primaryColor, theme.secondaryColor])

  const logo = theme.logoUrl
    ? <img src={theme.logoUrl} alt="" className="h-5 w-auto max-w-[110px] object-contain" />
    : null

  return (
    <div ref={box} aria-label="Login page preview" className="pointer-events-none flex select-none overflow-hidden rounded-xl border border-border text-[10px]">
      <div className="hero-gradient flex w-1/2 flex-col gap-3 p-4">
        {logo
          ? <span className="self-start rounded bg-white px-1.5 py-1">{logo}</span>
          : <span className="truncate text-sm font-bold text-white">{theme.tenantName}</span>}
        <p className="mt-4 break-words text-base font-bold leading-tight text-white">
          {theme.loginHeadline ?? 'Move money globally, instantly.'}
        </p>
        <p className="break-words text-slate-400">
          {theme.loginMessage ?? `International payments, FX management and compliance with ${theme.tenantName}.`}
        </p>
        <ul className="flex flex-col gap-1 text-slate-300">
          {(theme.loginHighlights ?? DEFAULT_HIGHLIGHTS).map((line, i) => <li key={i} className="break-words">✓ {line}</li>)}
        </ul>
      </div>
      <div className="flex w-1/2 flex-col justify-center gap-2 bg-surface p-4">
        <p className="text-sm font-bold text-foreground">Welcome back</p>
        <span className="h-6 rounded-md border border-border" />
        <span className="h-6 rounded-md border border-border" />
        <span className="btn-gradient flex h-7 items-center justify-center rounded-md font-semibold">Sign in</span>
        <span className="text-center text-primary">Forgot your password?</span>
        {theme.supportEmail && <span className="truncate text-center text-muted-fg">Need help? {theme.supportEmail}</span>}
        {(theme.termsUrl || theme.privacyUrl) && (
          <span className="text-center text-muted-fg">{[theme.termsUrl && 'Terms', theme.privacyUrl && 'Privacy'].filter(Boolean).join(' · ')}</span>
        )}
      </div>
    </div>
  )
}
