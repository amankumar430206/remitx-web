import { useThemeStore } from '@/stores/themeStore'

export const DEFAULT_HIGHLIGHTS = [
  '50+ supported currencies with live FX rates',
  'Built-in KYC & compliance screening',
  'Maker-checker approval workflows',
  'Full audit trail & reconciliation reports',
]

/** The brand's support contact and legal links, on signed-out pages. */
export function BrandFooter() {
  const theme = useThemeStore(s => s.theme)
  const { supportEmail, termsUrl, privacyUrl } = theme ?? {}
  if (!supportEmail && !termsUrl && !privacyUrl) return null

  return (
    <div className="mt-4 flex flex-wrap justify-center gap-x-3 gap-y-1 text-xs text-muted-fg">
      {supportEmail && <a href={`mailto:${supportEmail}`} className="hover:text-primary">Need help? {supportEmail}</a>}
      {termsUrl && <a href={termsUrl} target="_blank" rel="noreferrer" className="hover:text-primary">Terms</a>}
      {privacyUrl && <a href={privacyUrl} target="_blank" rel="noreferrer" className="hover:text-primary">Privacy</a>}
    </div>
  )
}
