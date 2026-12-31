import { useRef, useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { Button } from '@/components/ui/atoms/Button'

const MAX_BYTES = 512 * 1024
const ACCEPTED_TYPES = ['image/png', 'image/jpeg']

interface LogoUploaderProps {
  /** What is being uploaded, for the heading */
  label?: string
  /** Logo currently in effect, own or inherited from the platform */
  logoUrl?: string | null
  /** True when this workspace uploaded the logo itself, so it can be removed */
  hasOwnLogo: boolean
  onUpload: (file: File) => Promise<unknown>
  onRemove: () => Promise<unknown>
}

type ApiError = { response?: { data?: { error?: { message?: string } } } }

export function LogoUploader({ label = 'Logo', logoUrl, hasOwnLogo, onUpload, onRemove }: LogoUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [fileError, setFileError] = useState('')
  const upload = useMutation({ mutationFn: onUpload })
  const remove = useMutation({ mutationFn: onRemove })

  const requestError = (upload.error ?? remove.error) as ApiError | null
  const error = fileError
    || (requestError ? requestError.response?.data?.error?.message ?? 'Could not update the logo' : '')

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = '' // lets the same file be picked again
    if (!file) return
    upload.reset()
    remove.reset()
    if (!ACCEPTED_TYPES.includes(file.type)) return setFileError('Logo must be a PNG or JPEG image')
    if (file.size > MAX_BYTES) return setFileError(`Logo must be ${MAX_BYTES / 1024} KB or smaller`)
    setFileError('')
    upload.mutate(file)
  }

  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm font-medium text-foreground">{label}</p>

      {logoUrl ? (
        // Fixed colours: shows both navbar themes, whichever one is active now
        <div className="grid grid-cols-2 gap-3">
          <figure className="flex flex-col gap-1">
            <div className="flex h-14 items-center justify-center rounded-lg border border-border bg-white px-3">
              <img src={logoUrl} alt="Logo on the light navbar" className="h-7 w-auto max-w-full object-contain" />
            </div>
            <figcaption className="text-[11px] text-muted-fg">Light theme</figcaption>
          </figure>
          <figure className="flex flex-col gap-1">
            <div className="flex h-14 items-center justify-center rounded-lg border border-border bg-[#040814] px-3">
              <span className="flex h-9 min-w-0 items-center rounded-md bg-white px-1.5">
                <img src={logoUrl} alt="Logo on the dark navbar" className="h-7 w-auto max-w-full object-contain" />
              </span>
            </div>
            <figcaption className="text-[11px] text-muted-fg">Dark theme</figcaption>
          </figure>
        </div>
      ) : (
        <div className="rounded-lg border border-dashed border-border bg-surface-raised p-3 text-xs text-muted-fg">
          No image yet. The default is shown.
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <input ref={inputRef} type="file" accept={ACCEPTED_TYPES.join(',')} onChange={handleFile} className="hidden" />
        <Button
          type="button"
          variant="outline"
          size="sm"
          loading={upload.isPending}
          disabled={remove.isPending}
          onClick={() => inputRef.current?.click()}
        >
          {hasOwnLogo ? 'Replace' : 'Upload'}
        </Button>
        {hasOwnLogo && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            loading={remove.isPending}
            disabled={upload.isPending}
            onClick={() => { setFileError(''); upload.reset(); remove.mutate() }}
          >
            Remove
          </Button>
        )}
      </div>

      <p className="text-[11px] text-muted-fg">
        PNG or JPEG, up to {MAX_BYTES / 1024} KB. Saved as soon as you pick a file.
        {logoUrl && !hasOwnLogo && ' This one is inherited from the platform branding.'}
      </p>
      {error && <p role="alert" className="text-xs text-danger-fg">{error}</p>}
    </div>
  )
}
