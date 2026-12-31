import { BASE_URL } from '@/api/client'
import type { TenantTheme } from '@/api/tenants'

function buildManifestUrl(brandCode: string | null): string {
  const params = new URLSearchParams()
  if (brandCode) params.set('code', brandCode)
  else params.set('host', window.location.hostname)
  return `${BASE_URL}/tenants/pwa-manifest?${params.toString()}`
}

export function updatePwaManifest(theme: TenantTheme | null, brandCode: string | null) {
  const link = document.querySelector<HTMLLinkElement>('link[rel="manifest"]')
  if (!link) return
  link.href = buildManifestUrl(brandCode)
}

// Set the manifest URL immediately from the page's URL (before the theme store rehydrates)
if (typeof window !== 'undefined') {
  const urlCode = new URLSearchParams(window.location.search).get('code')
  const savedState = (() => {
    try { return JSON.parse(localStorage.getItem('tenant-theme') ?? '{}')?.state }
    catch { return null }
  })()
  const link = document.querySelector<HTMLLinkElement>('link[rel="manifest"]')
  if (link) link.href = buildManifestUrl(urlCode || savedState?.brandCode || null)

  const cachedName = savedState?.theme?.tenantName
  if (cachedName) document.title = cachedName
}

export function updatePwaMetaTags(theme: TenantTheme | null) {
  if (!theme) return

  const name = theme.tenantName || 'RemitX'
  const color = theme.primaryColor || '#3b82f6'

  const setMeta = (selector: string, attr: string, value: string) => {
    const el = document.querySelector<HTMLMetaElement>(selector)
    if (el) el.setAttribute(attr, value)
  }

  setMeta('meta[name="application-name"]', 'content', name)
  setMeta('meta[name="apple-mobile-web-app-title"]', 'content', name)
  setMeta('meta[name="theme-color"][media="(prefers-color-scheme: light)"]', 'content', color)

  // Update apple-touch-icon to client's logo
  const touchIcon = document.querySelector<HTMLLinkElement>('link[rel="apple-touch-icon"]')
  if (touchIcon) {
    touchIcon.dataset.default ??= touchIcon.href
    touchIcon.href = theme.logoUrl || touchIcon.dataset.default
  }

  // Update page title
  document.title = name
}

// ─── Install prompt ─────────────────────────────────────────────────────────

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

let deferredPrompt: BeforeInstallPromptEvent | null = null
const listeners = new Set<(canInstall: boolean) => void>()

function notify(canInstall: boolean) {
  listeners.forEach((fn) => fn(canInstall))
}

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault()
    deferredPrompt = e as BeforeInstallPromptEvent
    notify(true)
  })

  window.addEventListener('appinstalled', () => {
    deferredPrompt = null
    notify(false)
  })
}

export function canInstallPwa(): boolean {
  return deferredPrompt !== null
}

export function onInstallReady(fn: (canInstall: boolean) => void) {
  listeners.add(fn)
  return () => { listeners.delete(fn) }
}

export async function promptInstall(): Promise<boolean> {
  if (!deferredPrompt) return false
  await deferredPrompt.prompt()
  const { outcome } = await deferredPrompt.userChoice
  deferredPrompt = null
  notify(false)
  return outcome === 'accepted'
}

export function isStandalone(): boolean {
  return window.matchMedia('(display-mode: standalone)').matches
    || (navigator as any).standalone === true
}
