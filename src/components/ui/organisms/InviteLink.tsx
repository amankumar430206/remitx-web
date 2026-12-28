import { useState } from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import { Button } from '@/components/ui/atoms/Button'

const ICON_PATHS = {
  check: 'M5 13l4 4L19 7',
  copy: 'M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z',
  mail: 'M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z',
}

function Icon({ name, className = '' }: { name: keyof typeof ICON_PATHS; className?: string }) {
  return (
    <svg className={`h-4 w-4 ${className}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d={ICON_PATHS[name]} />
    </svg>
  )
}

export interface Invite {
  inviteToken: string
  tenantSlug: string
  email: string
}

export function InviteLinkPanel({ invite, onDone }: { invite: Invite; onDone: () => void }) {
  const [copied, setCopied] = useState(false)
  const url = `${window.location.origin}/invite/accept?token=${invite.inviteToken}&tenant=${invite.tenantSlug}`

  const copy = () => {
    navigator.clipboard.writeText(url)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const email = () => {
    const subject = encodeURIComponent("You're invited to RemitX")
    const body = encodeURIComponent(
      `Hi,\n\nYou've been invited to join RemitX.\n\nClick the link below to activate your account:\n${url}\n\nThis link expires in 72 hours.\n\nBest regards,\nRemitX Team`,
    )
    window.open(`mailto:${invite.email}?subject=${subject}&body=${body}`, '_self')
  }

  return (
    <div className="flex flex-col gap-5">
      <div>
        <p className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-muted-fg">Invite link</p>
        <div className="flex items-center gap-2 rounded-xl border border-border bg-surface-raised px-3 py-3">
          <code className="flex-1 break-all font-mono text-xs leading-relaxed text-foreground">{url}</code>
          <button
            type="button"
            onClick={copy}
            className="shrink-0 rounded-lg p-2 text-muted-fg transition-all hover:bg-surface hover:text-foreground"
            title="Copy invite link"
          >
            {copied ? <Icon name="check" className="text-success-fg" /> : <Icon name="copy" />}
          </button>
        </div>
        <p className="mt-2 text-xs text-muted-fg">
          Share this link with {invite.email} to activate the account. Expires in 72 hours.
        </p>
      </div>

      <div className="flex gap-3">
        <Button variant="outline" className="flex-1 gap-2" onClick={email}>
          <Icon name="mail" />
          Email the invite
        </Button>
        <Button className="flex-1" onClick={onDone}>Done</Button>
      </div>
    </div>
  )
}

export function InviteLinkDialog({ invite, onClose }: { invite: Invite | null; onClose: () => void }) {
  return (
    <Dialog.Root open={!!invite} onOpenChange={open => !open && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md" />
        <Dialog.Content
          aria-describedby={undefined}
          className="fixed left-1/2 top-1/2 z-50 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-xl bg-surface p-6 shadow-xl focus:outline-none"
        >
          <Dialog.Title className="mb-4 text-base font-semibold text-foreground">Share invite</Dialog.Title>
          {invite && <InviteLinkPanel invite={invite} onDone={onClose} />}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
