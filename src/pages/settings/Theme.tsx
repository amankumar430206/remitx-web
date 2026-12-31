import { useState, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useQueryClient } from '@tanstack/react-query'
import { PageHeader } from '@/components/ui/organisms/PageHeader'
import { FormField } from '@/components/ui/molecules/FormField'
import { Button } from '@/components/ui/atoms/Button'
import { Input } from '@/components/ui/atoms/Input'
import { Select } from '@/components/ui/atoms/Select'
import { LogoUploader } from '@/components/ui/organisms/LogoUploader'
import { ContentCard } from '@/layouts/ContentCard'
import { useThemeStore } from '@/stores/themeStore'
import { ThemeToggle } from '@/components/ui/atoms/ThemeToggle'
import { useLayoutStore, type LayoutMode } from '@/stores/layoutStore'
import { cn } from '@/lib/utils'
import { usePermissions } from '@/hooks/usePermissions'
import tenantsApi from '@/api/tenants'

const schema = z.object({
  primaryColor:   z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Must be a valid hex color'),
  secondaryColor: z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Must be a valid hex color'),
  fontFamily:     z.string().min(1, 'Font family is required'),
  tenantName:     z.string().min(1, 'Name is required'),
})

type FormValues = z.infer<typeof schema>

// Font names sent to and stored by the backend (bare names, no CSS fallbacks)
const FONT_OPTIONS = [
  { value: 'Inter',     label: 'Inter' },
  { value: 'DM Sans',   label: 'DM Sans' },
  { value: 'Geist',     label: 'Geist' },
  { value: 'System UI', label: 'System UI' },
  { value: 'Poppins',   label: 'Poppins' },
]

const LAYOUT_OPTIONS: { value: LayoutMode; label: string; description: string; preview: React.ReactNode }[] = [
  {
    value: 'topnav',
    label: 'Top navigation',
    description: 'Top bar with a navigation row beneath it',
    preview: (
      <div className="w-full h-16 rounded-lg border border-border overflow-hidden bg-surface-raised flex flex-col gap-1 p-1.5">
        <div className="h-2.5 w-full rounded bg-border-strong" />
        <div className="h-1.5 w-full rounded bg-border" />
        <div className="flex gap-1 flex-1">
          <div className="flex-1 rounded bg-muted" />
        </div>
      </div>
    ),
  },
  {
    value: 'sidebar',
    label: 'Sidebar navigation',
    description: 'Vertical sidebar pinned to the left',
    preview: (
      <div className="w-full h-16 rounded-lg border border-border overflow-hidden bg-surface-raised flex gap-1 p-1.5">
        <div className="w-5 h-full rounded bg-border-strong" />
        <div className="flex-1 rounded bg-muted" />
      </div>
    ),
  },
]

