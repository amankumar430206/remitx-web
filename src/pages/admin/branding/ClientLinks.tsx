import { useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { FormField } from '@/components/ui/molecules/FormField'
import { Button } from '@/components/ui/atoms/Button'
import { Input } from '@/components/ui/atoms/Input'
import { Textarea } from '@/components/ui/atoms/Textarea'
import { Checkbox } from '@/components/ui/atoms/Checkbox'
import { ContentCard } from '@/layouts/ContentCard'
import { useSaveLinkSettings } from '@/hooks/useBranding'
import type { AdminTenant } from '@/api/admin'
import { apiMessage } from './apiMessage'
import { hostList, linkSchema, type LinkValues } from './schemas'

function CopyRow({ label, url }: { label: string; url: string }) {
  const [state, setState] = useState<'idle' | 'copied' | 'failed'>('idle')
  const copy = async () => {
    try {
      // Missing on plain http, apart from localhost
      await navigator.clipboard.writeText(url)
      setState('copied')
    } catch {
      setState('failed')
    }
    setTimeout(() => setState('idle'), 2000)
  }

  return (
    <div className="flex flex-col gap-1">
      <p className="text-xs font-semibold text-foreground">{label}</p>
      <div className="flex items-center gap-2 rounded-lg border border-border bg-surface-raised py-2 pl-3 pr-2">
        <code className="min-w-0 flex-1 break-all font-mono text-xs text-foreground">{url}</code>
        <Button type="button" variant="outline" size="sm" onClick={copy} aria-label={`Copy ${label.toLowerCase()}`}>
          {state === 'copied' ? 'Copied' : state === 'failed' ? 'Select and copy' : 'Copy'}
        </Button>
      </div>
    </div>
  )
}

/** The client's login and signup links, and what decides them. */
export function ClientLinks({ tenant }: { tenant: AdminTenant }) {
  const save = useSaveLinkSettings(tenant.id)
  const form = useForm<LinkValues>({
    resolver: zodResolver(linkSchema),
    values: {
      brandCode: tenant.brand_code ?? '',
      allowLinkedSignup: tenant.allow_linked_signup ?? false,
      hosts: (tenant.brand_hosts ?? []).join('\n'),
    },
    resetOptions: { keepDirtyValues: true },
  })
  const { register, control, handleSubmit, formState: { errors, isDirty } } = form

  // Links use the saved code, never what is still being typed
  const saved = encodeURIComponent(tenant.brand_code ?? tenant.slug)
  const origin = window.location.origin

  const submit = handleSubmit(values => {
    save.mutate({
      brandCode: values.brandCode || null,
      allowLinkedSignup: values.allowLinkedSignup,
      brandHosts: hostList(values.hosts),
    }, {
      onSuccess: () => form.reset({ ...values, hosts: hostList(values.hosts).join('\n') }, { keepDirtyValues: false }),
    })
  })

  return (
    <ContentCard>
      <div className="flex flex-col gap-4">
        <div>
          <h3 className="text-sm font-semibold text-foreground">Client links</h3>
          <p className="text-xs text-muted-fg">
            Put these behind the buttons on the client’s landing page. To try one, open it in a private window.
          </p>
        </div>
        <CopyRow label="Login link" url={`${origin}/login?code=${saved}`} />
        <CopyRow label="Signup link" url={`${origin}/onboard?code=${saved}`} />
        {!tenant.allow_linked_signup && <p className="text-xs text-muted-fg">Signup is off, so the signup link shows “Signup is closed”.</p>}

        <form onSubmit={submit} noValidate className="flex flex-col gap-4 border-t border-border pt-4">
          <FormField label="Client code" htmlFor="brandCode" error={errors.brandCode?.message}>
            <Input id="brandCode" maxLength={64} placeholder={`${tenant.slug} (workspace ID)`} error={!!errors.brandCode} {...register('brandCode')} />
          </FormField>
          <FormField label="Domains or IP addresses (one per line)" htmlFor="hosts" error={errors.hosts?.message}>
            <Textarea id="hosts" rows={2} placeholder="pay.example.com" error={!!errors.hosts} {...register('hosts')} />
          </FormField>
          <div className="flex items-center gap-2">
            <Controller
              name="allowLinkedSignup"
              control={control}
              render={({ field }) => (
                <Checkbox id="allowLinkedSignup" checked={field.value} onCheckedChange={v => field.onChange(v === true)} />
              )}
            />
            <label htmlFor="allowLinkedSignup" className="text-sm text-foreground">Allow signup through this client’s link</label>
          </div>
          {save.isError && <p role="alert" className="text-sm text-danger-fg">{apiMessage(save.error, 'Could not save the link settings')}</p>}
          {save.isSuccess && !isDirty && <p className="rounded-md bg-success px-4 py-2 text-sm text-success-fg">Link settings saved.</p>}
          <Button type="submit" loading={save.isPending} className="self-end">Save link settings</Button>
        </form>
      </div>
    </ContentCard>
  )
}
