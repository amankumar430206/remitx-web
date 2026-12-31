import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { TenantTheme } from '@/api/tenants'
import { updatePwaManifest, updatePwaMetaTags } from '@/lib/pwa'

interface ThemeState {
  theme: TenantTheme | null
  /** Client code remembered for the signed-out pages */
  brandCode: string | null
  setTheme: (theme: TenantTheme) => void
  applyTheme: (theme: TenantTheme, options?: { keepCode?: boolean }) => void
}

function hexToRgb(hex: string) {
  const clean = hex.replace('#', '')
  const n = parseInt(clean, 16)
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 }
}

/** White or near-black, whichever reads better on the given colour. */
export function readableOn(hex: string): string {
  const { r, g, b } = hexToRgb(hex)
  const lin = (v: number) => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4 }
  const luminance = 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)
  // Above this, white text falls under a 3.5:1 contrast
  return luminance > 0.25 ? '#0f172a' : '#ffffff'
}

function darken(hex: string, amount = 0.15): string {
  const { r, g, b } = hexToRgb(hex)
  const d = (v: number) => Math.max(0, Math.round(v * (1 - amount)))
  return `#${[d(r), d(g), d(b)].map(v => v.toString(16).padStart(2, '0')).join('')}`
}

// Only Inter ships with the app. Any other choice shows if the device has it, else falls back to Inter.
function fontStack(name: string): string {
  const inter = "'Inter Variable', 'Inter', system-ui, sans-serif"
  if (name === 'Inter') return inter
  if (name === 'System UI') return 'system-ui, sans-serif'
  return `${name}, ${inter}`
}

function applyCssVars(theme: TenantTheme) {
  const root = document.documentElement
  // Read by the .brand-logo-plate rules in globals.css
  root.dataset.logoWhite = theme.logoWhiteOnDark === false ? 'off' : 'on'
  if (theme.primaryColor) {
    const { r, g, b } = hexToRgb(theme.primaryColor)
    root.style.setProperty('--color-primary', theme.primaryColor)
    root.style.setProperty('--color-primary-fg', readableOn(theme.primaryColor))
    root.style.setProperty('--color-primary-hover', darken(theme.primaryColor))
    root.style.setProperty('--color-primary-subtle', `rgba(${r}, ${g}, ${b}, 0.08)`)
    root.style.setProperty('--color-primary-subtle-border', `rgba(${r}, ${g}, ${b}, 0.3)`)
  }
  if (theme.secondaryColor) {
    root.style.setProperty('--color-secondary', theme.secondaryColor)
    root.style.setProperty('--color-secondary-hover', darken(theme.secondaryColor))
  }
  const icon = document.querySelector<HTMLLinkElement>('link[rel="icon"]')
  if (icon) {
    // Remember the shipped icon, for brands that set none
    icon.dataset.default ??= icon.href
    icon.removeAttribute('type')
    icon.href = theme.faviconUrl || icon.dataset.default
  }
  if (theme.fontFamily) {
    root.style.setProperty('--font-sans', fontStack(theme.fontFamily))
  }
  updatePwaMetaTags(theme)
}

export const useThemeStore = create<ThemeState>()(
  persist(
    (set) => ({
      theme: null,

      setTheme: (theme) => set({ theme }),

      brandCode: null,

      // Stays applied after logout, so the signed-out pages keep the same brand
      applyTheme: (theme, options) => {
        applyCssVars(theme)
        const code = options?.keepCode ? undefined : (theme.brandCode ?? null)
        set(options?.keepCode ? { theme } : { theme, brandCode: code })
        updatePwaManifest(theme, code ?? null)
      },
    }),
    {
      name: 'tenant-theme',
      partialize: (s) => ({ theme: s.theme, brandCode: s.brandCode }),
      onRehydrateStorage: () => (state) => {
        if (state?.theme) {
          applyCssVars(state.theme)
          updatePwaManifest(state.theme, state.brandCode ?? null)
        }
      },
    }
  )
)
