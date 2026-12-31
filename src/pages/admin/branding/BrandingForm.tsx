import { useEffect, useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { FormField } from '@/components/ui/molecules/FormField'
import { Button } from '@/components/ui/atoms/Button'
import { Input } from '@/components/ui/atoms/Input'
import { Select } from '@/components/ui/atoms/Select'
import { ConfirmDialog } from '@/components/ui/molecules/ConfirmDialog'
import { LoadingState } from '@/components/ui/molecules/LoadingState'
import { ErrorState } from '@/components/ui/molecules/ErrorState'
import { LogoUploader } from '@/components/ui/organisms/LogoUploader'
import { ContentCard } from '@/layouts/ContentCard'
import adminApi from '@/api/admin'
import type { TenantTheme } from '@/api/tenants'
import { BrandPreview } from './BrandPreview'
import { apiMessage } from './apiMessage'

const INHERIT = 'inherit'
const FONTS = ['Inter', 'DM Sans', 'Geist', 'System UI', 'Poppins']

const TEXT_KEYS = ['tenantName', 'primaryColor', 'secondaryColor', 'loginHeadline', 'loginMessage', 'supportEmail', 'termsUrl', 'privacyUrl'] as const
type TextKey = typeof TEXT_KEYS[number]
type Values = Record<TextKey, string> & { fontFamily: string; highlights: string }

const toValues = (own: Partial<Record<keyof TenantTheme, unknown>>): Values => ({
  ...Object.fromEntries(TEXT_KEYS.map(k => [k, (own[k] as string | null) ?? ''])) as Record<TextKey, string>,
  fontFamily: (own.fontFamily as string | null) ?? INHERIT,
  highlights: ((own.loginHighlights as string[] | null) ?? []).join('\n'),
})

const lines = (text: string) => text.split('\n').map(l => l.trim()).filter(Boolean)

/** Edits one workspace's branding. Blank fields are inherited, so only real overrides are saved. */
export function BrandingForm({ tenantId, isGlobal = false }: { tenantId: string; isGlobal?: boolean }) {
  const qc = useQueryClient()
  const [values, setValues] = useState<Values | null>(null)
  const [dirty, setDirty] = useState(false)
  const [resetOpen, setResetOpen] = useState(false)

  const key = ['admin-tenant-branding', tenantId]
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: key,
    queryFn: () => adminApi.tenants.getBranding(tenantId).then(r => r.data.data),
  })

  // Unsaved edits survive the refetch that follows an image upload
  useEffect(() => {
    if (data && !dirty) setValues(toValues(data.own))
  }, [data, dirty])

  const refresh = () => Promise.all(
    [key, ['admin-global-theme'], ['tenant-theme']].map(queryKey => qc.invalidateQueries({ queryKey })),
  )

  const save = useMutation({
    mutationFn: (v: Values) => adminApi.tenants.updateBranding(tenantId, {
      ...Object.fromEntries(TEXT_KEYS.map(k => [k === 'tenantName' ? 'companyName' : k, v[k]])),
      fontFamily: v.fontFamily === INHERIT ? null : v.fontFamily,
      loginHighlights: lines(v.highlights),
    }),
    onSuccess: async () => { await refresh(); setDirty(false) },
  })

  const reset = useMutation({
    mutationFn: () => adminApi.tenants.resetBranding(tenantId),
    onSuccess: async () => { await refresh(); setDirty(false); setResetOpen(false) },
  })

  if (isError) return <ErrorState title="Could not load branding" onRetry={refetch} />
  if (isLoading || !data || !values) return <LoadingState message="Loading branding…" />

  const set = (k: keyof Values, value: string) => {
    setValues({ ...values, [k]: value })
    setDirty(true)
    save.reset()
  }
  const fallback = data.inherited
  const hint = isGlobal ? 'Built-in default' : 'Inherited'

  const preview: TenantTheme = {
    ...fallback,
    ...Object.fromEntries(TEXT_KEYS.filter(k => values[k].trim()).map(k => [k, values[k].trim()])),
    fontFamily: values.fontFamily === INHERIT ? fallback.fontFamily : values.fontFamily,
    loginHighlights: lines(values.highlights).length ? lines(values.highlights).slice(0, 4) : fallback.loginHighlights,
    logoUrl: data.logoUrl,
  }

  const text = (k: TextKey, label: string, placeholder: string, max: number) => (
    <FormField label={label} htmlFor={k}>
      <Input id={k} value={values[k]} maxLength={max} placeholder={placeholder} onChange={e => set(k, e.target.value)} />
    </FormField>
  )
  const colour = (k: 'primaryColor' | 'secondaryColor', label: string) => (
    <FormField label={label} htmlFor={k}>
      <div className="flex items-center gap-2">
        <input
          type="color"
          aria-label={`${label} picker`}
          value={/^#[0-9a-fA-F]{6}$/.test(values[k]) ? values[k] : fallback[k]}
          onChange={e => set(k, e.target.value)}
          className="h-9 w-12 shrink-0 cursor-pointer rounded border border-border"
        />
        <Input id={k} value={values[k]} maxLength={7} placeholder={fallback[k]} className="font-mono" onChange={e => set(k, e.target.value)} />
      </div>
    </FormField>
  )
  const image = (kind: 'logo' | 'favicon') => (
    <LogoUploader
      label={kind === 'logo' ? 'Logo' : 'Favicon (browser tab icon, square)'}
      logoUrl={kind === 'logo' ? data.logoUrl : data.faviconUrl}
      hasOwnLogo={kind === 'logo' ? data.hasOwnLogo ?? false : !!data.own.faviconUrl}
      onUpload={file => adminApi.tenants.uploadImage(tenantId, kind, file).then(refresh)}
      onRemove={() => adminApi.tenants.removeImage(tenantId, kind).then(refresh)}
    />
  )

  const submit = (e: FormEvent) => {
    e.preventDefault()
    save.mutate(values)
  }

  return (
    <div className="grid items-start gap-6 xl:grid-cols-2">
      <ContentCard>
        <form onSubmit={submit} className="flex flex-col gap-5">
          <p className="text-xs text-muted-fg">
            {isGlobal
              ? 'Applies wherever a client has not set its own value. Blank fields use the built-in default.'
              : 'Leave a field blank to follow the global branding. The brand name falls back to the client’s own name.'}
          </p>
          {text('tenantName', 'Brand name', `${hint}: ${fallback.tenantName}`, 256)}
          {image('logo')}
          {image('favicon')}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {colour('primaryColor', 'Primary colour')}
            {colour('secondaryColor', 'Secondary colour')}
          </div>
          <FormField label="Font">
            <Select
              value={values.fontFamily}
              onValueChange={v => set('fontFamily', v)}
              options={[{ value: INHERIT, label: `${hint}: ${fallback.fontFamily}` }, ...FONTS.map(f => ({ value: f, label: f }))]}
            />
          </FormField>

          <h3 className="border-t border-border pt-4 text-sm font-semibold text-foreground">Login page text</h3>
          {text('loginHeadline', 'Headline', fallback.loginHeadline ?? 'Move money globally, instantly.', 80)}
          {text('loginMessage', 'Message', fallback.loginMessage ?? 'One line about your service', 240)}
          <FormField label="Highlights (one per line, up to 4)" htmlFor="highlights">
            <textarea
              id="highlights"
              rows={4}
              value={values.highlights}
              placeholder={fallback.loginHighlights?.join('\n') ?? 'Built-in list'}
              onChange={e => set('highlights', e.target.value)}
              className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-foreground placeholder:text-muted-fg focus:outline-none focus:ring-2 focus:ring-primary/50"
            />
          </FormField>

          <h3 className="border-t border-border pt-4 text-sm font-semibold text-foreground">Support and legal</h3>
          {text('supportEmail', 'Support email', fallback.supportEmail ?? 'support@example.com', 254)}
          {text('termsUrl', 'Terms of Service link', fallback.termsUrl ?? 'https://…', 2000)}
          {text('privacyUrl', 'Privacy Policy link', fallback.privacyUrl ?? 'https://…', 2000)}

          {(save.isError || reset.isError) && (
            <p role="alert" className="text-sm text-danger-fg">{apiMessage(save.error ?? reset.error, 'Could not save the branding')}</p>
          )}
          {save.isSuccess && <p className="rounded-md bg-success px-4 py-2 text-sm text-success-fg">Branding saved.</p>}

          <div className="flex items-center justify-between gap-3 border-t border-border pt-3">
            {!isGlobal && data.hasCustomTheme
              ? <Button type="button" variant="ghost" onClick={() => setResetOpen(true)}>Reset to global</Button>
              : <span />}
            <Button type="submit" loading={save.isPending} disabled={!dirty}>Save branding</Button>
          </div>
        </form>
      </ContentCard>

      <div className="order-first flex flex-col gap-2 xl:order-none xl:sticky xl:top-4">
        <p className="text-xs font-semibold uppercase tracking-widest text-muted-fg">Login page preview</p>
        <BrandPreview theme={preview} />
        {dirty && <p className="text-xs text-muted-fg">Includes unsaved changes.</p>}
      </div>

      <ConfirmDialog
        open={resetOpen}
        onOpenChange={setResetOpen}
        title="Reset to global branding"
        description="This removes everything set for this client, including its logo. It will follow the global branding."
        confirmLabel="Reset branding"
        variant="danger"
        loading={reset.isPending}
        onConfirm={() => reset.mutate()}
      />
    </div>
  )
}
