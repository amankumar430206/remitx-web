import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/atoms/Button'
import { Spinner } from '@/components/ui/atoms/Spinner'
import { Drawer } from '@/components/ui/molecules/Drawer'
import { useDeletePaymentDraft, usePaymentDrafts } from '@/hooks/usePaymentDrafts'
import type { PaymentDraft } from '@/api/payments'

const STEP_NAMES = ['Recipient', 'Amount', 'Details', 'Confirm']

const amountLine = ({ data }: PaymentDraft) => {
  const corridor = `${data.sourceCurrency ?? ''} → ${data.destinationCurrency ?? ''}`
  const amount = parseFloat(data.sourceAmount ?? '')
  if (!(amount > 0)) return data.sourceCurrency ? `No amount yet · ${corridor}` : 'No amount yet'
  return `${amount.toLocaleString(undefined, { minimumFractionDigits: 2 })} ${corridor}`
}

const savedAt = (iso: string) =>
  new Date(iso).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

interface PaymentDraftsProps {
  /** The draft already open in the form, left out of the list */
  currentId?: string
  /** Hide the button when there is nothing to show */
  hideWhenEmpty?: boolean
}

/** "Drafts" button with a side panel to continue or delete unfinished payments. */
export function PaymentDrafts({ currentId, hideWhenEmpty }: PaymentDraftsProps) {
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [confirmId, setConfirmId] = useState<string | null>(null)
  const { data, isLoading, isError } = usePaymentDrafts()
  const remove = useDeletePaymentDraft()
  const drafts = (data ?? []).filter(d => d.id !== currentId)

  if (hideWhenEmpty && drafts.length === 0 && !open) return null

  const close = () => { setOpen(false); setConfirmId(null) }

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
        {isLoading && <div className="flex justify-center py-10"><Spinner size="md" /></div>}
        {isError && <p className="text-sm text-danger-fg">Could not load your drafts.</p>}
        {!isLoading && !isError && drafts.length === 0 && (
          <p className="text-sm text-muted-fg">No saved drafts. A payment you leave unfinished appears here.</p>
        )}

        <ul className="flex flex-col gap-3">
          {drafts.map(draft => (
            <li key={draft.id} className="rounded-xl border border-border bg-surface p-4">
              <p className="break-words text-sm font-semibold text-foreground">
                {draft.data.beneficiaryName || 'Recipient'}
              </p>
              <p className="mt-0.5 text-sm text-foreground tabular-nums">{amountLine(draft)}</p>
              <p className="mt-1 text-xs text-muted-fg">
                Saved {savedAt(draft.updated_at)} · at {STEP_NAMES[draft.step - 1]}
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
                <Button size="sm" onClick={() => { close(); navigate(`/payments/new?draft=${draft.id}`) }}>
                  Continue
                </Button>
              </div>
            </li>
          ))}
        </ul>
      </Drawer>
    </>
  )
}
