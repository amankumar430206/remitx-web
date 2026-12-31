import { useState, type FormEvent } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { FormField } from '@/components/ui/molecules/FormField'
import { Button } from '@/components/ui/atoms/Button'
import { Input } from '@/components/ui/atoms/Input'
import { ContentCard } from '@/layouts/ContentCard'
import adminApi, { type AdminTenant } from '@/api/admin'
import { apiMessage } from './apiMessage'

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
  const qc = useQueryClient()
  const [code, setCode] = useState(tenant.brand_code ?? '')
  const [signup, setSignup] = useState(tenant.allow_linked_signup ?? false)
  const [hosts, setHosts] = useState((tenant.brand_hosts ?? []).join('\n'))

  const save = useMutation({
    mutationFn: () => adminApi.tenants.update(tenant.id, {
      brandCode: code.trim().toLowerCase() || null,
      allowLinkedSignup: signup,
      brandHosts: hosts.split(/[\s,]+/).map(h => h.trim().toLowerCase()).filter(Boolean),
    }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-tenants'] }),
  })

  // Links use the saved code, never what is still being typed
  const saved = encodeURIComponent(tenant.brand_code ?? tenant.slug)
  const origin = window.location.origin

  const submit = (e: FormEvent) => {
    e.preventDefault()
    save.mutate()
  }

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

        <form onSubmit={submit} onChange={() => save.reset()} className="flex flex-col gap-4 border-t border-border pt-4">
          <FormField label="Client code" htmlFor="brandCode">
            <Input id="brandCode" value={code} maxLength={64} placeholder={`${tenant.slug} (workspace ID)`} onChange={e => setCode(e.target.value)} />
          </FormField>
          <FormField label="Domains or IP addresses (one per line)" htmlFor="brandHosts">
            <textarea
              id="brandHosts"
              rows={2}
              value={hosts}
              placeholder="pay.example.com"
              onChange={e => setHosts(e.target.value)}
              className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-foreground placeholder:text-muted-fg focus:outline-none focus:ring-2 focus:ring-primary/50"
            />
          </FormField>
          <label className="flex items-center gap-2 text-sm text-foreground">
            <input type="checkbox" checked={signup} onChange={e => setSignup(e.target.checked)} className="h-4 w-4 accent-[var(--color-primary)]" />
            Allow signup through this client’s link
          </label>
          {save.isError && <p role="alert" className="text-sm text-danger-fg">{apiMessage(save.error, 'Could not save the link settings')}</p>}
          {save.isSuccess && <p className="rounded-md bg-success px-4 py-2 text-sm text-success-fg">Link settings saved.</p>}
          <Button type="submit" loading={save.isPending} className="self-end">Save link settings</Button>
        </form>
      </div>
    </ContentCard>
  )
}
