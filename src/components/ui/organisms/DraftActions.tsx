import { useState, type ReactNode } from 'react'
import { Button } from '@/components/ui/atoms/Button'
import { ConfirmDialog } from '@/components/ui/molecules/ConfirmDialog'
import { PaymentDrafts } from '@/components/ui/organisms/PaymentDrafts'
import type { DraftStatus } from '@/hooks/usePaymentDrafts'

interface DraftActionsProps {
  /** Set once the open form has a draft */
  draftId?: string
  status: DraftStatus
  onDiscard: () => void
  /** Leaves the page; the draft is kept */
  onClose: () => void
  /** Page-specific actions, shown before Discard */
  children?: ReactNode
}

/** Header actions of a form that saves itself as a draft. */
export function DraftActions({ draftId, status, onDiscard, onClose, children }: DraftActionsProps) {
  const [discardOpen, setDiscardOpen] = useState(false)

  return (
    <div className="flex flex-wrap items-center justify-end gap-2">
      {draftId && status === 'saved' && (
        <span className="text-xs text-muted-fg" role="status">Draft saved</span>
      )}
      <PaymentDrafts currentId={draftId} hideWhenEmpty />
      {children}
      {draftId ? (
        <>
          <Button variant="ghost" size="sm" onClick={() => setDiscardOpen(true)}>Discard</Button>
          <Button variant="ghost" size="sm" onClick={onClose}>Save & close</Button>
        </>
      ) : (
        <Button variant="ghost" size="sm" onClick={onClose}>Cancel</Button>
      )}

      <ConfirmDialog
        open={discardOpen}
        onOpenChange={setDiscardOpen}
        title="Discard this payment?"
        description="The draft is deleted. Nothing has been sent."
        confirmLabel="Discard"
        variant="danger"
        onConfirm={() => { setDiscardOpen(false); onDiscard() }}
      />
    </div>
  )
}
