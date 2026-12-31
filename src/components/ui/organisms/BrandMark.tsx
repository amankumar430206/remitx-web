import { BrandLogo } from '@/components/ui/atoms/BrandLogo'
import { useThemeStore } from '@/stores/themeStore'

/** Logo of the current brand, or an icon and its name, for signed-out pages. */
export function BrandMark({ onDark = false }: { onDark?: boolean }) {
  const theme = useThemeStore(s => s.theme)
  const name = theme?.tenantName ?? 'RemitX'

  return (
    // A dark panel needs a white plate so that dark artwork stays readable
    <span className={onDark ? 'inline-flex [&_.brand-logo-plate]:bg-white' : 'inline-flex'}>
      <BrandLogo
        src={theme?.logoUrl}
        alt={name}
        fallback={
          <span className="inline-flex items-center gap-2.5">
            <span className="h-9 w-9 rounded-xl btn-gradient flex items-center justify-center shadow-lg">
              <svg className="h-5 w-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
              </svg>
            </span>
            <span className={`font-bold text-xl tracking-tight ${onDark ? 'text-white' : 'text-foreground'}`}>{name}</span>
          </span>
        }
      />
    </span>
  )
}
