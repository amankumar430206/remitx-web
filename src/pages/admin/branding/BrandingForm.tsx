import { useState } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { FormField } from '@/components/ui/molecules/FormField'
import { Button } from '@/components/ui/atoms/Button'
import { Input } from '@/components/ui/atoms/Input'
import { Select } from '@/components/ui/atoms/Select'
import { Textarea } from '@/components/ui/atoms/Textarea'
import { Toggle } from '@/components/ui/atoms/Toggle'
import { ConfirmDialog } from '@/components/ui/molecules/ConfirmDialog'
import { LoadingState } from '@/components/ui/molecules/LoadingState'
import { ErrorState } from '@/components/ui/molecules/ErrorState'
import { LogoUploader } from '@/components/ui/organisms/LogoUploader'
import { ContentCard } from '@/layouts/ContentCard'
import { useBrandingMutations, useTenantBranding, type BrandImage } from '@/hooks/useBranding'
import type { TenantTheme } from '@/api/tenants'
import { BrandPreview } from './BrandPreview'
import { apiMessage } from './apiMessage'
import { brandingSchema, highlightLines, type BrandingValues } from './schemas'

const INHERIT = 'inherit'
const FONTS = ['Inter', 'DM Sans', 'Geist', 'System UI', 'Poppins']

const TEXT_KEYS = ['tenantName', 'primaryColor', 'secondaryColor', 'loginHeadline', 'loginMessage', 'supportEmail', 'termsUrl', 'privacyUrl'] as const
type TextKey = typeof TEXT_KEYS[number]

const toValues = (own: Partial<Record<keyof TenantTheme, unknown>>): BrandingValues => ({
  ...Object.fromEntries(TEXT_KEYS.map(k => [k, (own[k] as string | null) ?? ''])) as Record<TextKey, string>,
  fontFamily: (own.fontFamily as string | null) ?? INHERIT,
  highlights: ((own.loginHighlights as string[] | null) ?? []).join('\n'),
})

