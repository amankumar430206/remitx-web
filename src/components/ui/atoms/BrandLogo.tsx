import { useState } from 'react'

interface BrandLogoProps {
  src?: string | null
  alt: string
  /** Shown when there is no logo, or the image cannot be loaded */
  fallback: React.ReactNode
}

export function BrandLogo({ src, alt, fallback }: BrandLogoProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null)

  if (!src || src === failedSrc) return <>{fallback}</>

  return (
    // The plate turns white in dark mode so that dark artwork stays readable
    <span className="brand-logo-plate flex h-9 shrink-0 items-center rounded-md px-1.5">
      <img
        src={src}
        alt={alt}
        className="h-7 w-auto max-w-[140px] object-contain"
        onError={() => setFailedSrc(src)}
      />
    </span>
  )
}