export function Theme() {
  const qc = useQueryClient()
  const { has } = usePermissions()
  const canEditBranding = has('admin:config')
  const theme = useThemeStore(s => s.theme)
  const applyTheme = useThemeStore(s => s.applyTheme)
  const layout = useLayoutStore(s => s.layout)
  const setLayout = useLayoutStore(s => s.setLayout)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [saveError, setSaveError] = useState('')

  const { register, handleSubmit, watch, setValue, reset, formState: { errors } } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      primaryColor:   '#2563eb',
      secondaryColor: '#7c3aed',
      fontFamily:     'Inter',
      tenantName:     '',
    },
  })

  // Populate form when theme loads from API
  useEffect(() => {
    if (theme) {
      reset({
        primaryColor:   theme.primaryColor   ?? '#2563eb',
        secondaryColor: theme.secondaryColor ?? '#7c3aed',
        fontFamily:     theme.fontFamily     ?? 'Inter',
        tenantName:     theme.tenantName     ?? '',
      }, { keepDirtyValues: true }) // a logo change updates the theme: keep unsaved edits
    }
  }, [theme, reset])

  const primaryColor   = watch('primaryColor')
  const secondaryColor = watch('secondaryColor')

  const handlePreview = () => {
    const values = {
      primaryColor,
      secondaryColor,
      fontFamily: watch('fontFamily'),
      tenantName: watch('tenantName'),
      logoUrl:    theme?.logoUrl,
      hasOwnLogo: theme?.hasOwnLogo,
      logoWhiteOnDark: theme?.logoWhiteOnDark,
    }
    applyTheme(values)
  }

  // Saved at once, like the logo itself
  const saveWhiteLogo = async (logoWhiteOnDark: boolean) => {
    setSaveError('')
    try {
      const res = await tenantsApi.updateTheme({ logoWhiteOnDark })
      applyTheme(res.data.data)
      qc.invalidateQueries({ queryKey: ['tenant-theme'] })
    } catch {
      setSaveError('Failed to save the logo setting')
    }
  }

  const onSave = async (values: FormValues) => {
    setSaving(true)
    setSaved(false)
    setSaveError('')
    try {
      const payload = {
        primaryColor:   values.primaryColor,
        secondaryColor: values.secondaryColor,
        fontFamily:     values.fontFamily,
        companyName:    values.tenantName,
      }
      const res = await tenantsApi.updateTheme(payload)
      applyTheme(res.data.data)
      // Invalidate so AppShell re-fetches and TopNav logo updates
      qc.invalidateQueries({ queryKey: ['tenant-theme'] })
      setSaved(true)
      setTimeout(() => setSaved(false), 3000)
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: { message?: string } } } })?.response?.data?.error?.message
      setSaveError(msg ?? 'Failed to save theme')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Theme" description={canEditBranding ? 'Colours, logo and navigation layout.' : 'Colour mode and navigation layout.'} breadcrumbs={[{ label: 'Settings', href: '/settings/profile' }, { label: 'Theme' }]} />

      <ContentCard>
        <div className="flex flex-col gap-3 pb-5 mb-5 border-b border-border">
          <h3 className="text-sm font-semibold text-foreground">Color mode</h3>
          <p className="text-xs text-muted-fg">Choose how the interface appears to you.</p>
          <ThemeToggle variant="segmented" />
        </div>

        <div className={cn('flex flex-col gap-3', canEditBranding && 'pb-5 mb-5 border-b border-border')}>
          <h3 className="text-sm font-semibold text-foreground">Navigation layout</h3>
          <p className="text-xs text-muted-fg">Choose where the navigation lives.</p>
          <div className="grid grid-cols-2 gap-3">
            {LAYOUT_OPTIONS.map(opt => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setLayout(opt.value)}
                className={cn(
                  'flex flex-col gap-2.5 rounded-xl border-2 p-3 text-left transition-all duration-150',
                  layout === opt.value
                    ? 'border-primary bg-primary-subtle'
                    : 'border-border hover:border-border-strong bg-surface-raised'
                )}
              >
                {opt.preview}
                <div>
                  <p className={cn('text-xs font-semibold', layout === opt.value ? 'text-primary' : 'text-foreground')}>
                    {opt.label}
                  </p>
                  <p className="text-[11px] text-muted-fg mt-0.5">{opt.description}</p>
                </div>
                {layout === opt.value && (
                  <span className="ml-auto flex h-4 w-4 items-center justify-center rounded-full bg-primary">
                    <svg className="h-2.5 w-2.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                    </svg>
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>

        {canEditBranding && <form onSubmit={handleSubmit(onSave)}>
          <div className="flex flex-col gap-5">
            <div className="flex flex-col gap-1">
              <h3 className="text-sm font-semibold text-foreground">Brand settings</h3>
              <div className="flex items-start gap-2 rounded-lg border border-border bg-surface-raised px-3 py-2.5">
                <svg className="h-3.5 w-3.5 text-muted-fg shrink-0 mt-px" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <p className="text-[11px] text-muted-fg leading-relaxed">
                  This is the <span className="font-semibold text-foreground">platform-wide default</span> theme.
                  Clients with no custom branding will automatically inherit these settings.
                  To customise branding for a specific client, go to{' '}
                  <span className="font-semibold text-foreground">Clients → [client] → Branding</span>.
                </p>
              </div>
            </div>

            <FormField label="Brand name" error={errors.tenantName?.message} required htmlFor="tenantName">
              <Input id="tenantName" placeholder="Acme Corp" {...register('tenantName')} />
            </FormField>

            <LogoUploader
              logoUrl={theme?.logoUrl}
              hasOwnLogo={theme?.hasOwnLogo ?? false}
              onUpload={file => tenantsApi.uploadLogo(file).then(r => applyTheme(r.data.data))}
              onRemove={() => tenantsApi.removeLogo().then(r => applyTheme(r.data.data))}
              whiteOnDark={theme?.logoWhiteOnDark ?? true}
              onWhiteOnDarkChange={saveWhiteLogo}
            />

            <FormField label="Font family" error={errors.fontFamily?.message} required>
              <Select
                value={watch('fontFamily')}
                onValueChange={v => setValue('fontFamily', v)}
                options={FONT_OPTIONS}
              />
            </FormField>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField label="Primary colour" error={errors.primaryColor?.message} required htmlFor="primaryColor">
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={primaryColor}
                    onChange={e => setValue('primaryColor', e.target.value)}
                    className="h-9 w-12 cursor-pointer rounded border border-border"
                  />
                  <Input
                    id="primaryColor"
                    {...register('primaryColor')}
                    className="font-mono uppercase w-32"
                    maxLength={7}
                    error={!!errors.primaryColor}
                  />
                </div>
              </FormField>

              <FormField label="Secondary colour" error={errors.secondaryColor?.message} required htmlFor="secondaryColor">
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={secondaryColor}
                    onChange={e => setValue('secondaryColor', e.target.value)}
                    className="h-9 w-12 cursor-pointer rounded border border-border"
                  />
                  <Input
                    id="secondaryColor"
                    {...register('secondaryColor')}
                    className="font-mono uppercase w-32"
                    maxLength={7}
                    error={!!errors.secondaryColor}
                  />
                </div>
              </FormField>
            </div>

            {/* Live preview swatches */}
            <div className="flex items-center gap-3 pt-1">
              <div
                className="h-8 w-24 rounded flex items-center justify-center text-xs font-medium text-white"
                style={{ backgroundColor: primaryColor }}
              >
                Primary
              </div>
              <div
                className="h-8 w-24 rounded flex items-center justify-center text-xs font-medium text-white"
                style={{ backgroundColor: secondaryColor }}
              >
                Secondary
              </div>
            </div>

            {saveError && (
              <div className="flex items-center gap-2.5 rounded-lg bg-danger border border-danger-border px-3.5 py-3">
                <svg className="h-4 w-4 text-danger-fg shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <p className="text-sm text-danger-fg">{saveError}</p>
              </div>
            )}

            {saved && (
              <div className="rounded-md bg-success px-4 py-2 text-sm text-success-fg">
                Theme saved and applied.
              </div>
            )}

            <div className="flex justify-end gap-3 pt-2">
              <Button type="button" variant="outline" onClick={handlePreview}>
                Preview
              </Button>
              <Button type="submit" loading={saving}>Save theme</Button>
            </div>
          </div>
        </form>}
      </ContentCard>
    </div>
  )
}
