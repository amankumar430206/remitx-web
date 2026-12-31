import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Badge } from '@/components/ui/atoms/Badge'
import { Button } from '@/components/ui/atoms/Button'
import { Drawer } from '@/components/ui/molecules/Drawer'
import { LoadingState } from '@/components/ui/molecules/LoadingState'
import { useDeletePaymentDraft, usePaymentDrafts } from '@/hooks/usePaymentDrafts'
import type { PaymentDraft, PaymentDraftKind } from '@/api/payments'

/** Where each kind of draft is continued, and the names of its form's steps */
const KINDS: Record<PaymentDraftKind, { label: string; path: string; steps: string[] }> = {
  send:      { label: 'Send',      path: '/payments/new',             steps: ['Recipient', 'Amount', 'Details', 'Confirm'] },
  on_behalf: { label: 'On behalf', path: '/admin/payments/on-behalf', steps: ['Payee', 'Beneficiary', 'Amount', 'Confirm'] },
  scheduled: { label: 'Scheduled', path: '/payments/scheduled/new',   steps: [] },
}

const amountLine = ({ data }: PaymentDraft) => {
  const corridor = `${data.sourceCurrency ?? ''} → ${data.destinationCurrency ?? ''}`
  const amount = parseFloat(data.sourceAmount ?? '')
  if (!(amount > 0)) return data.sourceCurrency ? `No amount yet · ${corridor}` : 'No amount yet'
  return `${amount.toLocaleString(undefined, { minimumFractionDigits: 2 })} ${corridor}`
}

const savedAt = (iso: string) =>
  new Date(iso).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

function DraftList({ drafts, onContinue }: { drafts: PaymentDraft[]; onContinue?: () => void }) {
  const navigate = useNavigate()
  const [confirmId, setConfirmId] = useState<string | null>(null)
  const remove = useDeletePaymentDraft()

  return (
    <ul className="flex flex-col gap-3">
      {drafts.map(draft => (
        <li key={draft.id} className="rounded-xl border border-border bg-surface p-4">
          <div className="flex items-start justify-between gap-2">
            <p className="min-w-0 break-words text-sm font-semibold text-foreground">
              {draft.data.beneficiaryName || 'No recipient yet'}
            </p>
            <Badge variant="default" className="shrink-0">{KINDS[draft.kind].label}</Badge>
          </div>
          {draft.data.userName && (
            <p className="break-words text-xs text-muted-fg">
              For {draft.data.userName}{draft.data.tenantName && ` · ${draft.data.tenantName}`}
            </p>
          )}
          <p className="mt-0.5 text-sm text-foreground tabular-nums">{amountLine(draft)}</p>
          <p className="mt-1 text-xs text-muted-fg">
            Saved {savedAt(draft.updated_at)}
            {KINDS[draft.kind].steps.length > 0 && ` · at ${KINDS[draft.kind].steps[draft.step - 1]}`}
          </p>
          <div className="mt-3 flex items-center justify-between gap-2">
            {confirmId === draft.id ? (
              <Button
                size="sm"
                variant="ghost"
                className="text-danger-fg"
                loading={remove.isPending}
                onClick={() => remove.mutate(draft.id, { onSettled: () => setConfirmId(null) })}
              >
                Confirm delete
              </Button>
            ) : (
              <Button size="sm" variant="ghost" onClick={() => setConfirmId(draft.id)}>Delete</Button>
            )}
            <Button size="sm" onClick={() => { onContinue?.(); navigate(`${KINDS[draft.kind].path}?draft=${draft.id}`) }}>
              Continue
            </Button>
          </div>
        </li>
      ))}
    </ul>
  )
}

/** The latest unfinished send payments, shown under the form. */
export function RecentDrafts({ currentId }: { currentId?: string }) {
  const { data } = usePaymentDrafts()
  const drafts = (data ?? [])
    .filter(d => d.kind === 'send' && d.id !== currentId)
    .sort((a, b) => b.updated_at.localeCompare(a.updated_at))
    .slice(0, 3)

  if (drafts.length === 0) return null

  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-sm font-semibold text-foreground">Recent drafts</h2>
      <DraftList drafts={drafts} />
    </section>
  )
}

interface PaymentDraftsProps {
  /** The draft already open in the form, left out of the list */
  currentId?: string
  /** Hide the button when there is nothing to show */
  hideWhenEmpty?: boolean
}

/** "Drafts" button with a side panel to continue or delete unfinished payments. */
export function PaymentDrafts({ currentId, hideWhenEmpty }: PaymentDraftsProps) {
  const [open, setOpen] = useState(false)
  const { data, isLoading, isError } = usePaymentDrafts()
  const drafts = (data ?? []).filter(d => d.id !== currentId)

  if (hideWhenEmpty && drafts.length === 0 && !open) return null

  const close = () => setOpen(false)

  return (
    <>
      <Button size="sm" variant="outline" onClick={() => setOpen(true)}>
        Drafts
        {drafts.length > 0 && (
          <span className="ml-1.5 inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-primary-subtle px-1.5 text-[11px] font-bold text-primary">
            {drafts.length}
          </span>
        )}
      </Button>

      <Drawer open={open} onClose={close} title="Payment drafts" width="w-96 max-w-full">
        {isLoading && <LoadingState count={3} />}
        {isError && <p className="text-sm text-danger-fg">Could not load your drafts.</p>}
        {!isLoading && !isError && drafts.length === 0 && (
          <p className="text-sm text-muted-fg">No saved drafts. A payment you leave unfinished appears here.</p>
        )}

        <DraftList drafts={drafts} onContinue={close} />
      </Drawer>
    </>
  )
}