/** Edits one workspace's branding. Blank fields are inherited, so only real overrides are saved. */
export function BrandingForm({ tenantId, isGlobal = false, canUseGlobal = false }: {
  tenantId: string
  isGlobal?: boolean
  /** Offers the switch that sets the client's own values aside */
  canUseGlobal?: boolean
}) {
  const [resetOpen, setResetOpen] = useState(false)
  const { data, isLoading, isError, refetch } = useTenantBranding(tenantId)
  const { save, reset, uploadImage, removeImage } = useBrandingMutations(tenantId)

  const form = useForm<BrandingValues>({
    resolver: zodResolver(brandingSchema),
    defaultValues: toValues({}),
    values: data ? toValues(data.own) : undefined,
    // Unsaved edits survive the refetch that follows an image upload
    resetOptions: { keepDirtyValues: true },
  })
  const { register, control, handleSubmit, setValue, formState: { errors, isDirty } } = form
  const values = useWatch({ control }) as BrandingValues

  if (isError) return <ErrorState title="Could not load branding" onRetry={refetch} />
  if (isLoading || !data) return <LoadingState message="Loading branding…" />

  const fallback = data.inherited
  const followsGlobal = canUseGlobal && data.useGlobalBranding
  const hint = isGlobal ? 'Built-in default' : 'Inherited'

  const preview: TenantTheme = {
    ...fallback,
    ...Object.fromEntries(TEXT_KEYS.filter(k => values[k].trim()).map(k => [k, values[k].trim()])),
    fontFamily: values.fontFamily === INHERIT ? fallback.fontFamily : values.fontFamily,
    loginHighlights: highlightLines(values.highlights).length ? highlightLines(values.highlights).slice(0, 4) : fallback.loginHighlights,
    logoUrl: data.logoUrl,
  }

  const text = (k: TextKey, label: string, placeholder: string, max: number) => (
    <FormField label={label} htmlFor={k} error={errors[k]?.message}>
      <Input id={k} maxLength={max} placeholder={placeholder} error={!!errors[k]} {...register(k)} />
    </FormField>
  )
  const colour = (k: 'primaryColor' | 'secondaryColor', label: string) => (
    <FormField label={label} htmlFor={k} error={errors[k]?.message}>
      <div className="flex items-center gap-2">
        <input
          type="color"
          aria-label={`${label} picker`}
          value={/^#[0-9a-fA-F]{6}$/.test(values[k]) ? values[k] : fallback[k]}
          onChange={e => setValue(k, e.target.value, { shouldDirty: true })}
          className="h-9 w-12 shrink-0 cursor-pointer rounded border border-border"
        />
        <Input id={k} maxLength={7} placeholder={fallback[k]} className="font-mono" error={!!errors[k]} {...register(k)} />
      </div>
    </FormField>
  )
  const image = (kind: BrandImage) => (
    <LogoUploader
      label={kind === 'logo' ? 'Logo' : 'Favicon (browser tab icon, square)'}
      logoUrl={kind === 'logo' ? data.logoUrl : data.faviconUrl}
      hasOwnLogo={kind === 'logo' ? data.hasOwnLogo ?? false : !!data.own.faviconUrl}
      onUpload={file => uploadImage(kind, file)}
      onRemove={() => removeImage(kind)}
    />
  )

  const submit = handleSubmit(({ tenantName, fontFamily, highlights, ...rest }) => {
    save.mutate({
      ...rest,
      companyName: tenantName,
      fontFamily: fontFamily === INHERIT ? null : fontFamily,
      loginHighlights: highlightLines(highlights),
    }, {
      // What was sent is now the saved state
      onSuccess: () => form.reset({ ...rest, tenantName, fontFamily, highlights: highlightLines(highlights).join('\n') }, { keepDirtyValues: false }),
    })
  })

  return (
    <div className="grid items-start gap-6 xl:grid-cols-2">
      <ContentCard>
        {canUseGlobal && (
          <div className={`flex items-start justify-between gap-4 ${followsGlobal ? '' : 'mb-5 border-b border-border pb-4'}`}>
            <div>
              <label htmlFor="useGlobal" className="text-sm font-semibold text-foreground">Use global branding</label>
              <p className="text-xs text-muted-fg">
                {followsGlobal
                  ? 'This client uses the global branding under its own name. Anything saved for it is kept but not used.'
                  : 'Off: what you set below replaces the global branding for this client.'}
              </p>
              {save.isError && followsGlobal && (
                <p role="alert" className="text-xs text-danger-fg">{apiMessage(save.error, 'Could not change the setting')}</p>
              )}
            </div>
            <Toggle
              id="useGlobal"
              checked={data.useGlobalBranding}
              disabled={save.isPending}
              onCheckedChange={useGlobalBranding => save.mutate({ useGlobalBranding })}
            />
          </div>
        )}
        {!followsGlobal && (
        <form onSubmit={submit} noValidate className="flex flex-col gap-5">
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
          <FormField label="Font" htmlFor="fontFamily">
            <Controller
              name="fontFamily"
              control={control}
              render={({ field }) => (
                <Select
                  id="fontFamily"
                  value={field.value}
                  onValueChange={field.onChange}
                  options={[{ value: INHERIT, label: `${hint}: ${fallback.fontFamily}` }, ...FONTS.map(f => ({ value: f, label: f }))]}
                />
              )}
            />
          </FormField>

          <h3 className="border-t border-border pt-4 text-sm font-semibold text-foreground">Login page text</h3>
          {text('loginHeadline', 'Headline', fallback.loginHeadline ?? 'Move money globally, instantly.', 80)}
          {text('loginMessage', 'Message', fallback.loginMessage ?? 'One line about your service', 240)}
          <FormField label="Highlights (one per line, up to 4)" htmlFor="highlights" error={errors.highlights?.message}>
            <Textarea
              id="highlights"
              rows={4}
              placeholder={fallback.loginHighlights?.join('\n') ?? 'Built-in list'}
              error={!!errors.highlights}
              {...register('highlights')}
            />
          </FormField>

          <h3 className="border-t border-border pt-4 text-sm font-semibold text-foreground">Support and legal</h3>
          {text('supportEmail', 'Support email', fallback.supportEmail ?? 'support@example.com', 254)}
          {text('termsUrl', 'Terms of Service link', fallback.termsUrl ?? 'https://…', 2000)}
          {text('privacyUrl', 'Privacy Policy link', fallback.privacyUrl ?? 'https://…', 2000)}

          {(save.isError || reset.isError) && (
            <p role="alert" className="text-sm text-danger-fg">{apiMessage(save.error ?? reset.error, 'Could not save the branding')}</p>
          )}
          {save.isSuccess && !isDirty && <p className="rounded-md bg-success px-4 py-2 text-sm text-success-fg">Branding saved.</p>}

          <div className="flex items-center justify-between gap-3 border-t border-border pt-3">
            {!isGlobal && data.hasCustomTheme
              ? <Button type="button" variant="ghost" onClick={() => setResetOpen(true)}>Delete saved values</Button>
              : <span />}
            <Button type="submit" loading={save.isPending} disabled={!isDirty}>Save branding</Button>
          </div>
        </form>
        )}
      </ContentCard>

      <div className="order-first flex flex-col gap-2 xl:order-none xl:sticky xl:top-4">
        <p className="text-xs font-semibold uppercase tracking-widest text-muted-fg">Login page preview</p>
        <BrandPreview theme={followsGlobal ? data : preview} />
        {isDirty && !followsGlobal && <p className="text-xs text-muted-fg">Includes unsaved changes.</p>}
      </div>

      <ConfirmDialog
        open={resetOpen}
        onOpenChange={setResetOpen}
        title="Delete saved values"
        description="This deletes everything saved for this client, including its logo. It will then use the global branding."
        confirmLabel="Delete"
        variant="danger"
        loading={reset.isPending}
        onConfirm={() => reset.mutate(undefined, {
          onSuccess: () => { form.reset(toValues({}), { keepDirtyValues: false }); setResetOpen(false) },
        })}
      />
    </div>
  )
}
