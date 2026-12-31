import { useEffect, useState } from 'react'
import { canInstallPwa, onInstallReady, promptInstall, isStandalone } from '@/lib/pwa'
import { useThemeStore } from '@/stores/themeStore'

const DISMISSED_KEY = 'pwa-install-dismissed'
const DISMISS_COOLDOWN = 7 * 24 * 60 * 60 * 1000 // 7 days

export function PwaInstallPrompt() {
  const [ready, setReady] = useState(canInstallPwa)
  const [visible, setVisible] = useState(false)
  const [installing, setInstalling] = useState(false)
  const appName = useThemeStore(s => s.theme?.tenantName ?? 'this app')
  const logoUrl = useThemeStore(s => s.theme?.logoUrl ?? null)

  useEffect(() => onInstallReady(setReady), [])

  useEffect(() => {
    if (!ready || isStandalone()) return
    const dismissed = localStorage.getItem(DISMISSED_KEY)
    if (dismissed && Date.now() - Number(dismissed) < DISMISS_COOLDOWN) return
    const timer = setTimeout(() => setVisible(true), 3000)
    return () => clearTimeout(timer)
  }, [ready])

  if (!visible) return null

  const handleInstall = async () => {
    setInstalling(true)
    await promptInstall()
    setInstalling(false)
    setVisible(false)
  }

  const handleDismiss = () => {
    localStorage.setItem(DISMISSED_KEY, String(Date.now()))
    setVisible(false)
  }

  return (
    <div className="fixed bottom-[calc(var(--bottom-nav-height,0px)+1.5rem)] md:bottom-6 left-1/2 -translate-x-1/2 z-50 w-[calc(100%-2rem)] max-w-sm animate-in slide-in-from-bottom-4 fade-in duration-300">
      <div className="flex items-start gap-3 rounded-2xl border border-border bg-surface card-shadow-md p-4">
        {logoUrl ? (
          <img src={logoUrl} alt="" className="h-10 w-10 shrink-0 rounded-lg object-contain" />
        ) : (
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10">
            <svg className="h-5 w-5 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z" />
            </svg>
          </div>
        )}

        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-foreground">Install {appName}</p>
          <p className="text-xs text-muted mt-0.5">Add to your home screen for quick access</p>

          <div className="mt-3 flex items-center gap-2">
            <button
              onClick={handleInstall}
              disabled={installing}
              className="rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-white hover:bg-primary-hover transition-colors disabled:opacity-50"
            >
              {installing ? 'Installing…' : 'Install'}
            </button>
            <button
              onClick={handleDismiss}
              className="rounded-lg px-3 py-1.5 text-xs font-medium text-muted hover:text-foreground transition-colors"
            >
              Not now
            </button>
          </div>
        </div>

        <button onClick={handleDismiss} className="shrink-0 text-muted hover:text-foreground transition-colors -mt-1 -mr-1 p-1">
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>
    </div>
  )
}
