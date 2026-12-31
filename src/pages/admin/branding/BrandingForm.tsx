import { useState } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { FormField } from '@/components/ui/molecules/FormField'
import { Button } from '@/components/ui/atoms/Button'
import { Input } from '@/components/ui/atoms/Input'
import { Select } from '@/components/ui/atoms/Select'
import { Textarea } from '@/components/ui/atoms/Textarea'
import { Toggle } from '@/components/ui/atoms/Toggle'
import { usePermissions } from '@/hooks/usePermissions'
import { ConfirmDialog } from '@/components/ui/molecules/ConfirmDialog'
import { LoadingState } from '@/components/ui/molecules/LoadingState'
import { ErrorState } from '@/components/ui/molecules/ErrorState'
import { LogoUploader } from '@/components/ui/organisms/LogoUploader'
import { ContentCard } from '@/layouts/ContentCard'
import { useBrandingMutations, useSetGlobalSource, useTenantBranding, type BrandImage } from '@/hooks/useBranding'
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
  logoWhiteOnDark: (own.logoWhiteOnDark as boolean | null) ?? null,
  highlights: ((own.loginHighlights as string[] | null) ?? []).join('\n'),
})

/** Edits one workspace's branding. Blank fields are inherited, so only real overrides are saved. */
export function BrandingForm({ tenantId, isGlobal = false, canBeGlobal = false }: {
  tenantId: string
  isGlobal?: boolean
  /** A client's branding can be made the global one */
  canBeGlobal?: boolean
}) {
  const [resetOpen, setResetOpen] = useState(false)
  const [globalOpen, setGlobalOpen] = useState(false)
  const isSuperAdmin = usePermissions().has('*:*')
  const source = useSetGlobalSource()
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
  if (isLoading || !data) return <LoadingState variant="form" message="Loading branding…" />

  const fallback = data.inherited
  const isSource = data.globalSource?.id === tenantId
  const hint = isGlobal ? 'Built-in default' : 'Inherited'

  const preview: TenantTheme = {
    ...fallback,
    ...Object.fromEntries(TEXT_KEYS.filter(k => values[k].trim()).map(k => [k, values[k].trim()])),
    fontFamily: values.fontFamily === INHERIT ? fallback.fontFamily : values.fontFamily,
    loginHighlights: highlightLines(values.highlights).length ? highlightLines(values.highlights).slice(0, 4) : fallback.loginHighlights,
    logoUrl: data.logoUrl,
    logoWhiteOnDark: values.logoWhiteOnDark ?? fallback.logoWhiteOnDark,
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
      {...(kind === 'logo' && {
        whiteOnDark: values.logoWhiteOnDark ?? fallback.logoWhiteOnDark,
        onWhiteOnDarkChange: (on: boolean) => setValue('logoWhiteOnDark', on, { shouldDirty: true }),
      })}
    />
  )

  const submit = handleSubmit(({ tenantName, fontFamily, highlights, logoWhiteOnDark, ...rest }) => {
    save.mutate({
      ...rest,
      logoWhiteOnDark,
      companyName: tenantName,
      fontFamily: fontFamily === INHERIT ? null : fontFamily,
      loginHighlights: highlightLines(highlights),
    }, {
      // What was sent is now the saved state
      onSuccess: () => form.reset({ ...rest, logoWhiteOnDark, tenantName, fontFamily, highlights: highlightLines(highlights).join('\n') }, { keepDirtyValues: false }),
    })
  })

  return (
    <div className="grid items-start gap-6 xl:grid-cols-2">
      <ContentCard>
        {canBeGlobal && isSuperAdmin && (
          <div className="mb-5 flex items-start justify-between gap-4 border-b border-border pb-4">
            <div>
              <label htmlFor="useAsGlobal" className="text-sm font-semibold text-foreground">Use as global branding</label>
              <p className="text-xs text-muted-fg">
                {isSource
                  ? 'This client’s branding is the global branding.'
                  : data.globalSource
                    ? `The global branding currently comes from ${data.globalSource.name}.`
                    : 'Makes this client’s branding the default for everyone without their own.'}
              </p>
              {source.isError && (
                <p role="alert" className="text-xs text-danger-fg">{apiMessage(source.error, 'Could not change the global branding')}</p>
              )}
            </div>
            <Toggle
              id="useAsGlobal"
              checked={isSource}
              disabled={source.isPending}
              onCheckedChange={on => on ? setGlobalOpen(true) : source.mutate(null)}
            />
          </div>
        )}
        {isGlobal && data.globalSource && (
          <div className="mb-5 flex flex-col items-start gap-2 rounded-lg border border-border bg-surface-raised px-4 py-3">
            <p className="text-xs text-foreground">
              The global branding currently comes from <strong>{data.globalSource.name}</strong>.
              What you set here only fills the fields that client leaves blank.
            </p>
            {isSuperAdmin && (
              <Button type="button" variant="outline" size="sm" loading={source.isPending} onClick={() => source.mutate(null)}>
                Stop using it
              </Button>
            )}
          </div>
        )}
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
              ? <Button type="button" variant="ghost" onClick={() => setResetOpen(true)}>Reset to global</Button>
              : <span />}
            <Button type="submit" loading={save.isPending} disabled={!isDirty}>Save branding</Button>
          </div>
        </form>
      </ContentCard>

      <div className="order-first flex flex-col gap-2 xl:order-none xl:sticky xl:top-4">
        <p className="text-xs font-semibold uppercase tracking-widest text-muted-fg">Login page preview</p>
        <BrandPreview theme={isGlobal && data.globalSource ? data.effective : preview} />
        {isDirty && !(isGlobal && data.globalSource) && <p className="text-xs text-muted-fg">Includes unsaved changes.</p>}
      </div>

      <ConfirmDialog
        open={globalOpen}
        onOpenChange={setGlobalOpen}
        title="Use as global branding"
        description="Visitors without a client link will see this client’s name and branding. Clients without their own will get its logo, colours, text, support email and legal links, but keep their own names."
        confirmLabel="Use as global"
        loading={source.isPending}
        onConfirm={() => source.mutate(tenantId, { onSettled: () => setGlobalOpen(false) })}
      />

      <ConfirmDialog
        open={resetOpen}
        onOpenChange={setResetOpen}
        title="Reset to global branding"
        description="This removes everything set for this client, including its logo. It will follow the global branding."
        confirmLabel="Reset branding"
        variant="danger"
        loading={reset.isPending}
        onConfirm={() => reset.mutate(undefined, {
          onSuccess: () => { form.reset(toValues({}), { keepDirtyValues: false }); setResetOpen(false) },
        })}
      />
    </div>
  )
}
